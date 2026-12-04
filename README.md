# SnapZone — Frontend (Phase 1)

Editorial Darkroom photography platform: a complete, interactive frontend for
uploading, previewing, and managing an image collection. Built with vanilla web
technologies and a swappable mock/real API layer.

## Visual direction — Editorial Darkroom

- Deep charcoal background (`#141414`)
- Off-white typography (`#e8e8e8`)
- Acid-lime accent colour (`#bfff00`)
- Bold editorial typography
- Asymmetrical, image-focused grid layouts
- Minimal borders, careful whitespace, restrained transitions

## Technology stack

- HTML5
- CSS3 (CSS Grid & Flexbox, CSS variables)
- Vanilla JavaScript (ES modules via classic scripts)
- JavaScript `FileReader` API (mandatory — used for local previews)
- Fetch API
- IndexedDB (mock-mode persistence)

No frameworks, no UI libraries, no build step.

## Folder structure

```
frontend/
├── index.html
├── css/
│   ├── style.css        # Design system tokens + base
│   ├── components.css   # All components (nav, hero, upload, gallery, viewer)
│   └── responsive.css   # Mobile/tablet/desktop adaptations
├── js/
│   ├── app.js           # Initialisation, UI coordination, notifications
│   ├── upload.js        # File selection, drag-drop, FileReader previews, validation
│   ├── gallery.js       # Gallery rendering, search, sorting
│   ├── api.js           # All backend communication (mock + real modes)
│   └── viewer.js        # Image viewer (prev/next, close, delete, keyboard)
└── assets/
    ├── images/          # Bundled sample images (SVG)
    └── icons/
```

## How to run

There is no build step. Open `frontend/index.html` in a browser, or serve it
with any static file server:

```bash
# From the repository root
cd frontend
python3 -m http.server 8766
# Then open http://localhost:8766
```

The frontend runs entirely in mock mode by default — no backend required.

## Mock mode vs real backend mode

In `frontend/js/api.js`, the `CONFIG` object controls the mode:

```js
const CONFIG = {
  mock: true,      // true = IndexedDB mock API (no backend needed)
  mock: false,     // false = real FastAPI backend
  baseURL: "http://localhost:8000",
  latency: 600,    // simulated network delay in mock mode
};
```

- **Mock mode (default):** Uploads, listing, details and deletion are handled by
  a mock API that persists data in IndexedDB, so the gallery survives a refresh.
  Bundled sample images seed an empty gallery. Clearly distinguished from real
  server uploads.
- **Real backend mode:** Set `mock: false` and point `baseURL` at your FastAPI
  server. The frontend uses the same `api.js` functions — no structural changes
  required.

Endpoint contract (real backend):

```
GET    /api/health
POST   /api/images
GET    /api/images
GET    /api/images/{id}
GET    /api/images/{id}/file
DELETE /api/images/{id}
```

## Features implemented

- **Navigation:** SnapZone brand, Gallery / Upload / Search / Collections links, responsive.
- **Hero:** Editorial headline ("Every frame has a story"), subtitle, upload call-to-action, live collection statistic.
- **Upload workspace:** File input, drag-and-drop, multiple selection, FileReader-based previews, per-file validation (type + 10 MB), individual removal, validation errors shown beside files, max 10 images/batch, upload progress, cancel-ready flow, no auto-upload.
- **Preview workspace:** Thumbnail, filename, size, format, validation status, remove option for every selected file.
- **Gallery:** CSS Grid with asymmetrical proportions, hover interactions, filenames/dates, search, newest/oldest sort, empty/loading/error states.
- **Image viewer:** Large preview, filename, dimensions, size, upload date, prev/next, close, delete-with-confirmation, Escape + arrow-key navigation.
- **Feedback:** Consistent notifications for success, failure, invalid files, deletion, network errors, empty and loading states.
- **Accessibility:** Semantic HTML, skip link, visible focus states, ARIA labels, keyboard navigation, proper contrast.
- **Persistence:** IndexedDB mock storage survives browser refresh.

## Tested

All major controls were exercised in a real Chromium browser via Playwright:
page load, sample gallery seeding, search, sorting, image viewer open/navigate/close,
delete with confirmation, notification display, and responsive layout checks across
desktop, tablet and mobile viewports.

## Git

Frontend work lives on branch `feature/frontend`. Backend code is not touched.