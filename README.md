# SnapZone

SnapZone is a creative image upload, preview and gallery management platform.
It is built as two independent parts developed by two teammates:

- **Frontend** (`feature/frontend` branch): HTML5, CSS3, vanilla JavaScript,
  Editorial Darkroom aesthetic.
- **Backend** (`feature/backend` branch): Python, FastAPI, SQLite, SQLAlchemy,
  Pillow.

The two parts integrate through a documented REST API contract
(`docs/API_CONTRACT.md`).

---

## Repository Structure

```
/SnapZone
├── Blueprint.md              # Project vision and requirements
├── README.md                 # This file
├── docs/
│   └── API_CONTRACT.md       # Backend API integration contract
├── frontend/                 # Phase 1 - Frontend (complete)
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── assets/
└── backend/                  # Phase 2 - Backend (this branch)
    ├── app/
    │   ├── main.py
    │   ├── config.py
    │   ├── database.py
    │   ├── models.py
    │   ├── schemas.py
    │   ├── routes/images.py
    │   └── services/image_service.py
    ├── storage/uploads/
    ├── tests/
    ├── requirements.txt
    ├── .env.example
    └── .gitignore
```

---

## Backend Setup (macOS)

### 1. Navigate to the backend directory

```bash
cd backend
```

### 2. Create and activate a virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment

Copy the example environment file and adjust as needed:

```bash
cp .env.example .env
```

Key settings in `.env`:
- `BACKEND_CORS_ORIGINS=http://localhost:8766` — frontend dev server origin
- `DATABASE_URL=sqlite:///./snapzone.db` — SQLite database path
- `STORAGE_DIR=./storage/uploads` — directory for uploaded images
- `MAX_FILE_SIZE=10485760` — 10 MB max per image

### 5. Run the server

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://127.0.0.1:8000`.

### 6. Swagger documentation

Interactive API documentation is available at:

```
http://127.0.0.1:8000/docs
```

Alternative ReDoc documentation:

```
http://127.0.0.1:8000/redoc
```

---

## Running Tests

From the `backend` directory with the virtual environment activated:

```bash
python -m pytest tests/ -v
```

Tests use an isolated temporary SQLite database and temporary storage
directory — they never touch the development database or uploaded files.

---

## Frontend Setup

The frontend is static HTML/CSS/JS — no build step required.

```bash
cd frontend
python3 -m http.server 8766
```

Open `http://localhost:8766` in a browser. The frontend runs in mock mode
by default. To connect to the real backend, set `mock: false` in
`frontend/js/api.js` and ensure the backend is running on port 8000.

---

## Git Collaboration

- `main` — shared baseline (Blueprint.md only)
- `feature/frontend` — frontend work (complete, Phase 1)
- `feature/backend` — backend work (this branch, Phase 2)

Do not modify frontend files from the backend branch. Integrate through pull
requests.
