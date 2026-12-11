# TablePulse — MERN Restaurant QR Ordering, KDS, Waiter Alert & POS

Complete production-ready MERN stack project structured for **Vercel (Frontend)** and **Render (Backend)** + **MongoDB Atlas**.

## 8 Core Features + POS Integration
1. **Per-Table QR Menu** (`/menu/:tableNumber`): Guests scan table QR and browse live menu with categories, Veg filter, search, and stock awareness.
2. **Live Kitchen Display Screen (KDS)** (`/kitchen`): Real-time Socket.io order tickets with table number, item notes, prep timer, sound chime, and status buttons (`Confirmed` → `Preparing` → `Ready` → `Served`).
3. **Instant Confirmation & Ready Time**: Guests get instant order confirmation, estimated ready time, and live status stepper.
4. **1-Tap Call Waiter**: Guests tap "Call Waiter" (`Call Waiter`, `Water & Cutlery`, `Request Bill`, `Table Assistance`) → instant alert on `/waiter`.
5. **Flexible Payment Modes**: Pay Online (UPI/Card), Pay at Table, or Pay at Counter.
6. **Owner Dashboard** (`/owner`): Live orders, Menu CRUD, Stock auto-deduction & low-stock alerts, Table QR Code generator, and GST POS Receipts.
7. **WhatsApp Order Alerts & EOD Sales Summary**: Automatic WhatsApp alert on every new order + 1-click End-of-Day Sales Summary (`simulation`, `twilio`, or `meta` Cloud API modes).
8. **1-Tap Google Review & Feedback**: Post-meal star rating, comment, and 1-tap Google Review redirect.
9. **Billing / POS Integration**: Built-in GST POS receipt ledger + optional `POS_WEBHOOK_URL` sync for external POS systems.

---

## Local Development

### 1. Backend
```bash
cd backend
cp .env.example .env
# Set MONGODB_URI to your MongoDB Atlas or local MongoDB connection string
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

### Demo Staff Accounts (Auto-Seeded on First Start)
- **Owner:** `owner@restaurant.com` / `password123`
- **Kitchen:** `kitchen@restaurant.com` / `password123`
- **Waiter:** `waiter@restaurant.com` / `password123`

---

## Deployment Guide (Render + Vercel)

### Step A: MongoDB Atlas (Free Tier)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Allow Network Access `0.0.0.0/0` (for Render) and copy your `MONGODB_URI`.

### Step B: Backend on Render
1. Push this repository to GitHub.
2. On [Render](https://render.com), click **New → Web Service** (or **Blueprint** using `render.yaml`).
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables:
   - `MONGODB_URI`: your Atlas connection string
   - `JWT_SECRET`: a strong random string
   - `CLIENT_URL`: your Vercel URL (e.g. `https://your-app.vercel.app`)
   - `WHATSAPP_MODE`: `simulation` (or `twilio` / `meta` with credentials)
5. Deploy and copy your Render backend URL (e.g. `https://restaurant-qr-pos-backend.onrender.com`).

### Step C: Frontend on Vercel
1. On [Vercel](https://vercel.com), click **Add New → Project** and import your GitHub repo.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_URL`: your Render backend URL (e.g. `https://restaurant-qr-pos-backend.onrender.com`, without trailing slash)
4. Deploy! (`frontend/vercel.json` handles SPA client-side routing automatically.)
"# Resturant-Project" 
