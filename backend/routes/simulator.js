const express = require('express');
const router = express.Router();
const db = require('../db');
const { calculate } = require('../simulator');

// GET /api/simulator — simulator config and recent history
router.get('/', (req, res) => {
  try {
    const history = db.prepare(`
      SELECT id, inputs, result, created_at 
      FROM simulator_history 
      ORDER BY created_at DESC 
      LIMIT 10
    `).all().map(row => ({
      ...row,
      inputs: JSON.parse(row.inputs),
      result: JSON.parse(row.result)
    }));

    // Aggregate card data as suggested defaults
    const totals = db.prepare(`
      SELECT 
        COALESCE(SUM(balance), 0)      as total_balance,
        COALESCE(SUM(credit_limit), 0) as total_limit
      FROM cards
    `).get();

    res.json({
      config: {
        weights: {
          paymentHistory:    '35%',
          creditUtilization: '30%',
          lengthOfHistory:   '15%',
          creditMix:         '10%',
          newCredit:         '10%'
        },
        scoreRanges: [
          { range: '800–850', label: 'Exceptional' },
          { range: '740–799', label: 'Very Good' },
          { range: '670–739', label: 'Good' },
          { range: '580–669', label: 'Fair' },
          { range: '300–579', label: 'Poor' }
        ],
        inputs: [
          { field: 'currentScore',      label: 'Current Credit Score',           type: 'number', min: 300, max: 850, optional: true },
          { field: 'totalCreditLimit',  label: 'Total Credit Limit ($)',          type: 'number', min: 0 },
          { field: 'totalBalance',      label: 'Total Current Balance ($)',       type: 'number', min: 0 },
          { field: 'onTimePayments',    label: 'On-Time Payments (count)',        type: 'number', min: 0 },
          { field: 'latePayments',      label: 'Late Payments (count)',           type: 'number', min: 0 },
          { field: 'oldestAccountAge',  label: 'Age of Oldest Account (months)', type: 'number', min: 0 },
          { field: 'newAccounts',       label: 'New Accounts (last 12 months)',   type: 'number', min: 0 },
          { field: 'hardInquiries',     label: 'Hard Inquiries (count)',          type: 'number', min: 0 }
        ]
      },
      suggestedDefaults: {
        totalBalance: totals.total_balance,
        totalCreditLimit: totals.total_limit
      },
      history
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/simulator/calculate — run the simulation
router.post('/calculate', (req, res) => {
  try {
    const {
      currentScore,
      totalCreditLimit,
      totalBalance,
      onTimePayments,
      latePayments,
      oldestAccountAge,
      newAccounts,
      hardInquiries
    } = req.body;

    // Validate required fields
    const required = { totalCreditLimit, totalBalance, onTimePayments, latePayments, oldestAccountAge, newAccounts, hardInquiries };
    const missing = Object.entries(required)
      .filter(([, v]) => v === undefined || v === null || v === '')
      .map(([k]) => k);

    if (missing.length > 0) {
      return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    }

    const inputs = {
      currentScore:     Number(currentScore) || 0,
      totalCreditLimit: Number(totalCreditLimit),
      totalBalance:     Number(totalBalance),
      onTimePayments:   Number(onTimePayments),
      latePayments:     Number(latePayments),
      oldestAccountAge: Number(oldestAccountAge),
      newAccounts:      Number(newAccounts),
      hardInquiries:    Number(hardInquiries)
    };

    const result = calculate(inputs);

    // Persist to history
    db.prepare(`
      INSERT INTO simulator_history (inputs, result)
      VALUES (?, ?)
    `).run(JSON.stringify(inputs), JSON.stringify(result));

    // Emit real-time update
    req.io.emit('simulator:calculated', { inputs, result });

    res.json({ inputs, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/simulator/history — paginated history
router.get('/history', (req, res) => {
  try {
    const page  = Math.max(1, Number(req.query.page)  || 1);
    const limit = Math.min(50, Number(req.query.limit) || 20);
    const offset = (page - 1) * limit;

    const rows = db.prepare(`
      SELECT id, inputs, result, created_at 
      FROM simulator_history 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `).all(limit, offset).map(row => ({
      ...row,
      inputs: JSON.parse(row.inputs),
      result: JSON.parse(row.result)
    }));

    const { total } = db.prepare('SELECT COUNT(*) as total FROM simulator_history').get();

    res.json({ data: rows, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
