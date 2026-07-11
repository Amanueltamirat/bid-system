# 🏥 Hospital Procurement System

A comprehensive web-based procurement management system that digitizes the entire procurement lifecycle - from tender creation to contract awarding.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0-green.svg)
![React](https://img.shields.io/badge/react-18.2-blue.svg)
![MongoDB](https://img.shields.io/badge/mongodb-7.0-green.svg)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [User Roles](#-user-roles)
- [System Workflow](#-system-workflow)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Default Credentials](#-default-credentials)
- [API Endpoints](#-api-endpoints)
- [Project Structure](#-project-structure)
- [Scripts](#-scripts)
- [Roadmap](#-roadmap)

---

## ✨ Features

### 🏗 Tender Management
- Create, Read, Update, Delete tenders
- Excel import for bulk item creation
- Tender lifecycle: Draft → Published → Under Evaluation → Awarded → Completed
- Tender cancellation with audit trail
- Document upload support

### 💰 Bid Management
- Item-by-item bid submission
- File upload for compliance documents (Cloudinary)
- AI-powered compliance analysis
- AI shelf-life verification
- AI equivalency checking
- Auto-scoring: Technical, Financial, Delivery, Compliance
- Duplicate bid prevention
- Bid withdrawal

### 📊 Evaluation & Scoring
- Manual scoring with interactive sliders
- Auto-scoring engine
- Weighted score calculation based on tender criteria
- Evaluation progress tracking
- Final evaluation submission

### 🔍 Comparison & Award
- Side-by-side comparison matrix
- Item-by-item best price auto-highlighting
- Click-to-select winners per item
- Bidder rankings with scores
- Radar & Bar charts for visual comparison
- Committee voting with quorum tracking
- Award confirmation with winners page

### 👥 User Management
- JWT authentication
- 7 role-based access control levels
- User CRUD (Admin only)
- Role change with automatic permission assignment
- User activation/deactivation
- Bidder registration, verification & blacklisting

### 📧 Notifications
- Email on tender published (all bidders)
- Email on bid submitted (bidder confirmation)
- Email on tender awarded (winner notification)
- Email on bidder verified
- Toast notifications throughout the app

### 📈 Dashboard & Reports
- Admin dashboard with procurement statistics
- Bidder-specific dashboard
- Interactive charts (Trends, Distribution, Savings)
- Reports generation, Print, Export, Share

---

## 🛠 Tech Stack

| Category | Technology |
|----------|-----------|
| **Frontend Framework** | React 18 with Vite |
| **Styling** | Tailwind CSS |
| **Animations** | Framer Motion |
| **State Management** | React Query (TanStack Query) |
| **Tables** | TanStack React Table |
| **Charts** | Chart.js, React-ChartJS-2 |
| **Forms** | React Hook Form |
| **Backend Framework** | Express.js |
| **Database** | MongoDB with Mongoose ODM |
| **Authentication** | JWT (JSON Web Tokens), bcryptjs |
| **File Upload** | Multer, Cloudinary |
| **Email** | Nodemailer |
| **Excel** | SheetJS (xlsx) |
| **Date Handling** | date-fns |
| **Notifications** | react-hot-toast |

---

## 👥 User Roles

| Role | Permissions |
|------|------------|
| **ADMIN** | Full system access - Manage users, tenders, settings |
| **PROCUREMENT_OFFICER** | Create/Edit tenders, Evaluate bids, Manage bidders |
| **COMMITTEE_MEMBER** | View tenders, Evaluate bids, Cast votes |
| **DEPARTMENT_HEAD** | Create tenders, View reports, **Award tenders** |
| **CFO** | View reports, Financial overview, Approve awards |
| **BIDDER** | Submit bids, Track own bids, View won tenders |
| **VIEWER** | View tenders only (read-only) |

---

### 🔄 System Workflow
## STEP 1: CREATE TENDER
- Admin/Procurement creates tender with items
- Import items manually or via Excel
- Set evaluation criteria weights
- Set timeline (deadline, dates)
- Status: DRAFT

## STEP 2: PUBLISH TENDER
- Admin reviews and publishes
- Email notifications sent to all registered bidders
- Status: PUBLISHED

## STEP 3: SUBMIT BIDS
- Bidders view published tenders
-  Fill unit prices for each item
-   pload compliance documents
-  analyzes: compliance, shelf-life, equivalency
-   Auto-scoring: Technical, Financial, Delivery, Compliance
-     Confirmation email sent to bidder
-  Status: SUBMITTED

## STEP 4: START EVALUATION
 - Admin clicks "Start Evaluation"
 - All bids scored by evaluation engine
 -  Status: UNDER_EVALUATION

## STEP 5: EVALUATE & SCORE
 - Committee reviews each bid
 -  Adjust scores with sliders (0-100)
 -   Add evaluation comments
 -    Submit final evaluation
 -   All bids scored

 ## STEP 6: COMPARE & SELECT
 - View side-by-side comparison matrix
 -  Auto-highlighted best prices per item (green)
 -   Click to select preferred bidder per item (blue)
 -    Rankings with scores
 -     Winners selected

## STEP 7: COMMITTEE VOTE
 - Committee members cast votes
 - APPROVE / REJECT / ABSTAIN
 -  Track voting progress
 -  Quorum required: 50%+
 -   Majority decision recorded

## STEP 8: AWARD TENDER
 - Department Head reviews selections
 -  Confirms award
 -   Winners notified via email
 -    Status: AWARDED

## STEP 9: VIEW WINNERS
- Winners page shows all awarded items
-  Item-by-item breakdown
-   Award values and details
-     Download award letters
-  Complete 

text

---

## 🚀 Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **MongoDB** (v7.0 or higher)
- **npm** or **yarn**

### Step 1: Clone Repository

```bash
git clone https://github.com/your-username/hospital-procurement-system.git
cd hospital-procurement-system
Step 2: Install Dependencies
bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
Step 3: Configure Environment
bash
cd server
cp .env.example .env
Edit .env with your configuration values.

Step 4: Seed Database
bash
cd server
npm run seed
This creates default users, bidders, and sample tenders.

Step 5: Start Application
Terminal 1 - Backend:

bash
cd server
npm run dev
Backend runs on: http://localhost:5000

Terminal 2 - Frontend:

bash
cd client
npm run dev
Frontend runs on: http://localhost:5173

Step 6: Login
Open http://localhost:5173 and login with credentials below.

🔧 Environment Variables
Create .env in server/ directory:

env
# Server Configuration
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb://localhost:27017/hospital_bids

# JWT Authentication
JWT_SECRET=your_jwt_secret_key_change_this
JWT_EXPIRE=7d

# Cloudinary (File Upload - Optional)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email Configuration (Nodemailer - Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=noreply@hospital-procurement.com

# OpenAI (Optional - for enhanced AI features)
OPENAI_API_KEY=your_openai_api_key
🔑 Default Credentials
Hospital Staff
Role	Email	Password
Admin	admin@hospital.com	Admin123!
Procurement Officer	robert.wilson@hospital.com	Officer123!
Committee Member 1	michael.chen@hospital.com	Member123!
Committee Member 2	emily.brown@hospital.com	Member123!
Department Head	lisa.anderson@hospital.com	Head123!
CFO	james.thompson@hospital.com	CFO1234!
Viewer	viewer@hospital.com	Viewer123!
External
Role	Email	Password
Bidder	bidder@medtech.com	Bidder123!
⚠️ Important: Change all passwords in production environment!

📡 API Endpoints
Base URL: http://localhost:5000/api
Authentication
text
POST   /auth/login              - Login user
GET    /auth/me                 - Get current user
POST   /auth/logout             - Logout user
Tenders
text
GET    /tenders                 - Get all tenders
GET    /tenders/active          - Get active tenders
GET    /tenders/filter-options  - Get filter options
GET    /tenders/:id             - Get single tender
POST   /tenders                 - Create tender
PUT    /tenders/:id             - Update tender
DELETE /tenders/:id             - Delete tender
POST   /tenders/:id/publish     - Publish tender
POST   /tenders/:id/cancel      - Cancel tender
POST   /tenders/:id/start-evaluation - Start evaluation
POST   /tenders/:id/submit-evaluation - Submit final evaluation
POST   /tenders/:id/award       - Award tender
GET    /tenders/:id/winners     - Get winners
GET    /tenders/:id/committee   - Get committee members
POST   /tenders/:id/committee   - Add committee member
POST   /tenders/:tenderId/vote  - Cast committee vote
GET    /tenders/:tenderId/voting-status - Get voting status
Bids
text
GET    /bids/tender/:tenderId           - Get bids for tender
GET    /bids/tender/:tenderId/evaluation - Get bids with evaluation
POST   /bids                            - Submit bid
POST   /bids/:bidId/evaluate            - Evaluate bid
POST   /bids/:bidId/submit              - Submit draft bid
POST   /bids/:bidId/withdraw            - Withdraw bid
GET    /bids/comparison/:tenderId       - Get comparison matrix
POST   /bids/export-comparison/:tenderId - Export comparison
GET    /bids/my-bid/:tenderId           - Get my bid for tender
GET    /bids/my-bids                    - Get all my bids
GET    /bids/my-won-bids                - Get my won bids
GET    /bids/:bidId                     - Get single bid
Bidders
text
GET    /bidders                 - Get all bidders
GET    /bidders/stats           - Get bidder statistics
POST   /bidders                 - Register bidder
GET    /bidders/:id             - Get single bidder
PUT    /bidders/:id             - Update bidder
POST   /bidders/:id/verify      - Verify/Activate bidder
POST   /bidders/:id/blacklist   - Blacklist bidder
Users (Admin Only)
text
GET    /users                   - Get all users
GET    /users/stats             - Get user statistics
POST   /users                   - Create user
PUT    /users/:id               - Update user
PUT    /users/:id/role          - Change user role
PUT    /users/:id/toggle-status - Activate/Deactivate
DELETE /users/:id               - Delete user
Dashboard
text
GET    /dashboard/stats         - Get dashboard statistics
GET    /dashboard/active-tenders - Get active tenders
GET    /dashboard/recent-activities - Get recent activities
GET    /dashboard/analytics     - Get analytics data
Reports
text
GET    /reports                 - Generate report
GET    /reports/filters         - Get filter options
POST   /reports/share           - Share report
GET    /reports/shared/:id      - View shared report
📁 Project Structure
text
hospital-procurement-system/
│
├── client/                              # React Frontend
│   ├── src/
│   │   ├── components/                  # Reusable Components
│   │   │   ├── AIInsightCard.jsx
│   │   │   ├── AuditTrail.jsx
│   │   │   ├── BidList.jsx
│   │   │   ├── CommitteeManager.jsx
│   │   │   ├── CommitteeVotes.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── DocumentViewer.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── ExcelImport.jsx
│   │   │   ├── ExportButton.jsx
│   │   │   ├── LoadingOverlay.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── RoleBasedRender.jsx
│   │   │   ├── ScoreGauge.jsx
│   │   │   ├── ShareModal.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── SubmitBidModal.jsx
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx
│   │   ├── layouts/
│   │   │   ├── AuthLayout.jsx
│   │   │   └── DashboardLayout.jsx
│   │   ├── pages/
│   │   │   ├── AIAssistant.jsx
│   │   │   ├── BidComparison.jsx
│   │   │   ├── BidderDetail.jsx
│   │   │   ├── BidderRegistration.jsx
│   │   │   ├── Bidders.jsx
│   │   │   ├── BidEvaluation.jsx
│   │   │   ├── Committee.jsx
│   │   │   ├── CompareTenders.jsx
│   │   │   ├── CreateTender.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Documents.jsx
│   │   │   ├── Evaluation.jsx
│   │   │   ├── Financial.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Reports.jsx
│   │   │   ├── Settings.jsx
│   │   │   ├── SharedReport.jsx
│   │   │   ├── SubmitBid.jsx
│   │   │   ├── TenderDetail.jsx
│   │   │   ├── TenderList.jsx
│   │   │   ├── Unauthorized.jsx
│   │   │   ├── UserManagement.jsx
│   │   │   └── Winners.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── globals.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── server/                              # Express Backend
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── database.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── bid.controller.js
│   │   ├── bidder.controller.js
│   │   ├── committee.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── evaluation.controller.js
│   │   ├── tender.controller.js
│   │   ├── upload.controller.js
│   │   └── user.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   └── error.middleware.js
│   ├── models/
│   │   ├── AuditLog.js
│   │   ├── Bid.js
│   │   ├── Bidder.js
│   │   ├── Document.js
│   │   ├── Tender.js
│   │   └── User.js
│   ├── routes/
│   │   ├── ai.routes.js
│   │   ├── auth.routes.js
│   │   ├── bid.routes.js
│   │   ├── bidder.routes.js
│   │   ├── dashboard.routes.js
│   │   ├── document.routes.js
│   │   ├── report.routes.js
│   │   ├── settings.routes.js
│   │   ├── tender.routes.js
│   │   └── user.routes.js
│   ├── services/
│   │   ├── ai.services.js
│   │   ├── autoAward.service.js
│   │   ├── evaluation.service.js
│   │   ├── notification.service.js
│   │   └── scheduler.service.js
│   ├── seeds/
│   │   └── seed.js
│   ├── utils/
│   │   └── logger.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── .gitignore
├── LICENSE
└── README.md
📜 Scripts
Backend (server/)
bash
npm run dev          # Start development server with nodemon
npm start            # Start production server
npm run seed         # Seed database with sample data
npm run seed:destroy # Destroy and reseed database
Frontend (client/)
bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
🗺 Roadmap
✅ Phase 1: Core (Completed)
Authentication & Role-Based Access Control

Tender Management (CRUD, Publish, Cancel)

Bid Submission with AI Analysis

Evaluation & Scoring System

Comparison Matrix

Committee Voting System

Award Tender & Winners Page

✅ Phase 2: Enhancement (Completed)
Email Notifications (4 types)

Bidder Management (Register, Verify, Blacklist)

Reports & Analytics

Excel Import for Items

User Management Dashboard

File Upload with Cloudinary

📅 Phase 3: Production (Planned)
Auto-Award Scheduler (cron job)

Performance Optimization

Security Hardening

Docker Containerization

CI/CD Pipeline

Unit & Integration Tests

🚀 Phase 4: Advanced (Future)
Contract Management

Delivery & Payment Tracking

Real-time Notifications (WebSocket)

Mobile Application (React Native)

API Documentation (Swagger/OpenAPI)

Multi-language Support

🤝 Contributing
Contributions are welcome! Please follow these steps:

Fork the repository

Create your feature branch (git checkout -b feature/AmazingFeature)

Commit your changes (git commit -m 'Add some AmazingFeature')

Push to the branch (git push origin feature/AmazingFeature)

Open a Pull Request

📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

🙏 Acknowledgments
React

Tailwind CSS

MongoDB

Express.js

Vite

All open-source libraries used in this project
