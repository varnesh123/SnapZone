# SnapZone

A minimal, darkroom-inspired image gallery web app for uploading, previewing, browsing, and managing photographs. SnapZone uses a vanilla HTML/CSS/JavaScript frontend and a Python FastAPI backend, with SQLite for image metadata and local storage for uploaded image files.

> **Project status:** This repository is being populated. Follow the setup instructions below once the application source folders have been pushed.

---

## Quick navigation

- [What SnapZone does](#what-snapzone-does)
- [Tech stack](#tech-stack)
- [Requirements](#requirements)
- [Installation](#installation)
  - [1. Clone the repository](#1-clone-the-repository)
  - [2. Set up the backend](#2-set-up-the-backend)
  - [3. Set up the frontend](#3-set-up-the-frontend)
  - [4. Open SnapZone](#4-open-snapzone)
- [Using the application](#using-the-application)
- [API documentation](#api-documentation)
- [Project structure](#project-structure)
- [Supported files and limits](#supported-files-and-limits)
- [Troubleshooting](#troubleshooting)

---

## What SnapZone does

SnapZone is designed to make working with a personal image collection straightforward:

- Select images or drag and drop them into the upload area.
- Preview selected images before uploading.
- Upload multiple images in one session.
- Browse images in a responsive gallery.
- Search and sort the gallery.
- Open an image in a larger viewer and navigate between images.
- Delete images after confirmation.
- Keep uploaded files and their metadata between application restarts.

The initial version is intended for local, single-user use. It does not require account registration.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, Vanilla JavaScript |
| Image preview | Browser FileReader API |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| Image validation | Pillow |
| Communication | REST API, Fetch API |

## Requirements

Install these before starting:

- **Python 3.10 or newer**
- **pip** (included with most Python installations)
- **Git**
- A modern browser (Chrome, Firefox, Safari, or Edge)

No Node.js or frontend package manager is required for the vanilla JavaScript frontend.

---

## Installation

The frontend and backend run in two separate terminal windows. Keep both running while using SnapZone.

### 1. Clone the repository

Open Terminal (macOS/Linux) or PowerShell (Windows):

```bash
git clone https://github.com/varnesh123/SnapZone.git
cd SnapZone
```

### 2. Set up the backend

Move into the backend folder:

```bash
cd backend
```

Create a virtual environment:

**macOS / Linux**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Windows PowerShell**
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install the Python dependencies:

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If the project includes an environment template, copy it before starting:

**macOS / Linux**
```bash
cp .env.example .env
```

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

Start the API server:

```bash
uvicorn app.main:app --reload --port 8000
```

The backend should now be available at:

- API base: http://127.0.0.1:8000
- Interactive API docs: http://127.0.0.1:8000/docs
- Alternative API docs: http://127.0.0.1:8000/redoc
- Health check: http://127.0.0.1:8000/api/health

Keep this terminal window open.

### 3. Set up the frontend

Open a **second terminal window**. From the repository root, run:

```bash
cd frontend
python3 -m http.server 8766
```

On Windows, use:

```powershell
cd frontend
py -m http.server 8766
```

Keep this terminal window open too.

### 4. Open SnapZone

Visit the following address in your browser:

**http://localhost:8766**

The frontend is served locally, while the FastAPI backend handles image uploads and gallery operations.

---

## Using the application

1. **Open the upload area** from the navigation or upload button.
2. **Choose images** using the file picker, or drag and drop them into the upload area.
3. **Review previews** and remove any item you don't want to upload.
4. **Upload your images.** The app sends the selected files to the backend.
5. **Browse your gallery.** Use search and sorting to find images.
6. **Open an image** to view it larger and move to the previous or next image.
7. **Delete an image** using the viewer's delete action and confirm when prompted.

Uploaded images are stored on the machine running the backend. The database stores image details such as the original filename, file type, size, dimensions, and upload date.

## API documentation

When the backend is running, open **[Swagger UI](http://127.0.0.1:8000/docs)** to inspect and try the API endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend, database, and storage status |
| POST | `/api/images` | Upload an image |
| GET | `/api/images` | List gallery images |
| GET | `/api/images/{id}` | Get image metadata |
| GET | `/api/images/{id}/file` | Retrieve the image file |
| DELETE | `/api/images/{id}` | Delete an image |

## Project structure

The application is organized into separate frontend and backend folders:

```text
SnapZone/
├── frontend/
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── assets/
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   └── services/
│   ├── tests/
│   ├── storage/
│   ├── requirements.txt
│   └── .env.example
├── docs/
│   └── API_CONTRACT.md
└── README.md
```

Generated files such as the SQLite database, uploaded images, virtual environments, and local `.env` files should remain local and should not be committed to Git.

## Supported files and limits

- Accepted formats: **JPEG, PNG, and WebP**
- Maximum image size: **10 MB per image**
- Maximum selection: **10 images per upload batch**
- The backend validates the actual image content; changing a file extension does not make an unsupported file valid.

If a batch contains an invalid file, check the validation message. Valid files should still be uploadable.

## Troubleshooting

### The browser cannot connect to the backend

- Confirm the backend terminal is still running.
- Open http://127.0.0.1:8000/api/health.
- Check that port `8000` is not already being used by another process.

### Port 8000 is already in use

Stop the other process using that port, or configure SnapZone's backend port and frontend API URL consistently. Do not change only one side.

### The frontend page does not load

- Confirm the frontend server is running in the `frontend` directory.
- Open http://localhost:8766.
- Check the terminal for errors.

### Uploads fail

- Confirm the file is JPEG, PNG, or WebP.
- Check that each image is no larger than 10 MB.
- Make sure the backend is running and its storage directory is writable.
- Check the browser developer console and backend terminal for the actual error.

---

## Development notes

- Run backend tests from the `backend` directory after installing dependencies:

  ```bash
  pytest
  ```

- Keep frontend and backend changes separated where practical.
- Do not commit local uploads, database files, virtual environments, or secrets.
- Update this README if setup commands, configuration, or API behavior change.

## License

No license has been added yet. Until a license is included, the repository's code is not explicitly offered for reuse under an open-source license.
