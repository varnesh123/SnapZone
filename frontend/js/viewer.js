/* ==========================================================================
   SnapZone — Image Viewer
   Distraction-free full-image viewer with prev/next and delete.
   ========================================================================== */

const VIEWER = (() => {
  // ------------------------------------------------------------------ State
  let images = [];        // full gallery list for navigation
  let currentIndex = -1;
  let onDelete = null;

  // ------------------------------------------------------------------ DOM
  const $ = (id) => document.getElementById(id);
  const els = {
    overlay: $("viewer-overlay"),
    close: $("viewer-close"),
    prev: $("viewer-prev"),
    next: $("viewer-next"),
    image: $("viewer-image"),
    title: $("viewer-title"),
    filename: $("viewer-filename"),
    dimensions: $("viewer-dimensions"),
    size: $("viewer-size"),
    date: $("viewer-date"),
    deleteBtn: $("viewer-delete"),
    deleteModal: $("delete-modal"),
    deleteCancel: $("delete-cancel"),
    deleteConfirm: $("delete-confirm"),
  };

  let pendingDeleteId = null;

  // ------------------------------------------------------------------ Init
  function init({ onDelete: deleteHandler }) {
    onDelete = deleteHandler;

    els.close.addEventListener("click", closeViewer);
    els.prev.addEventListener("click", () => navigate(-1));
    els.next.addEventListener("click", () => navigate(1));
    els.deleteBtn.addEventListener("click", () => openDeleteConfirm());

    els.deleteCancel.addEventListener("click", closeDeleteConfirm);
    els.deleteConfirm.addEventListener("click", confirmDelete);

    // Click overlay to close (but not the inner container)
    els.overlay.addEventListener("click", (e) => {
      if (e.target === els.overlay) closeViewer();
    });

    // Keyboard navigation
    document.addEventListener("keydown", (e) => {
      if (els.overlay.hidden) return;
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") navigate(-1);
      if (e.key === "ArrowRight") navigate(1);
    });

    return publicAPI;
  }

  // ------------------------------------------------------------------ Open / Close
  function open(img, galleryImages) {
    images = galleryImages || [];
    currentIndex = images.findIndex((i) => i.id === img.id);
    if (currentIndex === -1) {
      images.push(img);
      currentIndex = images.length - 1;
    }
    renderCurrent();
    els.overlay.hidden = false;
    // Restore focus to close for keyboard users
    requestAnimationFrame(() => els.close.focus());
  }

  function closeViewer() {
    els.overlay.hidden = true;
    currentIndex = -1;
    images = [];
  }

  function navigate(delta) {
    if (images.length === 0) return;
    let next = currentIndex + delta;
    if (next < 0) next = images.length - 1;
    if (next >= images.length) next = 0;
    currentIndex = next;
    renderCurrent();
  }

  function renderCurrent() {
    const img = images[currentIndex];
    if (!img) return;

    const previewSrc = img.preview || img.fileUrl || img.src || "";
    els.image.src = previewSrc;
    els.image.alt = escapeHtml(img.filename || "image");

    els.title.textContent = escapeHtml(img.filename || "Untitled");
    els.filename.textContent = escapeHtml(img.filename || "–");

    if (img.width && img.height) {
      els.dimensions.textContent = `${img.width} × ${img.height}`;
    } else {
      els.dimensions.textContent = "–";
    }

    els.size.textContent = img.size ? formatSize(img.size) : "–";
    els.date.textContent = img.uploadedAt ? formatDate(img.uploadedAt) : "–";

    // Disable nav at boundaries (wrap is enabled, but keep hints)
    els.prev.disabled = images.length <= 1;
    els.next.disabled = images.length <= 1;
  }

  // ------------------------------------------------------------------ Delete confirmation
  function openDeleteConfirm() {
    const img = images[currentIndex];
    if (!img) return;
    pendingDeleteId = img.id;
    document.getElementById("delete-desc").textContent = `Delete "${escapeHtml(img.filename || "image")}"? This cannot be undone.`;
    els.deleteModal.hidden = false;
  }

  function closeDeleteConfirm() {
    els.deleteModal.hidden = true;
    pendingDeleteId = null;
  }

  async function confirmDelete() {
    if (!pendingDeleteId || !onDelete) return;
    closeDeleteConfirm();
    closeViewer();
    await onDelete(pendingDeleteId);
    pendingDeleteId = null;
  }

  // ------------------------------------------------------------------ Utilities
  function formatSize(bytes) {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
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

  const publicAPI = {
    init,
    open,
    close: closeViewer,
  };

  window.VIEWER = publicAPI;
  return publicAPI;
})();
