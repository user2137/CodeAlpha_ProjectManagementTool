# TaskFlow Firebase Setup Guide (Phase 2)

Follow these steps in the [Firebase Console](https://console.firebase.google.com/) to connect TaskFlow to a dedicated Firebase project.

## 1. Create the Firebase Project
1. Click **Add project** and name it **TaskFlow** (separate from any other projects).
2. Complete the creation wizard (Google Analytics is optional).

## 2. Enable Email/Password Authentication
1. Go to **Build -> Authentication -> Get started**.
2. Open the **Sign-in method** tab.
3. Select **Email/Password**, toggle **Enable**, and click **Save**.

## 3. Create Cloud Firestore Database
1. Go to **Build -> Firestore Database -> Create database**.
2. Choose your preferred region and start in **Production mode**.
3. Open the **Rules** tab and paste the contents of `firestore.rules` from the project root, then click **Publish**.

## 4. Configure Frontend Web App Credentials
1. Go to **Project Settings (gear icon) -> General -> Your apps**.
2. Click the **Web (`</>`)** icon, register an app named `TaskFlow Web`, and copy the `firebaseConfig` values.
3. Copy `.env.example` to `.env` in the project root and paste those values into `VITE_FIREBASE_*`.

## 5. Configure Backend Firebase Admin SDK Credentials
1. Go to **Project Settings -> Service accounts**.
2. Click **Generate new private key** and download the JSON file (keep it outside the repo or never commit it).
3. Copy `backend/.env.example` to `backend/.env`.
4. Set:
   - `FIREBASE_PROJECT_ID` from `project_id`
   - `FIREBASE_CLIENT_EMAIL` from `client_email`
   - `FIREBASE_PRIVATE_KEY` from `private_key` (keep `\n` escaped inside double quotes).

## 6. Verify Locally
1. Start the backend:
   ```bash
   cd backend
   npm run dev
   ```
   Check `http://localhost:5000/api/health` — `firebaseAdminConfigured` should be `true`.
2. Start the frontend:
   ```bash
   npm run dev
   ```
   Register a new user at `http://localhost:5173/register`, verify the `users/{uid}` document appears in Firestore, and test profile updates, password reset, and logout.
