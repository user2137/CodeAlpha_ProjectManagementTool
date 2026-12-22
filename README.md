# TaskFlow — Project Management Tool

TaskFlow is a full-stack project management application built for the **CodeAlpha Full Stack Development Internship**. It enables teams to organize projects, manage tasks across a real-time Kanban board, track deadlines on a calendar, collaborate with registered members, and monitor workspace progress in real time.

---

## Features

- **Firebase Authentication**: Email/Password registration, login, Google Sign-In, forgot/reset password email, persistent sessions (`onAuthStateChanged`), and protected routes.
- **Real-Time Firestore Database**: Live synchronization for `users/`, `projects/`, `tasks/`, and `activities/` collections.
- **Project Management**: Create, view, edit, and delete projects (with confirmation dialog and safe cascading task cleanup), search, status filtering, priority tracking, and member management.
- **Task Management & Kanban Board**: Create, edit, delete, and assign tasks to authorized project members; drag-and-drop Kanban columns (`To Do`, `In Progress`, `Completed`) with quick status controls and persistent updates; slide-over Task Detail Drawer.
- **Dashboard & Calendar**: Dynamic KPIs, SVG completion ring, upcoming deadlines, real-time activity feed, and monthly calendar view.
- **Team & Profile**: View registered users, filter by project teams, and update user profile (`fullName`, `photoURL`) synced with Firebase Auth & Firestore.
- **Theme & Responsiveness**: Dark/Light mode toggle and responsive layouts for desktop, tablet, and mobile.
- **Secure Express Backend**: Firebase Admin SDK ID token verification (`Bearer <idToken>`), Zod request validation, CORS protection, and centralized error handling.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide Icons
- **Backend**: Node.js, Express 5, TypeScript, Zod, CORS
- **Authentication & Database**: Firebase Authentication, Cloud Firestore, Firebase Admin SDK
- **Deployment Targets**: Vercel (Frontend) + Render (Backend)

---

## Screenshots

> Add screenshots of your deployed Dashboard, Kanban Board, Projects, and Mobile views here after deployment:
>
> - `docs/screenshots/dashboard.png`
> - `docs/screenshots/kanban.png`
> - `docs/screenshots/projects.png`

---

## Project Structure

```text
CodeAlpha_ProjectManagementTool/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts
│   │   │   └── firebaseAdmin.ts
│   │   ├── middleware/
│   │   │   ├── authMiddleware.ts
│   │   │   ├── errorHandler.ts
│   │   │   └── validateRequest.ts
│   │   ├── routes/
│   │   │   ├── activityRoutes.ts
│   │   │   ├── healthRoutes.ts
│   │   │   ├── projectRoutes.ts
│   │   │   ├── taskRoutes.ts
│   │   │   └── userRoutes.ts
│   │   ├── utils/
│   │   │   └── firestoreUtils.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── layout/
│   │   ├── projects/
│   │   ├── tasks/
│   │   └── ui/
│   ├── context/
│   │   ├── AppDataContext.tsx
│   │   ├── AuthContext.tsx
│   │   └── ThemeContext.tsx
│   ├── hooks/
│   │   └── useAuth.ts
│   ├── lib/
│   │   └── firebase.ts
│   ├── pages/
│   ├── services/
│   │   └── api.ts
│   ├── types/
│   └── utils/
├── .env.example
├── .gitignore
├── FIREBASE_SETUP.md
├── firestore.indexes.json
├── firestore.rules
├── render.yaml
├── vercel.json
├── package.json
└── vite.config.ts
```

---

## Installation & Local Development

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/CodeAlpha_ProjectManagementTool.git
cd CodeAlpha_ProjectManagementTool
```

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Install Backend Dependencies
```bash
cd backend
npm install
cd ..
```

---

## Environment Variables Setup

### Frontend (`.env`)
Copy `.env.example` to `.env`:
```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
VITE_API_BASE_URL=http://localhost:5000
```

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

> **Security:** Never commit `.env`, `backend/.env`, or any `*firebase-adminsdk*.json` / `serviceAccountKey.json` files. They are excluded in `.gitignore`.

---

## Firebase Setup

See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for complete instructions on:
1. Creating the **TaskFlow** project in Firebase Console.
2. Enabling **Email/Password** and **Google** sign-in providers.
3. Creating Cloud Firestore and publishing [firestore.rules](./firestore.rules).
4. Registering the Web App and generating Admin SDK service account credentials.

---

## Backend Setup & Run

```bash
cd backend
npm run dev       # Starts Express API on http://localhost:5000
npm run build     # Compiles TypeScript to backend/dist
npm run start     # Runs compiled production server
npm run lint      # Type-checks with tsc --noEmit
```

### API Endpoints
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check & Firebase Admin status |
| `GET` | `/api/users` | Bearer Token | List registered TaskFlow users |
| `GET` | `/api/users/me` | Bearer Token | Get authenticated user profile |
| `PATCH` | `/api/users/me` | Bearer Token | Update authenticated user profile |
| `GET` | `/api/projects` | Bearer Token | List projects where user is a member |
| `GET` | `/api/projects/:id` | Bearer Token | Get project details (member/owner only) |
| `POST` | `/api/projects` | Bearer Token | Create project |
| `PATCH` | `/api/projects/:id` | Bearer Token | Update project & members |
| `DELETE` | `/api/projects/:id` | Bearer Token | Delete project & associated tasks (owner only) |
| `GET` | `/api/tasks` | Bearer Token | List tasks for authorized projects |
| `POST` | `/api/tasks` | Bearer Token | Create task (validates project & assignee) |
| `PATCH` | `/api/tasks/:id` | Bearer Token | Update task status, details, or subtasks |
| `DELETE` | `/api/tasks/:id` | Bearer Token | Delete task |
| `GET` | `/api/activities` | Bearer Token | List recent activities for user's projects |

---

## Deployment Instructions

### Backend (Render)
1. Push this repository to GitHub (`CodeAlpha_ProjectManagementTool`).
2. In **Render**, click **New → Web Service** and connect the repository (or use `render.yaml`).
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Set environment variables in Render:
   - `NODE_ENV=production`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY`

### Frontend (Vercel)
1. In **Vercel**, import the `CodeAlpha_ProjectManagementTool` repository (`vercel.json` handles SPA rewrites automatically).
2. Set environment variables in Vercel:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
3. After Vercel deploys, add your Vercel domain (`<your-vercel-domain>.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works in production.

---

## Live Demo Links

> Update these links after completing Vercel and Render deployments:
- **Frontend (Vercel)**: _Pending deployment_
- **Backend Health (Render)**: _Pending deployment_
