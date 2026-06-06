# EMI Management System — Installation Guide

## System Architecture

```
emimanagement/
├── backend/          ← NestJS + TypeScript + MongoDB
├── frontend/         ← Next.js 14 + TypeScript + Tailwind + ShadCN
├── docker-compose.yml
└── INSTALL.md
```

## Technology Stack

### Backend
- **Framework**: NestJS 10 (TypeScript)
- **Database**: MongoDB 7 + Mongoose 8
- **Auth**: JWT (access token 15m) + Refresh Tokens (7d)
- **Validation**: class-validator + class-transformer DTOs
- **File Upload**: Multer (disk storage)
- **Reports**: ExcelJS (Excel) + CSV generation
- **Scheduled Tasks**: @nestjs/schedule (daily EMI reminders)
- **API Docs**: Swagger at `/api/docs`

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS + ShadCN UI + Radix UI
- **State Management**: Zustand
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts
- **Auth**: JWT stored in cookies with auto-refresh
- **Notifications**: Sonner (toast)

---

## Option 1: Local Development (Recommended for Dev)

### Prerequisites
- Node.js 20+
- MongoDB (local or Atlas)
- npm or yarn

### Step 1: Setup Backend

```bash
cd emimanagement/backend
npm install
```

Create `.env` file:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/emimanagement-db
JWT_SECRET=your_super_secret_jwt_key_minimum_32_chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_super_secret_refresh_key_minimum_32_chars
JWT_REFRESH_EXPIRES_IN=7d
UPLOAD_PATH=uploads
MAX_FILE_SIZE=10485760
FRONTEND_URL=http://localhost:3000
```

Start backend:
```bash
npm run start:dev       # development (with hot reload)
npm run start:prod      # production
```

Backend runs at: `http://localhost:5000`
Swagger Docs: `http://localhost:5000/api/docs`

### Step 2: Setup Frontend

```bash
cd emimanagement/frontend
npm install
```

Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME=EMI Manager
```

Start frontend:
```bash
npm run dev     # development
npm run build && npm start  # production
```

Frontend runs at: `http://localhost:3000`

---

## Option 2: Docker (One-Command Setup)

### Prerequisites
- Docker Desktop
- Docker Compose

```bash
cd emimanagement
docker-compose up -d
```

Services:
- MongoDB: `localhost:27017`
- Backend API: `http://localhost:5000`
- Frontend: `http://localhost:3000`

Stop all:
```bash
docker-compose down
```

Stop and remove volumes (fresh start):
```bash
docker-compose down -v
```

---

## MongoDB Setup

### Local MongoDB
```bash
# Install MongoDB Community Edition
# Windows: https://www.mongodb.com/try/download/community
# Mac: brew tap mongodb/brew && brew install mongodb-community
# Start MongoDB service
mongod --dbpath /path/to/data/db
```

### MongoDB Atlas (Cloud - Recommended for Production)
1. Create free cluster at https://cloud.mongodb.com
2. Create database user
3. Whitelist IP address
4. Get connection string
5. Set `MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/emimanagement-db`

---

## API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Register new user |
| POST | `/auth/login` | Public | Login with email/mobile |
| POST | `/auth/refresh` | Refresh Token | Get new access token |
| POST | `/auth/logout` | Required | Logout |
| POST | `/auth/forgot-password` | Public | Request password reset |
| POST | `/auth/reset-password` | Public | Reset with token |
| GET | `/auth/me` | Required | Get current user |

### Users (`/api/users`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users/profile` | Required | Get profile |
| PUT | `/users/profile` | Required | Update profile + avatar |
| PATCH | `/users/change-password` | Required | Change password |

### Loans (`/api/loans`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/loans/summary` | Required | Dashboard analytics |
| GET | `/loans` | Required | List loans (filters, pagination) |
| POST | `/loans` | Required | Create loan + documents |
| GET | `/loans/:id` | Required | Get loan details |
| PUT | `/loans/:id` | Required | Update loan |
| DELETE | `/loans/:id` | Required | Delete loan |
| DELETE | `/loans/:id/documents/:filename` | Required | Delete document |

### EMIs (`/api/loans/:loanId/emis`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/loans/:loanId/emis` | Required | Get EMI schedule |
| PATCH | `/loans/:loanId/emis/:number` | Required | Update EMI payment |

### Notifications (`/api/notifications`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/notifications` | Required | Get all notifications |
| PATCH | `/notifications/read-all` | Required | Mark all as read |
| PATCH | `/notifications/:id/read` | Required | Mark one as read |
| DELETE | `/notifications/:id` | Required | Delete notification |

### Reports (`/api/reports`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/reports/loan-summary/excel` | Required | Export all loans Excel |
| GET | `/reports/emi-schedule/:loanId/excel` | Required | EMI schedule Excel |
| GET | `/reports/emi-schedule/:loanId/csv` | Required | EMI schedule CSV |
| GET | `/reports/payment-history` | Required | Payment history |

---

## Database Schema

### Users Collection
```
_id, name, email, mobile, password (hashed), role, isEmailVerified,
avatar, refreshToken, passwordResetToken, passwordResetExpires, lastLogin
```

### Loans Collection
```
_id, userId, loanNumber (unique), loanName, lenderName, loanType,
principalAmount, annualInterestRate, tenureMonths, emiAmount,
startDate, endDate, status, notes, documents[], emiSchedule[]
```

### EMI Installment (embedded in Loan)
```
emiNumber, dueDate, amount, principal, interest, outstandingBalance,
status, paidDate, paidAmount, transactionRef, paymentNotes, paymentProof
```

### Notifications Collection
```
_id, userId, loanId, type, title, message, isRead, daysUntilDue, emiAmount, dueDate
```

---

## Environment Variables

### Backend
| Variable | Required | Description |
|----------|----------|-------------|
| PORT | No | API port (default: 5000) |
| NODE_ENV | Yes | development / production |
| MONGO_URI | Yes | MongoDB connection string |
| JWT_SECRET | Yes | JWT signing secret (32+ chars) |
| JWT_EXPIRES_IN | No | Access token expiry (default: 15m) |
| JWT_REFRESH_SECRET | Yes | Refresh token secret (32+ chars) |
| JWT_REFRESH_EXPIRES_IN | No | Refresh token expiry (default: 7d) |
| UPLOAD_PATH | No | Upload directory (default: uploads) |
| MAX_FILE_SIZE | No | Max file size bytes (default: 10MB) |
| FRONTEND_URL | Yes | Frontend URL for CORS |
| SMTP_HOST | No | Email SMTP host |
| SMTP_USER | No | Email SMTP user |
| SMTP_PASS | No | Email SMTP password |

### Frontend
| Variable | Required | Description |
|----------|----------|-------------|
| NEXT_PUBLIC_API_URL | Yes | Backend API URL |
| NEXT_PUBLIC_APP_NAME | No | App display name |

---

## Features Summary

### ✅ Implemented
- [x] JWT Authentication (access + refresh tokens)
- [x] User Registration with mobile number
- [x] Login with email OR mobile
- [x] Forgot/Reset Password
- [x] Profile management with avatar upload
- [x] Loan CRUD (home, personal, car, education, business, other)
- [x] Auto EMI calculation from tenure (Option 1)
- [x] Auto tenure calculation from EMI amount (Option 2)
- [x] Complete EMI amortization schedule
- [x] EMI payment tracking (paid, overdue, partially paid)
- [x] Payment proof upload per EMI
- [x] Transaction reference tracking
- [x] Document management (upload, view, delete)
- [x] Dashboard with 6 summary cards
- [x] Monthly payment trend chart (AreaChart)
- [x] Loan type distribution chart (PieChart)
- [x] Upcoming EMIs widget (next 30 days)
- [x] Overdue EMIs tracking
- [x] Loan list with search + filters + pagination
- [x] Loan detail page with tabs
- [x] EMI tracker with payment modal
- [x] Notifications system with cron jobs
- [x] Export to Excel (loan summary + EMI schedule)
- [x] Export to CSV
- [x] Payment history report
- [x] Dark/Light mode
- [x] Responsive sidebar (collapsible)
- [x] Role-based authorization (user/admin)
- [x] Swagger API documentation
- [x] Docker + docker-compose setup

### 🔮 Future Enhancements
- [ ] Email notifications (SMTP configured, service ready)
- [ ] SMS notifications via Twilio
- [ ] WhatsApp notifications via Meta API
- [ ] Loan foreclosure calculator
- [ ] PDF report generation (pdfkit installed)
- [ ] Multi-currency support
- [ ] Loan comparison tool
- [ ] Budget planning integration
- [ ] Bank account sync via Plaid/Razorpay
- [ ] Mobile app (React Native)
- [ ] Admin panel
- [ ] Bulk EMI import via CSV
- [ ] Loan co-borrower tracking

---

## Troubleshooting

### Backend won't start
```bash
# Check MongoDB is running
mongosh --eval "db.adminCommand('ping')"

# Check port is free
netstat -ano | findstr :5000  # Windows
lsof -ti:5000 | xargs kill    # Mac/Linux
```

### Frontend API errors
- Ensure backend is running on port 5000
- Check CORS: `FRONTEND_URL` in backend `.env` must match frontend URL
- Check browser console for network errors

### File upload failing
- Ensure `uploads/` directory exists in backend root
- Check write permissions on uploads directory
- Check `MAX_FILE_SIZE` environment variable

### JWT errors after refresh
- Clear browser cookies and log in again
- Check `JWT_SECRET` and `JWT_REFRESH_SECRET` are set correctly
