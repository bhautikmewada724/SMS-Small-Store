# Stock Management System

A simple MERN stack application for managing inventory in small stores.

## Features

- User authentication and role-based authorization (Owner/Staff)
- Product, Category, and Supplier management
- Purchase and Sales tracking with automatic stock adjustments
- Stock adjustments and low stock alerts
- Reports with CSV/PDF export
- Dashboard with key metrics
- Swagger API documentation

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp ../.env.example .env
```

4. Update `.env` with your values:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/stockmng
JWT_SECRET=your-super-secret-jwt-key
CORS_ORIGIN=http://localhost:5173
SEED_ADMIN_EMAIL=admin@store.com
SEED_ADMIN_PASSWORD=admin123
```

5. Seed the database:
```bash
npm run seed
```

6. Start the server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

## Demo Credentials

**Owner Account:**
- Email: admin@store.com
- Password: admin123

**Staff Account:**
- Email: staff@store.com
- Password: staff123

## API Documentation

Once the backend is running, visit: http://localhost:5000/api/docs

## Demo Script

1. Login with owner credentials
2. View dashboard metrics (stock value, low stock count, today's sales)
3. Create a new category and product
4. Create a purchase order - notice stock increases
5. Create a sale - notice stock decreases
6. Download invoice PDF from sales
7. Check reports section for CSV/PDF exports
8. Visit Swagger docs to see all API endpoints

## Project Structure

```
STKMNG/
├── backend/          # Express.js API server
├── frontend/         # React + Vite client
├── README.md
└── .env.example
```

## Tech Stack

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- JWT Authentication
- Swagger Documentation
- PDF/CSV Export

**Frontend:**
- React + Vite
- React Router
- Tailwind CSS
- Axios for API calls
- Context for state management
