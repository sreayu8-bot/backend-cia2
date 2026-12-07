# PurchaseRequest Flow 🚀
## 🌐 Live Demo

- **Web app:** https://purchaserequest-flow-web.onrender.com
- **API:** https://purchaserequest-flow-api.onrender.com

> Hosted on Render's free plan. If the app has been idle, the first load can take up to 1 minute while the server wakes up.

**Demo login:** use any account from the "User Roles and Seed Demo Credentials" table below.
### Enterprise Internal Purchase Request & Approval Management Platform

**PurchaseRequest Flow** is a full-stack, enterprise-grade web application built to streamline and digitize corporate purchase requisitions, multi-tier approval workflows, spending tracking, and immutable audit compliance.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router v7, React Hook Form, Zod, Recharts, Lucide Icons, Axios, React Hot Toast |
| **Backend** | Node.js, Express.js, TypeScript, RESTful Architecture, JWT, bcryptjs, Zod Validation, Multer, Morgan, Helmet, Rate Limiter |
| **Database** | MongoDB with Mongoose ODM (includes seamless automatic in-memory fallback for local zero-config evaluation) |
| **Security** | Role-Based Access Control (RBAC), bcrypt 10-round salt hashing, tamper-evident append-only audit trail |

---

## 👥 User Roles & Seed Demo Credentials

All test accounts are pre-configured with the password: `Password123!`

| Role | Name | Email | Job Title & Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | Alexander Vance | `admin@prflow.io` | Chief Information Officer (Full system access, workflows, user RBAC, audit logs) |
| **Manager / Approver** | Sarah Jenkins | `sarah.manager@prflow.io` | VP of Engineering (Manages & authorizes Engineering & Design requisitions) |
| **Manager / Approver** | Marcus Chen | `marcus.manager@prflow.io` | Director of Finance & Operations (Manages Finance, Marketing & Ops approvals) |
| **Employee** | Elena Rostova | `elena.dev@prflow.io` | Lead Full Stack Architect (Creates & tracks engineering requests) |
| **Employee** | David Miller | `david.miller@prflow.io` | Senior SRE (Hardware workstation & DevOps tool requisitions) |
| **Employee** | Priya Sharma | `priya.sharma@prflow.io` | Lead Product Designer (Design tooling, lab furniture requisitions) |
| **Employee** | James Wilson | `james.wilson@prflow.io` | Marketing & Growth Lead (Campaign storage & SaaS requisitions) |
| **Employee** | Aisha Patel | `aisha.patel@prflow.io` | Senior People Operations Specialist (HR department requisitions) |

> 💡 **Quick Switcher**: The platform includes a **1-click Role Switcher** inside the left sidebar and login page to switch between Admin, Manager, and Employee seamlessly without retyping credentials.

---

## 🌟 Key Application Features

### 1. Multi-Tier Configurable Approval Workflow
- **Tier 1 (Under ₹5,000)**: Single-tier approval by Department Manager.
- **Tier 2 (₹5,000 – ₹25,000)**: Two-tier approval by Department Manager followed by Finance/Admin review.
- **Tier 3 (Above ₹25,000)**: Executive capital expenditure authorization by Department Head followed by Senior Executive / CIO final sign-off.
- **Fully Configurable in Admin Panel**: Admins can customize limits, rename stages, and dynamically add sequential approval steps without code changes.

### 2. Comprehensive Purchase Request Lifecycle
- Automatic PR number generator: `PR-YYYY-XXXX` (e.g. `PR-2026-0001`).
- Real-time automatic total cost calculation (`Quantity × Unit Price`).
- Document attachment support (PDF, Word, Excel, PNG, JPG up to 10MB).
- Multi-state workflow transitions: `Draft` ➔ `Pending` ➔ `In Review` ➔ `Approved` / `Rejected` / `Info Requested` ➔ `Resubmitted` / `Cancelled`.
- Mandatory feedback reason on rejection or clarification requests.

### 3. Immutable Append-Only Audit Trail
- Records every event: PR creation, edits, stage approvals, rejections, clarifications, resubmissions, role modifications, and workflow rule changes.
- Stores historical actor snapshots (`id`, `name`, `email`, `role`), previous vs modified state values, timestamps, and IP addresses.
- Protected by backend immutability—normal users and approvers cannot modify or delete audit entries.

### 4. Interactive Analytics Dashboard (Recharts + MongoDB)
- Monthly Purchase Spending Trend (requested vs approved ₹ INR).
- Monthly Approval vs Rejection comparison.
- Department spending breakdown and budget quota utilization bars.
- Purchase categories distribution.
- Key financial indicators (Total Approved Spend, Average Requisition Value, Overall Approval Rate %).

### 5. In-App Notification Center
- Real-time alerts on request submission, approval required, final authorization, rejection, and information requests.
- Dropdown badge with unread counters, mark-as-read, and 1-click navigation to the requisition.

### 6. CSV Export
- Instant export of company purchase requests with full metadata, amounts, requesters, statuses, and delivery dates.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18+ or v20+ or v24+
- **npm**: v9+
- *(Optional)* Local MongoDB instance. If MongoDB is not running locally, the server automatically starts an in-memory database fallback so the app works immediately out-of-the-box!

### 1. Installation
Clone the repository and install dependencies across the root workspace, backend server, and frontend client:

```bash
# Install root monorepo tooling (concurrently)
npm install

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
cd ..
```

### 2. Environment Configuration
Copy the example environment files if you want custom values (the server also works out-of-the-box with sensible local defaults and an automatic in-memory MongoDB fallback):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

| File | Variable | Default / Example | Description |
| :--- | :--- | :--- | :--- |
| `server/.env` | `PORT` | `5000` | API server listening port |
| `server/.env` | `MONGODB_URI` | `mongodb://127.0.0.1:27017/purchaserequest_flow` | MongoDB connection URI (falls back to in-memory MongoDB if unreachable in dev) |
| `server/.env` | `JWT_SECRET` | `...` | Secret used to sign and verify JWT tokens |
| `server/.env` | `JWT_EXPIRES_IN` | `7d` | JWT token expiration window |
| `server/.env` | `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s) or `*` |
| `client/.env` | `VITE_API_URL` | `http://localhost:5000` | Base URL for the backend API |

### 3. Seed Database
Initialize the database with 8 user accounts, 5 departments, 5 categories, 3 configurable approval tiers, and realistic purchase requests:

```bash
npm run seed
# or: cd server && npm run seed
```

### 4. Run Development Servers

Run both backend and frontend concurrently from the project root:
```bash
npm run dev
```
*(Windows users can also run `start.bat` or `start.ps1`.)*

Or start them separately in two terminals:

In terminal 1 (Backend API on port 5000):
```bash
cd server
npm run dev
```

In terminal 2 (Frontend Client on port 5173):
```bash
cd client
npm run dev
```

Open your browser and navigate to:
👉 **`http://localhost:5173`**

### 5. Production Build
Build both the TypeScript Express server and the Vite React client:
```bash
npm run build
```

---

## 📁 Project Structure

```text
PurchaseRequest Flow/
├── client/                  # React 18 + Vite + TypeScript + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/      # Navbar, Sidebar, StatusBadge, WorkflowTimeline, Notifications
│   │   ├── contexts/        # AuthContext (JWT session & demo role switcher)
│   │   ├── layouts/         # DashboardLayout
│   │   ├── pages/           # Dashboard, Requests, Create, Detail, Approvals, Analytics, Admin pages
│   │   ├── services/        # Axios API client & formatting helpers
│   │   └── types/           # Shared TypeScript interfaces
│   ├── vercel.json          # SPA rewrite configuration for Vercel
│   └── .env.example
├── server/                  # Node.js + Express + TypeScript + Mongoose backend
│   ├── src/
│   │   ├── config/          # Constants & DB connection (with in-memory MongoDB fallback)
│   │   ├── controllers/     # Auth, Requests, Admin, Departments, Categories, Notifications
│   │   ├── middleware/      # JWT auth, RBAC, Multer uploads, Zod validation, error handler
│   │   ├── models/          # Mongoose schemas (User, PurchaseRequest, Workflow, AuditLog, etc.)
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Audit trail, workflow engine, notification service
│   │   ├── utils/           # Database seeding & verification script
│   │   └── validators/      # Zod validation schemas
│   ├── uploads/             # Uploaded attachment storage (gitignored except .gitkeep)
│   └── .env.example
├── render.yaml              # Render Blueprint for backend deployment
├── DEPLOYMENT.md            # Step-by-step Render + Vercel deployment guide
├── package.json             # Monorepo scripts (dev, build, seed)
└── .env.example
```

---

## 📚 REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create a new employee account
- `POST /api/auth/login` - Authenticate and retrieve JWT token
- `POST /api/auth/logout` - Sign out
- `GET /api/auth/me` - Get current authenticated user session
- `PUT /api/auth/profile` - Update name, phone, job title
- `PUT /api/auth/password` - Change account password

### Purchase Requests (`/api/requests`)
- `GET /api/requests` - Search & filter requests (status, department, category, date, pagination, sorting)
- `POST /api/requests` - Create a new request (supports multipart form file uploads)
- `GET /api/requests/:id` - Get detailed PR, approval timeline, actions, and audit logs
- `PUT /api/requests/:id` - Edit request (permitted prior to approval)
- `POST /api/requests/:id/cancel` - Cancel active request
- `POST /api/requests/:id/approve` - Authorize request step (Manager/Admin)
- `POST /api/requests/:id/reject` - Reject request with mandatory reason (Manager/Admin)
- `POST /api/requests/:id/request-info` - Request clarification from employee (Manager/Admin)
- `POST /api/requests/:id/resubmit` - Revise and resubmit request after feedback
- `GET /api/requests/export` - Export requests to CSV spreadsheet

### Health & Lookup (`/api`)
- `GET /api/health` - Service health check
- `GET /api/departments` - List active departments (authenticated)
- `GET /api/categories` - List active purchase categories (authenticated)

### Administration (`/api/admin`)
- `GET /api/admin/users` - List all company users
- `POST /api/admin/users` - Create user with specific role & department
- `PUT /api/admin/users/:id` - Update user details or reassign role
- `PATCH /api/admin/users/:id/status` - Activate or deactivate account
- `GET /api/admin/workflows` - List approval threshold tiers
- `POST /api/admin/workflows` - Create new threshold tier
- `PUT /api/admin/workflows/:id` - Update threshold limits or sequential steps
- `DELETE /api/admin/workflows/:id` - Delete threshold tier
- `GET /api/admin/departments` - List departments, budgets, and spent amounts
- `POST /api/admin/departments` - Create new department
- `PUT /api/admin/departments/:id` - Update department budget or manager
- `DELETE /api/admin/departments/:id` - Deactivate or delete department
- `GET /api/admin/categories` - List purchase categories
- `POST /api/admin/categories` - Create new category
- `PUT /api/admin/categories/:id` - Update category details
- `DELETE /api/admin/categories/:id` - Deactivate or delete category
- `GET /api/admin/audit-logs` - Query append-only audit trail
- `GET /api/admin/analytics` - Retrieve aggregated spending charts and metrics

### Notifications (`/api/notifications`)
- `GET /api/notifications` - Get user notifications and unread count
- `PATCH /api/notifications/:id/read` - Mark single notification as read
- `PATCH /api/notifications/read-all` - Mark all notifications as read

---

## ☁️ Deployment

This repository is pre-configured for cloud deployment:
- **Backend (Render)**: Configured via [`render.yaml`](render.yaml) (`rootDir: server`, `npm install && npm run build`, `npm run start`).
- **Frontend (Vercel)**: Configured via [`client/vercel.json`](client/vercel.json) with SPA fallback rewrites.
- **Full Walkthrough**: See [`DEPLOYMENT.md`](DEPLOYMENT.md) for environment variables, MongoDB Atlas setup, and verification steps.

---

## 🔒 Security & Data Integrity Highlights

1. **Role-Based Access Control**: Backend authorization middleware enforces roles on every sensitive endpoint. Frontend visual controls are never trusted alone.
2. **Immutable Audit Trail**: Audit entries are append-only. Modification and deletion endpoints do not exist in the API.
3. **Data Protection on Deletion**: Departments and categories linked to existing purchase records cannot be hard deleted; they are automatically deactivated to protect transaction history and foreign key references.
4. **Input Validation**: Strict Zod schemas sanitize and validate all request bodies, query strings, and monetary numbers.
5. **Rate Limiting & Headers**: Helmet security headers and express-rate-limit protect against brute force and denial of service attacks.

