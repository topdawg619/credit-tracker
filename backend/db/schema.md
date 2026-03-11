# Credit Card Tracker — Database Schema

SQLite database powering the Credit Card Tracker backend.

---

## Tables

### `cards`
Stores each credit card account.

| Column           | Type    | Constraints                    | Description                         |
|------------------|---------|--------------------------------|-------------------------------------|
| id               | INTEGER | PK AUTOINCREMENT               | Unique card ID                      |
| name             | TEXT    | NOT NULL                       | Card name (e.g. "Chase Sapphire")   |
| bank             | TEXT    | NOT NULL                       | Issuing bank                        |
| balance          | REAL    | NOT NULL, DEFAULT 0            | Current balance owed                |
| credit_limit     | REAL    | NOT NULL                       | Total credit limit                  |
| statement_date   | INTEGER | NOT NULL                       | Day-of-month statement closes (1–28)|
| due_date         | INTEGER | NOT NULL                       | Day-of-month payment is due (1–28)  |
| minimum_payment  | REAL    | NOT NULL, DEFAULT 0            | Minimum payment amount              |
| is_paid          | INTEGER | CHECK IN (0,1), DEFAULT 0      | 1 = paid this cycle                 |
| created_at       | TEXT    | DEFAULT datetime('now')        | Row creation timestamp              |
| updated_at       | TEXT    | DEFAULT datetime('now')        | Last updated (auto via trigger)     |

**Auto-trigger:** `trg_cards_updated_at` — sets `updated_at = datetime('now')` on every UPDATE.

---

### `payments`
Append-only ledger of all payments made against cards.

| Column       | Type    | Constraints                          | Description                   |
|--------------|---------|--------------------------------------|-------------------------------|
| id           | INTEGER | PK AUTOINCREMENT                     | Unique payment ID             |
| card_id      | INTEGER | FK → cards(id) ON DELETE CASCADE     | Which card was paid           |
| amount       | REAL    | CHECK (amount > 0)                   | Payment amount                |
| payment_date | TEXT    | DEFAULT date('now')                  | ISO-8601 date of payment      |
| type         | TEXT    | CHECK IN ('full','minimum','partial')| Payment type                  |
| note         | TEXT    |                                      | Optional memo                 |
| created_at   | TEXT    | DEFAULT datetime('now')              | Record created timestamp      |

---

### `simulator_history`
Stores FICO / payoff simulator runs as JSON blobs.

| Column     | Type    | Constraints             | Description             |
|------------|---------|-------------------------|-------------------------|
| id         | INTEGER | PK AUTOINCREMENT        | Unique run ID           |
| inputs     | TEXT    | NOT NULL                | JSON: simulator inputs  |
| result     | TEXT    | NOT NULL                | JSON: simulator output  |
| created_at | TEXT    | DEFAULT datetime('now') | Run timestamp           |

---

### `alerts`
Tracks notifications for due dates, high utilization, etc.

| Column       | Type    | Constraints                       | Description                      |
|--------------|---------|-----------------------------------|----------------------------------|
| id           | INTEGER | PK AUTOINCREMENT                  | Unique alert ID                  |
| card_id      | INTEGER | FK → cards(id) ON DELETE CASCADE  | NULL = global/system alert       |
| type         | TEXT    | NOT NULL                          | Alert category (see below)       |
| message      | TEXT    | NOT NULL                          | Human-readable alert text        |
| is_dismissed | INTEGER | CHECK IN (0,1), DEFAULT 0         | 1 = user dismissed               |
| created_at   | TEXT    | DEFAULT datetime('now')           | Created timestamp                |

**Alert types:** `due_soon` | `high_utilization` | `payment_due` | `paid`

---

## Indexes

| Index                      | Table    | Column(s)      | Purpose                          |
|----------------------------|----------|----------------|----------------------------------|
| idx_payments_card_id       | payments | card_id        | Fast payment lookup per card     |
| idx_alerts_card_id         | alerts   | card_id        | Fast alert lookup per card       |
| idx_cards_due_date         | cards    | due_date       | Sort/filter by due date          |
| idx_cards_statement_date   | cards    | statement_date | Sort/filter by statement date    |
| idx_payments_payment_date  | payments | payment_date   | Date-range queries on payments   |

---

## Triggers

| Trigger               | Table | Event  | Action                                  |
|-----------------------|-------|--------|-----------------------------------------|
| trg_cards_updated_at  | cards | UPDATE | Sets `updated_at = datetime('now')`     |

---

## Migration Files

| File                   | Description                  |
|------------------------|------------------------------|
| `001_initial_schema.sql` | Creates all tables, indexes, triggers |
| `002_seed_data.sql`    | Inserts sample cards, payments, simulator runs, alerts |
| `migrate.js`           | Node.js migration runner     |

### Running Migrations

```bash
# Schema only
node backend/db/migrate.js

# Schema + seed data
node backend/db/migrate.js --seed

# Full reset (drop DB and re-run everything)
node backend/db/migrate.js --reset --seed
```

---

## Sample Data Summary

| Table              | Rows |
|--------------------|------|
| cards              | 4    |
| payments           | 10   |
| simulator_history  | 2    |
| alerts             | 5    |

**Cards seeded:**
- Chase Sapphire Preferred — $2,847.63 / $10,000 (28% util)
- Capital One Venture Rewards — $5,412.18 / $7,500 (72% util — triggers alert)
- Discover it Cash Back — $312.45 / $5,000 (6% util — paid this cycle)
- Citi Double Cash — $1,950.00 / $6,000 (32.5% util)
