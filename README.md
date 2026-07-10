# FreshMart - Modern Supermarket E-Commerce Platform

Production-ready full-stack online supermarket built with Node.js, Express, MongoDB and vanilla JavaScript. Designed for the Nigerian market with Paystack/Flutterwave payment integration.

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Setup environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Seed the database
```bash
npm run seed
```

### 4. Start the server
```bash
npm run dev   # development
npm start     # production
```

### Access
- Store:     http://localhost:5000
- Admin:     http://localhost:5000/admin
- API:       http://localhost:5000/api

## Default Accounts (after seeding)
| Role       | Email                     | Password      |
|------------|---------------------------|---------------|
| Super Admin| admin@freshmart.com       | Admin@12345   |
| Admin      | manager@freshmart.com     | Manager@123   |
| Customer   | amaka@example.com         | User@12345    |

## Coupon Codes
- WELCOME10 — 10% off (min ₦5,000)
- FRESH500  — ₦500 off (min ₦10,000)
- FREESHIP  — Free delivery
- MEGA25    — 25% off (min ₦15,000)

## Tech Stack
- Backend:  Node.js 18+, Express.js
- Database: MongoDB + Mongoose
- Auth:     JWT + bcrypt
- Payments: Paystack, Flutterwave
- Frontend: HTML5, CSS3, Vanilla JS (ES Modules)
- Security: Helmet, CORS, Rate Limiting, Mongo Sanitize

## Project Structure
```
freshmart/
├── backend/
│   ├── config/         # DB connection, constants
│   ├── controllers/    # Business logic
│   ├── middleware/      # Auth, error handler
│   ├── models/         # MongoDB schemas
│   ├── routes/         # API endpoints
│   ├── services/       # Email service
│   └── utils/          # Helpers, seeder
├── frontend/
│   ├── css/            # Design system styles
│   ├── js/modules/     # API client, UI utils, Navbar
│   └── pages/          # All HTML pages
├── admin/              # Admin dashboard SPA
└── package.json
```

## API Endpoints (summary)
- POST /api/auth/register, /api/auth/login
- GET  /api/products, /api/products/home-data, /api/products/search
- GET/POST /api/cart, /api/wishlist
- POST /api/orders
- GET  /api/admin/analytics, /api/admin/orders, /api/admin/products
