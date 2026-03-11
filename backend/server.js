const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const db = require('./db');
const cardsRouter      = require('./routes/cards');
const simulatorRouter  = require('./routes/simulator');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'] }));
app.use(express.json());

// Attach io to every request so routes can emit events
app.use((req, _res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/cards',      cardsRouter);
app.use('/api/simulator',  simulatorRouter);

// File upload setup
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  fileFilter: (_req, file, cb) => {
    const allowed = ['.xlsx', '.xls', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// POST /api/upload — parse spreadsheet, return preview (don't save yet)
app.post('/api/upload/preview', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No valid file uploaded' });

  try {
    const ext = path.extname(req.file.originalname).toLowerCase();
    let rows = [];

    if (ext === '.csv') {
      const content = fs.readFileSync(req.file.path, 'utf8');
      const lines = content.trim().split('\n');
      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      rows = lines.slice(1).map((line) => {
        const vals = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
        return Object.fromEntries(headers.map((h, i) => [h, vals[i] || '']));
      });
    } else {
      const wb = XLSX.readFile(req.file.path);
      const ws = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
    }

    // Normalize column names
    const normalize = (row) => {
      const lower = {};
      for (const [k, v] of Object.entries(row)) lower[k.toLowerCase().replace(/\s+/g, '_')] = v;
      return {
        name: lower['card_name'] || lower['name'] || '',
        bank: lower['bank'] || '',
        balance: parseFloat(lower['balance']) || 0,
        credit_limit: parseFloat(lower['credit_limit'] || lower['limit']) || 0,
        statement_date: lower['statement_date'] || lower['statement_closing_date'] || lower['report_date'] || '',
        due_date: lower['due_date'] || lower['payment_due_date'] || '',
        minimum_payment: parseFloat(lower['minimum_payment'] || lower['min_payment']) || 0,
      };
    };

    const preview = rows.filter((r) => r).map(normalize).filter((r) => r.name);

    // Cleanup temp file
    fs.unlinkSync(req.file.path);

    res.json({ preview, count: preview.length });
  } catch (err) {
    try { fs.unlinkSync(req.file.path); } catch {}
    res.status(500).json({ error: 'Failed to parse file: ' + err.message });
  }
});

// POST /api/upload/import — actually save the previewed data
app.post('/api/upload/import', express.json(), (req, res) => {
  const { cards, replace = false } = req.body;
  if (!Array.isArray(cards) || cards.length === 0) {
    return res.status(400).json({ error: 'No cards to import' });
  }

  try {
    const insertCard = db.prepare(`
      INSERT INTO cards (name, bank, balance, credit_limit, statement_date, due_date, minimum_payment)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const importAll = db.transaction((cardList) => {
      if (replace) db.prepare('DELETE FROM cards').run();
      const inserted = [];
      for (const c of cardList) {
        const r = insertCard.run(
          c.name, c.bank || 'Unknown',
          parseFloat(c.balance) || 0,
          parseFloat(c.credit_limit) || 0,
          c.statement_date || null,
          c.due_date || null,
          parseFloat(c.minimum_payment) || 0
        );
        inserted.push(db.prepare('SELECT * FROM cards WHERE id = ?').get(r.lastInsertRowid));
      }
      return inserted;
    });

    const inserted = importAll(cards);
    io.emit('cards:imported', { count: inserted.length });
    res.json({ imported: inserted.length, cards: inserted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard — aggregated stats for dashboard
app.get('/api/dashboard', (_req, res) => {
  try {
    const cards = db.prepare(`
      SELECT *,
        CASE WHEN credit_limit > 0 THEN ROUND(balance / credit_limit * 100, 2) ELSE 0 END AS utilization_pct
      FROM cards ORDER BY due_date ASC
    `).all();

    const totals = db.prepare(`
      SELECT
        COALESCE(SUM(balance), 0)       AS total_balance,
        COALESCE(SUM(credit_limit), 0)  AS total_limit,
        COALESCE(SUM(credit_limit) - SUM(balance), 0) AS available_credit,
        CASE WHEN COALESCE(SUM(credit_limit),0) > 0
          THEN ROUND(SUM(balance) / SUM(credit_limit) * 100, 2)
          ELSE 0 END                     AS overall_utilization
      FROM cards
    `).get();

    const today = new Date().toISOString().split('T')[0];

    // Add status badges
    const enriched = cards.map((c) => {
      let status = 'on_track';
      const util = c.utilization_pct;

      if (c.due_date && c.due_date < today) status = 'overdue';
      else if (util >= 30) status = 'at_risk';
      else if (c.statement_date) {
        const daysToStatement = Math.ceil((new Date(c.statement_date) - new Date(today)) / 86400000);
        if (daysToStatement <= 5 && c.balance > 0) status = 'at_risk';
      }

      return { ...c, status };
    });

    // Alerts
    const alerts = [];
    for (const c of enriched) {
      if (c.utilization_pct >= 30) {
        alerts.push({
          type: 'utilization',
          severity: 'warning',
          card: c.name,
          message: `${c.name}: utilization is ${c.utilization_pct}% — pay down before statement date!`,
        });
      }
      if (c.statement_date) {
        const days = Math.ceil((new Date(c.statement_date) - new Date(today)) / 86400000);
        if (days >= 0 && days <= 5 && c.balance > 0) {
          alerts.push({
            type: 'statement_due',
            severity: 'danger',
            card: c.name,
            message: `${c.name}: statement closes in ${days} day${days === 1 ? '' : 's'}! Pay $${c.balance.toFixed(2)} NOW to report $0 balance.`,
          });
        }
      }
    }

    res.json({ cards: enriched, totals, alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Socket.io connection handler
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n🚀 Credit Tracker API running at http://localhost:${PORT}`);
  console.log(`📡 Socket.io ready`);
});
