-- ============================================================
-- Seed: 002_seed_data.sql
-- Credit Card Tracker — Realistic Sample Data
-- ============================================================

PRAGMA foreign_keys = ON;

-- ============================================================
-- CARDS (4 sample cards)
-- ============================================================
-- statement_date / due_date = day of month
-- balances are realistic relative to limits

INSERT INTO cards (name, bank, balance, credit_limit, statement_date, due_date, minimum_payment, is_paid, created_at, updated_at)
VALUES
    -- id=1
    (
        'Chase Sapphire Preferred',
        'Chase',
        2847.63,        -- balance
        10000.00,       -- limit   → ~28% utilization
        5,              -- statement closes on 5th of month
        2,              -- due on 2nd of next month
        57.00,          -- minimum payment
        0,              -- not paid yet
        datetime('now', '-45 days'),
        datetime('now', '-2 days')
    ),
    -- id=2
    (
        'Capital One Venture Rewards',
        'Capital One',
        5412.18,        -- balance
        7500.00,        -- limit   → ~72% utilization (high — good for alerts)
        12,             -- statement closes on 12th
        9,              -- due on 9th of next month
        108.00,         -- minimum payment
        0,
        datetime('now', '-60 days'),
        datetime('now', '-1 day')
    ),
    -- id=3
    (
        'Discover it Cash Back',
        'Discover',
        312.45,         -- balance
        5000.00,        -- limit   → ~6% utilization (healthy)
        20,             -- statement closes on 20th
        17,             -- due on 17th of next month
        25.00,          -- minimum payment
        1,              -- already paid this cycle
        datetime('now', '-30 days'),
        datetime('now')
    ),
    -- id=4
    (
        'Citi Double Cash',
        'Citi',
        1950.00,        -- balance
        6000.00,        -- limit   → 32.5% utilization
        28,             -- statement closes on 28th
        25,             -- due on 25th of next month
        39.00,          -- minimum payment
        0,
        datetime('now', '-90 days'),
        datetime('now', '-5 days')
    );

-- ============================================================
-- PAYMENTS (10 sample records)
-- ============================================================
INSERT INTO payments (card_id, amount, payment_date, type, note, created_at)
VALUES
    -- Chase Sapphire (card_id=1)
    (1, 500.00,  date('now', '-30 days'), 'partial',  'Monthly transfer from checking',          datetime('now', '-30 days')),
    (1, 250.00,  date('now', '-15 days'), 'partial',  'Extra payment — reducing balance',        datetime('now', '-15 days')),
    (1, 57.00,   date('now', '-5 days'),  'minimum',  'Minimum due auto-pay',                    datetime('now', '-5 days')),

    -- Capital One Venture (card_id=2)
    (2, 108.00,  date('now', '-28 days'), 'minimum',  'Auto-pay minimum',                        datetime('now', '-28 days')),
    (2, 1000.00, date('now', '-14 days'), 'partial',  'Large payment after bonus',               datetime('now', '-14 days')),
    (2, 108.00,  date('now', '-1 day'),   'minimum',  'Current cycle minimum',                   datetime('now', '-1 day')),

    -- Discover it (card_id=3)
    (3, 312.45,  date('now', '-3 days'),  'full',     'Paid in full — statement balance cleared',datetime('now', '-3 days')),

    -- Citi Double Cash (card_id=4)
    (4, 39.00,   date('now', '-45 days'), 'minimum',  'Auto-pay minimum',                        datetime('now', '-45 days')),
    (4, 500.00,  date('now', '-20 days'), 'partial',  'Transfer from savings',                   datetime('now', '-20 days')),
    (4, 200.00,  date('now', '-7 days'),  'partial',  'Extra principal payment',                 datetime('now', '-7 days'));

-- ============================================================
-- SIMULATOR HISTORY (2 sample runs)
-- ============================================================
INSERT INTO simulator_history (inputs, result, created_at)
VALUES
    (
        '{"card_id":2,"extra_monthly_payment":200,"target_payoff_months":24,"current_apr":22.99}',
        '{"months_to_payoff":19,"total_interest_saved":412.83,"new_monthly_payment":308.00,"payoff_date":"2028-01-09"}',
        datetime('now', '-7 days')
    ),
    (
        '{"card_id":1,"extra_monthly_payment":100,"target_payoff_months":18,"current_apr":21.49}',
        '{"months_to_payoff":16,"total_interest_saved":198.42,"new_monthly_payment":207.00,"payoff_date":"2027-07-02"}',
        datetime('now', '-2 days')
    );

-- ============================================================
-- ALERTS (sample alerts)
-- ============================================================
INSERT INTO alerts (card_id, type, message, is_dismissed, created_at)
VALUES
    (2, 'high_utilization',   'Capital One Venture is at 72% utilization — consider paying down to below 30%.', 0, datetime('now', '-1 day')),
    (2, 'payment_due',        'Capital One Venture minimum payment of $108.00 is due in 9 days.',               0, datetime('now')),
    (1, 'due_soon',           'Chase Sapphire Preferred payment due in 2 days.',                                0, datetime('now')),
    (4, 'payment_due',        'Citi Double Cash minimum payment of $39.00 is due in 25 days.',                  0, datetime('now')),
    (3, 'paid',               'Discover it Cash Back — paid in full this cycle. Great job!',                    1, datetime('now', '-3 days'));
