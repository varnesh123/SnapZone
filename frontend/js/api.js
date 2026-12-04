/* ==========================================================================
   SnapZone — API Layer
   Mock API with IndexedDB persistence. Switchable to real backend mode.
   ========================================================================== */

const API = (() => {
  // ------------------------------------------------------------------ Config
  const CONFIG = {
    // Set to false to use the real FastAPI backend.
    mock: false,

    // Base URL for real backend mode.
    baseURL: "http://localhost:8000",

    // Simulated network latency (ms) for mock mode so the UI feels realistic.
    latency: 600,

    // IndexedDB store name for mock persistence.
    dbName: "SnapZoneMock",
    dbVersion: 1,
    storeName: "images",
  };

  // ------------------------------------------------------------------ IndexedDB (mock persistence)
  let db = null;

  function openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB not supported"));
        return;
      }
      const req = window.indexedDB.open(CONFIG.dbName, CONFIG.dbVersion);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains(CONFIG.storeName)) {
          const store = database.createObjectStore(CONFIG.storeName, {
            keyPath: "id",
            autoIncrement: true,
          });
          store.createIndex("uploadedAt", "uploadedAt", { unique: false });
        }
      };
      req.onsuccess = (e) => {
        db = e.target.result;
        resolve(db);
      };
      req.onerror = () => reject(req.error);
    });
  }

  function dbTransaction(mode, fn) {
    return new Promise((resolve, reject) => {
      if (!db) reject(new Error("Database not open"));
      else {
        const tx = db.transaction(CONFIG.storeName, mode);
        const store = tx.objectStore(CONFIG.storeName);
        const result = fn(store);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
      }
    });
  }

  // ------------------------------------------------------------------ Helpers
  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function jsonResponse(data, status = 200) {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(data),
    };
  }

  function errorResponse(message, status = 500) {
    return {
      ok: false,
      status,
      json: () => Promise.resolve({ error: message }),
    };
  }

  function generateId() {
    return `img_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function nowISO() {
    return new Date().toISOString();
  }

  // ------------------------------------------------------------------ Field mapping (real backend -> frontend)
  // The backend returns snake_case fields (original_name, mime_type,
  // file_size, created_at). The frontend UI expects camelCase fields
  // (filename, type, size, uploadedAt). Map backend responses so the
  // rest of the application works unchanged regardless of API mode.
  function mapBackendImage(image) {
    if (!image) return image;
    return {
      id: image.id,
      filename: image.original_name || image.filename || "Untitled",
      type: image.mime_type || image.type || "",
      size: image.file_size !== undefined ? image.file_size : image.size,
      width: image.width,
      height: image.height,
      preview: image.preview || "",
      uploadedAt: image.created_at || image.uploadedAt || "",
      stored_name: image.stored_name || "",
    };
  }

  function mapBackendImageList(response) {
    if (!response) return response;
    const images = Array.isArray(response) ? response : (response.images || []);
    return {
      images: images.map(mapBackendImage),
      total: response.total !== undefined ? response.total : images.length,
    };
  }

  // Measure image dimensions from a File using FileReader.
  function imageDimensions(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve(null);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  // ------------------------------------------------------------------ Mock implementation
  async function mockHealth() {
    await delay(CONFIG.latency);
    return jsonResponse({ status: "ok", mode: "mock", service: "snapzone" });
  }

  async function mockUpload(file, preview) {
    await delay(CONFIG.latency * 0.8);
    // Validate file size and type before accepting.
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("File exceeds 10 MB limit.");
    }
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      throw new Error("Unsupported format (JPEG, PNG, WebP only).");
    }
    const id = generateId();
    const dims = await imageDimensions(file);
    const record = {
      id,
      filename: file.name,
      type: file.type,
      size: file.size,
      width: dims ? dims.width : null,
      height: dims ? dims.height : null,
      preview: preview || null, // FileReader data URL
      uploadedAt: nowISO(),
    };
    await dbTransaction("readwrite", (store) => store.add(record));
    return jsonResponse(record, 201);
  }

  async function mockList() {
    await delay(CONFIG.latency);
    const all = await dbTransaction("readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    });
    all.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    return jsonResponse(all);
  }

  async function mockGet(id) {
    await delay(CONFIG.latency * 0.5);
    const record = await dbTransaction("readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    });
    if (!record) return errorResponse("Image not found", 404);
    return jsonResponse(record);
  }

  async function mockGetFile(id) {
    await delay(CONFIG.latency * 0.4);
    const record = await dbTransaction("readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    });
    if (!record) return errorResponse("Image not found", 404);
    // Return the stored preview/data URL as the file.
    return jsonResponse({ id, filename: record.filename, data: record.preview }, 200);
  }

  async function mockDelete(id) {
    await delay(CONFIG.latency * 0.6);
    const existing = await dbTransaction("readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    });
    if (!existing) return errorResponse("Image not found", 404);
    await dbTransaction("readwrite", (store) => store.delete(id));
    return jsonResponse({ id, deleted: true });
  }

  // ------------------------------------------------------------------ Real backend implementation
  async function realRequest(path, options = {}, mapResponse) {
    const url = `${CONFIG.baseURL}${path}`;
    const headers = { ...options.headers };
    if (options.body && !(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(url, { ...options, headers });
    let data = null;
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      data = await res.json();
    } else {
      data = await res.text();
    }
    if (mapResponse) {
      data = mapResponse(data);
    }
    return { ok: res.ok, status: res.status, json: () => Promise.resolve(data), data };
  }

  async function realHealth() {
    return realRequest("/api/health");
  }

  async function realUpload(file, preview) {
    const formData = new FormData();
    formData.append("file", file);
    return realRequest("/api/images", { method: "POST", body: formData }, mapBackendImage);
  }

  async function realList() {
    return realRequest("/api/images", {}, mapBackendImageList);
  }

  async function realGet(id) {
    return realRequest(`/api/images/${encodeURIComponent(id)}`, {}, mapBackendImage);
  }

  async function realGetFile(id) {
    return realRequest(`/api/images/${encodeURIComponent(id)}/file`);
  }

  async function realDelete(id) {
    return realRequest(`/api/images/${encodeURIComponent(id)}`, { method: "DELETE" });
  }

  // ------------------------------------------------------------------ Public API (unchanged regardless of mode)
  const publicAPI = {
    CONFIG,

    async init() {
      if (CONFIG.mock) {
        await openDB();
        // Seed with bundled sample data if gallery is empty.
        await seedIfEmpty();
      }
      return publicAPI.health();
    },

    async health() {
      if (CONFIG.mock) return mockHealth();
      return realHealth();
    },

    async upload(file, preview) {
      if (CONFIG.mock) return mockUpload(file, preview);
      return realUpload(file, preview);
    },

    async list() {
      if (CONFIG.mock) return mockList();
      return realList();
    },

    async get(id) {
      if (CONFIG.mock) return mockGet(id);
      return realGet(id);
    },

    async getFile(id) {
      if (CONFIG.mock) return mockGetFile(id);
      return realGetFile(id);
    },

    async delete(id) {
      if (CONFIG.mock) return mockDelete(id);
      return realDelete(id);
    },
  };

  // ------------------------------------------------------------------ Mock seeding
  async function seedIfEmpty() {
    const all = await dbTransaction("readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    });
    if (all.length > 0) return;

    const samples = [
      { name: "sample-1.svg", type: "image/svg+xml", w: 1200, h: 1600 },
      { name: "sample-2.svg", type: "image/svg+xml", w: 1600, h: 1200 },
      { name: "sample-3.svg", type: "image/svg+xml", w: 1200, h: 1200 },
      { name: "sample-4.svg", type: "image/svg+xml", w: 1200, h: 1600 },
    ];
    const base = "assets/images/";
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const preview = await loadDataURL(base + s.name);
      const id = `sample_${i + 1}`;
      const record = {
        id,
        filename: s.name,
        type: s.type,
        size: 45000 + i * 7000,
        width: s.w,
        height: s.h,
        preview,
        uploadedAt: new Date(Date.now() - (3 - i) * 86400000 * 3).toISOString(),
      };
      await dbTransaction("readwrite", (store) => store.put(record));
    }
  }

  function loadDataURL(path) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 1200;
        canvas.height = img.naturalHeight || 1600;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => {
        // Fallback: a solid-colour data URL so seeding never fails.
        resolve("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=");
      };
      img.src = path;
    });
  }

  window.API = publicAPI;
  return publicAPI;
})();
