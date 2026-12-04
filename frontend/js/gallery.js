/* ==========================================================================
   SnapZone — Gallery
   Rendering, searching, sorting, and card interactions.
   ========================================================================== */

const GALLERY = (() => {
  // ------------------------------------------------------------------ State
  let images = [];
  let searchQuery = "";
  let sort = "newest"; // 'newest' | 'oldest'

  // ------------------------------------------------------------------ DOM
  const $ = (id) => document.getElementById(id);
  const els = {
    grid: $("gallery-grid"),
    count: $("gallery-count"),
    search: $("gallery-search"),
    sort: $("gallery-sort"),
    stateLoading: $("state-loading"),
    stateEmpty: $("state-empty"),
    stateError: $("state-error"),
    errorMessage: $("state-error-message"),
    retryBtn: $("state-error-retry"),
    emptyUploadBtn: $("empty-upload-btn"),
  };

  let onImageClick = null;
  let onImageDelete = null;
  let onRefresh = null;

  // ------------------------------------------------------------------ Init
  function init({ onClick, onDelete, onRefresh: refresh }) {
    onImageClick = onClick;
    onImageDelete = onDelete;
    onRefresh = refresh;

    els.search.addEventListener("input", (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      render();
    });

    els.sort.addEventListener("change", (e) => {
      sort = e.target.value;
      render();
    });

    els.retryBtn.addEventListener("click", () => {
      if (onRefresh) onRefresh();
    });

    els.emptyUploadBtn.addEventListener("click", () => {
      document.getElementById("upload").scrollIntoView({ behavior: "smooth" });
    });

    return publicAPI;
  }

  // ------------------------------------------------------------------ Data
  function setImages(list) {
    images = list.slice();
    render();
  }

  function addImage(image) {
    images.unshift(image);
    render();
  }

  function removeImage(id) {
    images = images.filter((img) => img.id !== id);
    render();
  }

  // ------------------------------------------------------------------ Filtering / Sorting
  function getFiltered() {
    let result = images.filter((img) => {
      if (!searchQuery) return true;
      const name = (img.filename || "").toLowerCase();
      return name.includes(searchQuery);
    });

    result = result.slice().sort((a, b) => {
      const aa = new Date(a.uploadedAt || 0);
      const bb = new Date(b.uploadedAt || 0);
      return sort === "newest" ? bb - aa : aa - bb;
    });

    return result;
  }

  // ------------------------------------------------------------------ Rendering
  function showState(state) {
    els.stateLoading.hidden = state !== "loading";
    els.stateEmpty.hidden = state !== "empty";
    els.stateError.hidden = state !== "error";
    els.grid.hidden = state !== "grid";
  }

  function render() {
    const filtered = getFiltered();
    els.count.textContent = `${images.length} image${images.length !== 1 ? "s" : ""}`;

    if (images.length === 0) {
      showState("empty");
      return;
    }

    if (filtered.length === 0) {
      els.stateEmpty.querySelector("h3").textContent = "No matching images";
      els.stateEmpty.querySelector("p").textContent = `No images match "${escapeHtml(searchQuery)}".`;
      els.emptyUploadBtn.hidden = true;
      showState("empty");
      return;
    }

    els.emptyUploadBtn.hidden = false;
    els.grid.innerHTML = "";

    for (const img of filtered) {
      const card = buildCard(img);
      els.grid.appendChild(card);
    }

    showState("grid");
  }

  function buildCard(img) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = img.id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View ${escapeHtml(img.filename || "image")}`);

    const previewSrc = img.preview || img.thumb || "";
    const sizeKB = img.size ? formatSize(img.size) : "–";
    const dims = img.width && img.height ? `${img.width} × ${img.height}` : "–";
    const date = img.uploadedAt ? formatDate(img.uploadedAt) : "–";

    // Aspect ratio for editorial variety
    const ratio = img.width && img.height ? img.height / img.width : 1.33;
    const paddingTop = Math.max(60, Math.min(200, ratio * 100));

    card.innerHTML = `
      <div class="card-media" style="padding-top: ${paddingTop}%;">
        <img src="${escapeAttr(previewSrc)}" alt="${escapeHtml(img.filename || "image")}" loading="lazy">
        <span class="card-badge">${formatType(img.type)}</span>
      </div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(img.filename || "Untitled")}</div>
        <div class="card-meta">
          <span>${dims}</span>
          <span>${sizeKB}</span>
          <span>${date}</span>
        </div>
      </div>
      <div class="card-actions">
        <button class="btn btn-ghost btn-small view-btn" aria-label="View ${escapeHtml(img.filename || "image")}">View</button>
        <button class="btn btn-ghost btn-small delete-btn" aria-label="Delete ${escapeHtml(img.filename || "image")}">Delete</button>
      </div>
    `;

    const media = card.querySelector(".card-media");
    media.addEventListener("click", (e) => {
      e.stopPropagation();
      openViewer(img);
    });

    card.addEventListener("click", (e) => {
      if (e.target.closest(".delete-btn")) return;
      if (e.target.closest(".view-btn")) return;
      openViewer(img);
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openViewer(img);
      }
    });

    const viewBtn = card.querySelector(".view-btn");
    viewBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openViewer(img);
    });

    const deleteBtn = card.querySelector(".delete-btn");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (onImageDelete) onImageDelete(img);
    });

    return card;
  }

  // ------------------------------------------------------------------ Viewer
  function openViewer(img) {
    if (onImageClick) onImageClick(img);
  }

  function setError(message) {
    els.errorMessage.textContent = message || "A network error occurred.";
    showState("error");
  }

  function setLoading(loading) {
    if (loading) showState("loading");
  }

  // ------------------------------------------------------------------ Utilities
  function formatSize(bytes) {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  function formatType(type) {
    const map = { "image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WebP", "image/svg+xml": "SVG" };
    return map[type] || (type || "–");
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function escapeHtml(text) {
    if (!text) return "";
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(text) {
    return escapeHtml(text).replace(/'/g, "&#039;");
  }

  const publicAPI = {
    init,
    setImages,
    addImage,
    removeImage,
    render,
    setError,
    setLoading,
  };

  window.GALLERY = publicAPI;
  return publicAPI;
})();
