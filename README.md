# SnapZone

**SnapZone** is a creative image upload, preview, and gallery management platform.
It lets you upload JPEG, PNG, and WebP images, browse them in a beautifully
designed editorial gallery, view them full-screen, and delete them when you no
longer need them.

Built as a two-part project — a vanilla JavaScript frontend and a FastAPI
backend — SnapZone demonstrates clean frontend/backend separation with a
documented REST API contract.

## ✨ Features

- **Image upload** with drag-and-drop or file selector
- **Multiple image selection** (up to 10 per batch)
- **FileReader-based previews** — see your images before uploading
- **Client-side validation** — file type (JPEG/PNG/WebP) and size (max 10 MB)
- **Individual file removal** — remove unwanted files before uploading
- **Upload progress** — track each upload as it happens
- **Responsive editorial gallery** — CSS Grid with asymmetrical layouts
- **Search and sort** — filter by filename, sort by newest or oldest
- **Full-screen image viewer** — previous/next navigation, Escape to close
- **Image metadata** — filename, dimensions, file size, upload date
- **Safe deletion** — confirmation dialog before removing any image
- **Persistent storage** — images survive browser refresh and backend restart
- **Mock mode** — frontend works independently without a backend

## 📖 Quick Navigation

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Running the Application](#-running-the-application)
- [How to Use SnapZone](#-how-to-use-snapzone)
- [API Documentation](#-api-documentation)
- [Project Structure](#-project-structure)
- [Configuration](#-configuration)
- [Testing](#-testing)
- [Troubleshooting](#-troubleshooting)
- [Limitations](#-limitations)

## 🛠 Tech Stack

**Frontend** — HTML5, CSS3, Vanilla JavaScript
- CSS Grid and Flexbox for layout
- CSS variables for theming
- JavaScript FileReader API for local image previews
- Fetch API for backend communication
- No frameworks, no build step, no dependencies

**Backend** — Python 3.12+, FastAPI
- FastAPI web framework
- Uvicorn ASGI server
- SQLite with SQLAlchemy ORM
- Pillow for image validation and processing
- Pydantic for data validation
- python-multipart for file uploads
- pytest and httpx for testing

## 📋 Prerequisites

- **Python 3.12 or later**
- A modern web browser (Chrome, Firefox, Safari, Edge)
- `pip` and `venv` (included with Python)

No Node.js, npm, or build tools are required — the frontend is pure HTML, CSS,
and JavaScript.

## 💾 Installation

### 1. Install Git and Python (if needed)

**macOS:**
```bash
# Install Git (if you don't have it)
brew install git

# Install Python 3.12 (if you don't have it)
brew install python@3.12
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install git python3.12 python3.12-venv python3.12-pip
```

**Windows:**
- Download Git from https://git-scm.com/
- Download Python 3.12 from https://python.org/
- During Python installation, check "Add Python to PATH"

### 2. Clone the repository

```bash
git clone https://github.com/varnesh123/SnapZone.git
cd SnapZone
```

### 3. Create a Python virtual environment

From the `backend` directory:

```bash
cd backend
python3 -m venv .venv
```

### 4. Activate the virtual environment

**macOS / Linux:**
```bash
source .venv/bin/activate
```

**Windows:**
```cmd
.venv\Scripts\activate
```

You should see `(.venv)` in your terminal prompt after activation.

### 5. Install backend dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` if you need to change settings. The defaults work for local
development:

| Setting | Default | Description |
|---------|---------|-------------|
| `PORT` | `8000` | Backend server port |
| `BACKEND_CORS_ORIGINS` | `["http://localhost:8766"]` | Allowed frontend origins |
| `DATABASE_URL` | `sqlite:///./snapzone.db` | SQLite database path |
| `STORAGE_DIR` | `./storage/uploads` | Uploaded images directory |
| `MAX_FILE_SIZE` | `10485760` | Max upload size in bytes (10 MB) |

## 🚀 Running the Application

You need **two terminal windows** — one for the backend, one for the frontend.

### Terminal 1 — Start the FastAPI backend

```bash
cd SnapZone/backend
source .venv/bin/activate          # macOS/Linux
# or: .venv\Scripts\activate       # Windows

uvicorn app.main:app --reload --port 8000
```

The backend will be available at **http://127.0.0.1:8000**

### Terminal 2 — Start the frontend

```bash
cd SnapZone/frontend
python3 -m http.server 8766
```

The frontend will be available at **http://localhost:8766**

### Open in your browser

Navigate to **http://localhost:8766**

The frontend is pre-configured to connect to the real backend at
`http://localhost:8000` (mock mode is disabled).

> **Important:** The backend must remain running while you use the frontend.
> If you stop the backend, the frontend will show network errors when trying
> to load or upload images.

## 📷 How to Use SnapZone

### Uploading images

1. Click the **Upload** button in the navigation or hero section
2. Drag images onto the drop zone, or click **browse** to select files
3. Select one or more images (JPEG, PNG, WebP; max 10 MB each; max 10 per batch)
4. Each file gets a FileReader preview — review them before uploading
5. Click the × on any file to remove it from the selection
6. Invalid files show an error message but don't block valid files
7. Click **Upload selected** to send valid images to the backend
8. Watch the progress bar as each file uploads

### Browsing the gallery

- Uploaded images appear in the gallery grid automatically
- Each card shows the filename, dimensions, file size, and upload date
- Use the **Search** box to filter images by filename
- Use the **Sort** dropdown to order by newest or oldest first

### Viewing an image

1. Click any image card (or the **View** button) to open the viewer
2. The viewer shows the full image plus all metadata
3. Click **Previous** or **Next** to navigate between images
4. Press **Escape** to close the viewer
5. Click **Delete** to remove an image (you'll be asked to confirm)

### Deleting an image

1. Click the **Delete** button on any gallery card or in the image viewer
2. Confirm the deletion in the dialog
3. The image is removed from both the gallery and the backend storage
4. Deletion persists — refreshing the browser won't bring it back

## 🔌 API Documentation

The backend exposes a REST API at `http://127.0.0.1:8000`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check (database and storage status) |
| POST | `/api/images` | Upload a single image (multipart, field `file`) |
| GET | `/api/images` | List all images (supports `?sort=newest\|oldest`) |
| GET | `/api/images/{id}` | Get metadata for a single image |
| GET | `/api/images/{id}/file` | Serve the actual image file |
| DELETE | `/api/images/{id}` | Delete an image file and its metadata |

### Interactive documentation

- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc

The full API contract is documented in `docs/API_CONTRACT.md`.

## 📁 Project Structure

```
/SnapZone
├── Blueprint.md              # Project vision and requirements
├── README.md                 # This file
├── docs/
│   └── API_CONTRACT.md       # Backend API integration contract
├── frontend/                 # Frontend (Phase 1)
│   ├── index.html            # Main HTML page
│   ├── css/
│   │   ├── style.css         # Design system tokens & base styles
│   │   ├── components.css    # All UI components
│   │   └── responsive.css    # Mobile/tablet/desktop adaptations
│   ├── js/
│   │   ├── api.js            # API layer (mock + real backend modes)
│   │   ├── upload.js         # File selection, FileReader, validation, upload
│   │   ├── gallery.js        # Gallery rendering, search, sorting
│   │   ├── viewer.js         # Image viewer interactions
│   │   └── app.js            # Application initialization & coordination
│   └── assets/
│       └── images/           # Bundled sample SVG images
└── backend/                  # Backend (Phase 2)
    ├── app/
    │   ├── __init__.py
    │   ├── main.py           # FastAPI app, CORS, health check
    │   ├── config.py         # Pydantic settings from .env
    │   ├── database.py       # SQLAlchemy engine & session
    │   ├── models.py         # Image SQLAlchemy model
    │   ├── schemas.py        # Pydantic request/response schemas
    │   ├── routes/
    │   │   └── images.py     # Upload, gallery, details, file, delete routes
    │   └── services/
    │       └── image_service.py  # Pillow validation, file storage, DB ops
    ├── storage/uploads/      # Uploaded image files (created at runtime)
    ├── tests/
    │   ├── conftest.py       # Test fixtures (isolated temp DB & storage)
    │   ├── test_health.py
    │   ├── test_upload.py
    │   ├── test_gallery.py
    │   └── test_delete.py
    ├── .env.example          # Example environment configuration
    ├── .gitignore            # Backend-specific ignore rules
    └── requirements.txt      # Python dependencies
```

## ⚙️ Configuration

Configuration is handled through environment variables in the `.env` file
(created from `.env.example`):

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_NAME` | `SnapZone` | Application name |
| `DEBUG` | `true` | Debug mode |
| `HOST` | `127.0.0.1` | Bind host |
| `PORT` | `8000` | Bind port |
| `BACKEND_CORS_ORIGINS` | `["http://localhost:8766"]` | Allowed CORS origins |
| `DATABASE_URL` | `sqlite:///./snapzone.db` | SQLite database path |
| `STORAGE_DIR` | `./storage/uploads` | Uploaded images directory |
| `MAX_FILE_SIZE` | `10485760` | Max file size in bytes (10 MB) |
| `MAX_IMAGE_DIMENSION` | `10000` | Max image width/height in pixels |

## 🧪 Testing

Backend tests use pytest and run against an isolated temporary database and
storage directory — they never touch your development data.

```bash
cd backend
source .venv/bin/activate          # macOS/Linux
# or: .venv\Scripts\activate       # Windows

python -m pytest tests/ -v
```

**Test results:** 22 tests covering health, upload, gallery, and delete
endpoints — all passing.

Frontend testing is done manually by opening `index.html` in a browser and
exercising the upload, gallery, viewer, and delete workflows.

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| `python3: command not found` | Install Python 3.12+ from https://python.org/ |
| `pip: command not found` | Install pip: `python3 -m ensurepip --upgrade` |
| `source: command not found` (Windows) | Use `.venv\Scripts\activate` instead of `source .venv/bin/activate` |
| `(.venv)` not showing in prompt | The virtual environment isn't activated. Re-run the activate command. |
| Port 8000 already in use | Another process is using port 8000. Stop it or change `PORT` in `.env`. |
| Port 8766 already in use | Another process is using port 8766. Stop it or use a different port. |
| Backend unavailable / network errors | Make sure the backend is running: `uvicorn app.main:app --port 8000` |
| CORS errors | Check that `BACKEND_CORS_ORIGINS` in `.env` includes `http://localhost:8766` |
| Upload fails with 400 | The file may be too large (>10 MB), corrupted, or an unsupported format. |
| Upload fails with 413 | The file exceeds the server's size limit. Check `MAX_FILE_SIZE` in `.env`. |
| Image not found (404) | The image may have been deleted or the database record is missing. |
| Database/storage permission errors | Make sure the `backend/` directory is writable by your user. |
| Changes not reflecting | Restart the backend server after modifying `.env` or Python code. |

## 📋 File Formats & Limits

| Setting | Value |
|---------|-------|
| Allowed formats | JPEG, PNG, WebP |
| Maximum file size | 10 MB per image |
| Maximum dimensions | 10,000 × 10,000 pixels |
| Maximum images per batch | 10 |

## 💾 Storage

- **Database metadata:** Stored in SQLite at `./snapzone.db` (relative to
  `backend/`)
- **Image files:** Stored as individual files in `./storage/uploads/`
  (relative to `backend/`)
- **No binary image data** is stored inside the SQLite database — only
  metadata (filename, dimensions, size, MIME type, upload timestamp)

## 🔬 Current Limitations

- Single file per upload request (multiple images are uploaded sequentially)
- No pagination on the gallery list (all images returned at once)
- No image resizing or thumbnail generation
- No user accounts or authentication (single-user local gallery)
- Mock mode uses IndexedDB and is separate from real backend data

---

*Built as a two-phase project: frontend (HTML/CSS/JS) and backend (FastAPI).
Integrated through a documented REST API contract.*
