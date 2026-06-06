# EMI Management API Reference

Base URL: `http://localhost:5000/api`

All protected routes require header: `Authorization: Bearer <token>`

---

## Auth

### POST /auth/signup
```json
{ "name": "John", "email": "john@example.com", "password": "secret123" }
```
**Response** `201`: `{ success, token, user }`

### POST /auth/login
```json
{ "email": "john@example.com", "password": "secret123" }
```
**Response** `200`: `{ success, token, user }`

### GET /auth/me  `[protected]`
Returns current logged-in user.

---

## Loans  `[all protected]`

### GET /loans
List all loans (emiSchedule excluded). Returns `{ success, count, data }`.

### GET /loans/summary
Aggregate totals: totalLoans, activeLoans, totalPrincipal, totalMonthlyEMI, totalPaid, totalPending, totalOverdue.

### POST /loans  (multipart/form-data)
| Field | Required | Description |
|---|---|---|
| loanName | ✓ | e.g. "Home Loan SBI" |
| lenderName | ✓ | e.g. "SBI Bank" |
| loanType | | home / car / personal / education / business / other |
| principalAmount | ✓ | e.g. 500000 |
| annualInterestRate | ✓ | e.g. 10 (for 10%) |
| startDate | ✓ | ISO date e.g. 2024-01-01 |
| tenureMonths | one of these | e.g. 60 |
| emiAmount | one of these | e.g. 10623 (back-calculates tenure) |
| notes | | optional notes |
| documents | | up to 10 files (PDF/image/Word, max 10MB each) |

EMI is auto-calculated if you provide tenure. Tenure is auto-calculated if you provide emiAmount.

### GET /loans/:id
Full loan detail including complete emiSchedule.

### PUT /loans/:id  (multipart/form-data)
Update loanName, lenderName, loanType, status (active/closed/defaulted), notes. Also attach new documents.

### DELETE /loans/:id
Delete loan and all uploaded documents.

---

## EMI Status

### PATCH /loans/:id/emi/:emiNumber
```json
{ "status": "paid", "paidDate": "2024-02-05", "remarks": "paid via UPI" }
```
`status` can be: `pending` | `paid` | `overdue`

Returns updated full emiSchedule array.

---

## Documents

### DELETE /loans/:id/documents/:filename
Remove a specific uploaded document from the loan.

Documents are served statically at: `GET /uploads/<userId>/<filename>`
