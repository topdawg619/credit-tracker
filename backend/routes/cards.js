const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/cards — list all cards with utilization info
router.get('/', (req, res) => {
  try {
    const cards = db.prepare(`
      SELECT *, 
        CASE WHEN credit_limit > 0 THEN ROUND(balance / credit_limit * 100, 2) ELSE 0 END AS utilization_pct
      FROM cards 
      ORDER BY name ASC
    `).all();

    const totals = db.prepare(`
      SELECT 
        SUM(balance) as total_balance,
        SUM(credit_limit) as total_limit,
        CASE WHEN SUM(credit_limit) > 0 THEN ROUND(SUM(balance) / SUM(credit_limit) * 100, 2) ELSE 0 END AS overall_utilization
      FROM cards
    `).get();

    res.json({ cards, totals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cards/:id — single card with recent payments
router.get('/:id', (req, res) => {
  try {
    const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Card not found' });

    const payments = db.prepare(
      'SELECT * FROM payments WHERE card_id = ? ORDER BY payment_date DESC LIMIT 20'
    ).all(req.params.id);

    res.json({ card, payments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cards — add a card
router.post('/', (req, res) => {
  try {
    const { name, bank, balance = 0, credit_limit = 0, statement_date, due_date, minimum_payment = 0 } = req.body;

    if (!name || !bank) {
      return res.status(400).json({ error: 'name and bank are required' });
    }

    const stmt = db.prepare(`
      INSERT INTO cards (name, bank, balance, credit_limit, statement_date, due_date, minimum_payment)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(name, bank, balance, credit_limit, statement_date || null, due_date || null, minimum_payment);
    const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(result.lastInsertRowid);

    // Emit real-time event
    req.io.emit('card:created', card);

    res.status(201).json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/cards/:id — update a card
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Card not found' });

    const {
      name = existing.name,
      bank = existing.bank,
      balance = existing.balance,
      credit_limit = existing.credit_limit,
      statement_date = existing.statement_date,
      due_date = existing.due_date,
      minimum_payment = existing.minimum_payment
    } = req.body;

    db.prepare(`
      UPDATE cards 
      SET name=?, bank=?, balance=?, credit_limit=?, statement_date=?, due_date=?, minimum_payment=?,
          updated_at=datetime('now')
      WHERE id=?
    `).run(name, bank, balance, credit_limit, statement_date, due_date, minimum_payment, req.params.id);

    const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);

    req.io.emit('card:updated', updated);

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cards/:id — delete a card
router.delete('/:id', (req, res) => {
  try {
    const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Card not found' });

    db.prepare('DELETE FROM cards WHERE id = ?').run(req.params.id);

    req.io.emit('card:deleted', { id: Number(req.params.id) });

    res.json({ message: 'Card deleted', id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cards/:id/payments — log a payment
router.post('/:id/payments', (req, res) => {
  try {
    const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Card not found' });

    const { amount, payment_date, type = 'partial' } = req.body;
    if (!amount) return res.status(400).json({ error: 'amount is required' });

    const validTypes = ['full', 'minimum', 'partial'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: 'type must be full, minimum, or partial' });
    }

    const result = db.prepare(`
      INSERT INTO payments (card_id, amount, payment_date, type)
      VALUES (?, ?, ?, ?)
    `).run(req.params.id, amount, payment_date || new Date().toISOString().split('T')[0], type);

    // Update card balance
    if (type === 'full') {
      db.prepare(`UPDATE cards SET balance=0, updated_at=datetime('now') WHERE id=?`).run(req.params.id);
    } else {
      db.prepare(`UPDATE cards SET balance=MAX(0,balance-?), updated_at=datetime('now') WHERE id=?`).run(amount, req.params.id);
    }

    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(result.lastInsertRowid);
    const updatedCard = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);

    req.io.emit('payment:logged', { payment, card: updatedCard });

    res.status(201).json({ payment, card: updatedCard });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
