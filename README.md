# SealProof – Document Signing & Verification
This project is a digital-signature based web app for securely signing legal documents.

## Folders
- backend/: Node.js Express API
- frontend/: React (or HTML/CSS/JS) UI
- docs/: Coursework files


## Quick Start (without Docker)

### Backend
1. Open a terminal in `backend/`
2. Install packages:
   - `npm install`
3. Create a `.env` file in `backend/`:
   - `MONGO_URI=your_mongodb_connection_string`
   - `JWT_SECRET=your_secret_key`
4. Run the API:
   - `npm run dev` (or `npm start`)

Backend runs on `http://localhost:5000`.

### Frontend
1. Open a terminal in `frontend/`
2. Install packages:
   - `npm install`
3. Run:
   - `npm start`

Frontend runs on `http://localhost:3000`.
