# 💳 Credit Card Tracker

A full-stack Credit Card Tracker with a built-in FICO Score Simulator.

## Backend Stack

- **Node.js + Express** — REST API
- **SQLite (better-sqlite3)** — persistent local database
- **Socket.io** — real-time updates to connected clients
- **Multer + xlsx** — Excel/CSV file parsing

## Quick Start

```bash
cd backend
npm install
npm start
# API running at http://localhost:3001
```

## API Reference

### Cards

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cards` | List all cards with totals |
| GET | `/api/cards/:id` | Single card + recent payments |
| POST | `/api/cards` | Add a card |
| PUT | `/api/cards/:id` | Update a card |
| DELETE | `/api/cards/:id` | Delete a card |
| POST | `/api/cards/:id/payments` | Log a payment |

**POST /api/cards body:**
```json
{
  "name": "Chase Sapphire",
  "bank": "Chase",
  "balance": 1200.00,
  "credit_limit": 10000.00,
  "statement_date": "2024-01-15",
  "due_date": "2024-02-10",
  "minimum_payment": 35.00
}
```

### Upload

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload Excel/CSV, returns parsed card data |

Upload a `.xlsx`, `.xls`, or `.csv` file with field `file`. Recognized columns: `name`, `bank`, `balance`, `credit_limit`, `statement_date`, `due_date`, `minimum_payment`.

### Simulator

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/simulator` | Config, score ranges, recent history |
| POST | `/api/simulator/calculate` | Run FICO simulation |
| GET | `/api/simulator/history` | Paginated simulation history |

**POST /api/simulator/calculate body:**
```json
{
  "currentScore": 720,
  "totalCreditLimit": 30000,
  "totalBalance": 8000,
  "onTimePayments": 48,
  "latePayments": 1,
  "oldestAccountAge": 84,
  "newAccounts": 1,
  "hardInquiries": 2
}
```

**Response:**
```json
{
  "inputs": { ... },
  "result": {
    "estimatedFICO": 718,
    "scoreRange": "Good",
    "breakdown": {
      "paymentHistory":    { "weight": "35%", "score": 85, "label": "Good", "details": "..." },
      "creditUtilization": { "weight": "30%", "score": 72, "label": "Good", "details": "26.7% utilization" },
      "lengthOfHistory":   { "weight": "15%", "score": 80, "label": "Good", "details": "..." },
      "creditMix":         { "weight": "10%", "score": 80, "label": "Good", "details": "..." },
      "newCredit":         { "weight": "10%", "score": 82, "label": "Good", "details": "..." }
    },
    "recommendations": [ "..." ],
    "projections": {
      "utilUnder10pct": { "label": "If utilization drops below 10%", "projectedScore": 755, "scoreDelta": 37 },
      "utilUnder20pct": { "label": "If utilization drops below 20%", "projectedScore": 738, "scoreDelta": 20 },
      "utilUnder30pct": { "label": "If utilization drops below 30%", "projectedScore": 721, "scoreDelta": 3  }
    },
    "utilization": 26.67
  }
}
```

## Real-time Events (Socket.io)

| Event | Payload |
|-------|---------|
| `card:created` | New card object |
| `card:updated` | Updated card object |
| `card:deleted` | `{ id }` |
| `payment:logged` | `{ payment, card }` |
| `simulator:calculated` | `{ inputs, result }` |

## Database Schema

```sql
cards (id, name, bank, balance, credit_limit, statement_date, due_date, minimum_payment, created_at, updated_at)
payments (id, card_id, amount, payment_date, type, created_at)
simulator_history (id, inputs JSON, result JSON, created_at)
```
