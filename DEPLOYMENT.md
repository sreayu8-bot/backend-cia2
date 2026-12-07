# Deployment Guide: PurchaseRequest Flow 🚀
### Deploying to GitHub, Render (Backend API), and Vercel (Frontend Client)

This guide walks you step-by-step through deploying **PurchaseRequest Flow** to production.

---

## 1. Push Code to GitHub

### Step 1.1: Verify `.gitignore`
The project already includes comprehensive root, client, and server `.gitignore` files to ensure sensitive `.env` files and `node_modules/` are **never** committed.

### Step 1.2: Initialize and Push Repository
Open your terminal in the project root:

```bash
# Initialize git repository
git init

# Stage all files
git add .

# Make initial commit
git commit -m "Initial commit: Production-ready PurchaseRequest Flow platform"

# Rename branch to main
git branch -M main

# Add your GitHub repository remote (replace with your repo URL)
git remote add origin https://github.com/<your-username>/purchaserequest-flow.git

# Push to GitHub
git push -u origin main
```

---

## 2. Deploy Backend API to Render

[Render](https://render.com) is recommended for the Express + TypeScript backend.

### Step 2.1: Create Web Service
1. Sign in to your [Render Dashboard](https://dashboard.render.com).
2. Click **New +** ➔ **Web Service**.
3. Connect your GitHub repository (`purchaserequest-flow`).

### Step 2.2: Configure Service Settings
- **Name**: `purchaserequest-flow-api` (or your preferred name)
- **Region**: Choose the region closest to you (e.g., Singapore, Frankfurt, Oregon)
- **Root Directory**: `server`
- **Environment**: `Node`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm run start`
- **Plan Type**: Free (or Starter)

### Step 2.3: Set Environment Variables
In the Render dashboard under **Environment**, add:

| Key | Example Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables production mode |
| `PORT` | `10000` | (Render assigns this automatically, or set `5000`) |
| `MONGODB_URI` | `mongodb+srv://<user>:<password>@cluster0.mongodb.net/purchaserequest_flow?retryWrites=true&w=majority` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | `generate_a_secure_random_string_here_32_chars` | Secret key for signing user tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `https://your-frontend.vercel.app` *(or `*` during initial testing)* | Allowed origin for CORS |

> 💡 **MongoDB Atlas IP Whitelist**: In your MongoDB Atlas dashboard (Network Access), ensure IP `0.0.0.0/0` (Allow access from anywhere) is whitelisted so Render's cloud servers can connect.

### Step 2.4: Deploy & Copy API URL
Click **Deploy Web Service**. Once deployment finishes, Render will provide your public URL (e.g. `https://purchaserequest-flow-api.onrender.com`).
Test it by visiting:
`https://purchaserequest-flow-api.onrender.com/api/health`

---

## 3. Deploy Frontend Client to Vercel

[Vercel](https://vercel.com) provides instant global edge deployment for Vite React SPAs.

### Step 3.1: Import Project into Vercel
1. Sign in to your [Vercel Dashboard](https://vercel.com).
2. Click **Add New...** ➔ **Project**.
3. Select your GitHub repository (`purchaserequest-flow`).

### Step 3.2: Configure Build Settings
- **Project Name**: `purchaserequest-flow`
- **Framework Preset**: `Vite`
- **Root Directory**: Click **Edit** and select **`client`**
- **Build Command**: `npm run build` (Default)
- **Output Directory**: `dist` (Default)

### Step 3.3: Set Environment Variables
Under **Environment Variables**, add:

| Name | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://purchaserequest-flow-api.onrender.com` (Your Render API URL without trailing slash) |

### Step 3.4: Deploy!
Click **Deploy**.
Vercel will bundle and deploy your application.

> 💡 **SPA Routing**: The project already includes [`client/vercel.json`](client/vercel.json) with SPA route rewrites, so deep routes like `/requests`, `/dashboard`, and `/admin/users` will reload without 404 errors.

---

## 4. Post-Deployment Verification Checklist

- [ ] Visit `https://your-frontend.vercel.app`
- [ ] Log in with `admin@prflow.io` / `Password123!` or click an instant demo role button
- [ ] Create a new purchase request with an item and cost
- [ ] Log in as Manager (`sarah.manager@prflow.io`) and authorize Step 1
- [ ] Log in as Admin (`admin@prflow.io`) and grant final authorization
- [ ] Check the **Analytics** page to confirm charts are displaying MongoDB aggregations
- [ ] Download a CSV report from the **Purchase Requests** page
- [ ] Inspect the **Audit Trail** to confirm all events are logged

