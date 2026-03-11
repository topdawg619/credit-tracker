const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

// Store uploads in /tmp
const upload = multer({
  dest: '/tmp/credit-tracker-uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.xlsx', '.xls', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx, .xls, and .csv files are allowed'));
    }
  }
});

/**
 * Normalise a row from spreadsheet to our card schema.
 * Tries to be flexible with column names.
 */
function normalizeRow(raw) {
  const row = {};
  // Lowercase all keys for matching
  const keys = Object.keys(raw).reduce((acc, k) => {
    acc[k.toLowerCase().replace(/\s+/g, '_')] = raw[k];
    return acc;
  }, {});

  row.name          = keys.name || keys.card_name || keys.card || '';
  row.bank          = keys.bank || keys.issuer || keys.lender || keys.institution || '';
  row.balance       = parseFloat(keys.balance || keys.current_balance || keys.amount_owed || 0) || 0;
  row.credit_limit  = parseFloat(keys.credit_limit || keys.limit || keys.credit_line || 0) || 0;
  row.statement_date = keys.statement_date || keys.statement || null;
  row.due_date      = keys.due_date || keys.payment_due || null;
  row.minimum_payment = parseFloat(keys.minimum_payment || keys.min_payment || keys.minimum || 0) || 0;

  return row;
}

// POST /api/upload — parse Excel/CSV and return card data
router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Field name must be "file".' });
  }

  try {
    const workbook = XLSX.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    // Clean up temp file
    try { fs.unlinkSync(req.file.path); } catch (_) {}

    if (!rawRows.length) {
      return res.status(422).json({ error: 'Spreadsheet is empty or has no parseable rows.' });
    }

    const cards = rawRows.map(normalizeRow).filter(c => c.name); // require at least a name
    const skipped = rawRows.length - cards.length;

    res.json({
      parsed: cards.length,
      skipped,
      cards,
      message: `Parsed ${cards.length} card(s) from "${req.file.originalname}".${skipped ? ` ${skipped} row(s) skipped (missing name).` : ''}`
    });
  } catch (err) {
    // Clean up on error
    try { if (req.file) fs.unlinkSync(req.file.path); } catch (_) {}
    res.status(500).json({ error: `Failed to parse file: ${err.message}` });
  }
});

// Error handler for multer
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

module.exports = router;
