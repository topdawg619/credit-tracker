-- ============================================================
-- Migration: 001_initial_schema.sql
-- Credit Card Tracker — Initial Schema
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ============================================================
-- TABLE: cards
-- ============================================================
CREATE TABLE IF NOT EXISTS cards (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT    NOT NULL,                          -- e.g. "Chase Sapphire Preferred"
    bank            TEXT    NOT NULL,                          -- e.g. "Chase"
    balance         REAL    NOT NULL DEFAULT 0.0,              -- current balance
    credit_limit    REAL    NOT NULL,                          -- total credit limit
    statement_date  INTEGER NOT NULL,                          -- day-of-month (1–28)
    due_date        INTEGER NOT NULL,                          -- day-of-month (1–28)
    minimum_payment REAL    NOT NULL DEFAULT 0.0,              -- minimum payment due
    is_paid         INTEGER NOT NULL DEFAULT 0                 -- 0=unpaid, 1=paid (boolean)
                    CHECK (is_paid IN (0, 1)),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- TABLE: payments
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id         INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    amount          REAL    NOT NULL CHECK (amount > 0),
    payment_date    TEXT    NOT NULL DEFAULT (date('now')),    -- ISO-8601 date string
    type            TEXT    NOT NULL DEFAULT 'partial'
                    CHECK (type IN ('full', 'minimum', 'partial')),
    note            TEXT,
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- TABLE: simulator_history
-- ============================================================
CREATE TABLE IF NOT EXISTS simulator_history (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    inputs      TEXT    NOT NULL,                              -- JSON blob: simulation inputs
    result      TEXT    NOT NULL,                              -- JSON blob: simulation result
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- TABLE: alerts
-- ============================================================
CREATE TABLE IF NOT EXISTS alerts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id      INTEGER REFERENCES cards(id) ON DELETE CASCADE, -- NULL = global alert
    type         TEXT    NOT NULL,                              -- 'due_soon','high_utilization','payment_due', etc.
    message      TEXT    NOT NULL,
    is_dismissed INTEGER NOT NULL DEFAULT 0
                 CHECK (is_dismissed IN (0, 1)),
    created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_payments_card_id        ON payments (card_id);
CREATE INDEX IF NOT EXISTS idx_alerts_card_id          ON alerts   (card_id);
CREATE INDEX IF NOT EXISTS idx_cards_due_date          ON cards    (due_date);
CREATE INDEX IF NOT EXISTS idx_cards_statement_date    ON cards    (statement_date);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date   ON payments (payment_date);

-- ============================================================
-- TRIGGERS: updated_at auto-maintenance
-- ============================================================

-- cards: update updated_at on any row change
CREATE TRIGGER IF NOT EXISTS trg_cards_updated_at
    AFTER UPDATE ON cards
    FOR EACH ROW
    WHEN OLD.updated_at = NEW.updated_at          -- only fire if caller didn't set it manually
BEGIN
    UPDATE cards SET updated_at = datetime('now') WHERE id = OLD.id;
END;

-- payments: update updated_at on any row change
-- (payments table doesn't have updated_at by spec, but we add a shadow trigger-friendly approach)
-- NOTE: payments has no updated_at column per spec — trigger lives on cards only.
-- If a payment is edited we log via created_at immutability (append-only pattern).
