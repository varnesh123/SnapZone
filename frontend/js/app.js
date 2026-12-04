/* ==========================================================================
   SnapZone — App
   Application initialization and UI coordination.
   ========================================================================== */

const APP = (() => {
  // ------------------------------------------------------------------ DOM
  const $ = (id) => document.getElementById(id);
  const els = {
    statCount: $("stat-count"),
    navUploadBtn: $("nav-upload-btn"),
    heroUploadBtn: $("hero-upload-btn"),
    uploadSection: $("upload"),
    gallerySection: $("gallery"),
    deleteModal: $("delete-modal"),
    deleteCancel: $("delete-cancel"),
    deleteConfirm: $("delete-confirm"),
    notifications: $("notifications"),
  };

  let pendingDeleteId = null;
  let galleryImages = []; // mirror for viewer navigation

  // ------------------------------------------------------------------ Init
  async function init() {
    bindGlobalEvents();

    try {
      await API.init();
    } catch (err) {
      showNotification("Unable to initialize gallery. Check your connection.", "error");
    }

    await refreshGallery();
  }

  function bindGlobalEvents() {
    // Notification bus
    window.addEventListener("snz:notify", (e) => {
      showNotification(e.detail.msg, e.detail.type || "info");
    });

    // Nav upload button
    els.navUploadBtn.addEventListener("click", () => {
      els.uploadSection.scrollIntoView({ behavior: "smooth" });
    });

    // Hero upload button
    els.heroUploadBtn.addEventListener("click", () => {
      els.uploadSection.scrollIntoView({ behavior: "smooth" });
    });

    // Upload completion -> refresh gallery
    window.addEventListener("snz:uploaded", async () => {
      await refreshGallery();
      UPLOAD.reset();
    });

    // Delete confirmation
    els.deleteCancel.addEventListener("click", closeDeleteConfirm);
    els.deleteConfirm.addEventListener("click", confirmDelete);
    els.deleteModal.addEventListener("click", (e) => {
      if (e.target === els.deleteModal) closeDeleteConfirm();
    });
  }

  // ------------------------------------------------------------------ Gallery
  async function refreshGallery() {
    GALLERY.setLoading(true);
    try {
      const res = await API.list();
      if (!res.ok) throw new Error("Failed to load gallery.");
      const data = await res.json();
      galleryImages = Array.isArray(data) ? data : (data.images || []);
      GALLERY.setImages(galleryImages);
      updateStatCount(galleryImages.length);
    } catch (err) {
      GALLERY.setError(err.message || "Unable to load gallery.");
      showNotification("Failed to load gallery. Please try again.", "error");
    }
  }

  function updateStatCount(n) {
    if (els.statCount) els.statCount.textContent = n;
  }

  // ------------------------------------------------------------------ Upload coordination
  window.handleUploadComplete = async (results) => {
    const success = results.success;
    const failed = results.failed;

    if (success.length) {
      showNotification(`${success.length} image(s) uploaded successfully.`, "success");
    }

    if (failed.length) {
      showNotification(`${failed.length} image(s) failed to upload. Valid files remain selected.`, "error");
    }

    // Single gallery refresh + reset handled by the snz:uploaded listener below.
    window.dispatchEvent(new CustomEvent("snz:uploaded"));
  };

  // Wire upload module start-upload to actually call API
  const originalUploadValid = UPLOAD.uploadValid;
  UPLOAD.uploadValid = async (validFiles) => {
    const results = await originalUploadValid.call(UPLOAD, validFiles);
    await window.handleUploadComplete(results);
    return results;
  };

  // ------------------------------------------------------------------ Delete coordination
  async function requestDelete(id, filename) {
    pendingDeleteId = id;
    document.getElementById("delete-desc").textContent = `Delete "${escapeHtml(filename)}"? This cannot be undone.`;
    els.deleteModal.hidden = false;
  }

  async function confirmDelete() {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    closeDeleteConfirm();
    try {
      const res = await API.delete(id);
      if (!res.ok) throw new Error("Deletion failed.");
      await res.json();
      GALLERY.removeImage(id);
      galleryImages = galleryImages.filter((i) => i.id !== id);
      updateStatCount(Math.max(0, (parseInt(els.statCount.textContent || "0", 10) - 1)));
      showNotification("Image deleted.", "success");
    } catch (err) {
      showNotification("Failed to delete image. Please try again.", "error");
    } finally {
      pendingDeleteId = null;
    }
  }

  function closeDeleteConfirm() {
    els.deleteModal.hidden = true;
    pendingDeleteId = null;
  }

  // ------------------------------------------------------------------ Viewer coordination
  window.openViewerFor = (img) => {
    VIEWER.open(img, galleryImages);
  };

  window.deleteViewerImage = async (id) => {
    const img = galleryImages.find((i) => i.id === id);
    if (!img) return;
    VIEWER.close();
    requestDelete(id, img.filename);
  };

  // Expose gallery delete handler to GALLERY module
  window.handleGalleryDelete = (img) => {
    requestDelete(img.id, img.filename);
  };

  // ------------------------------------------------------------------ Notifications
  function showNotification(message, type = "info") {
    const el = document.createElement("div");
    el.className = `notification ${type}`;
    el.innerHTML = `
      <div class="notification-msg">${escapeHtml(message)}</div>
      <button class="notification-dismiss" aria-label="Dismiss">&#215;</button>
    `;
    els.notifications.appendChild(el);

    const dismiss = el.querySelector(".notification-dismiss");
    dismiss.addEventListener("click", () => removeNotification(el));

    // Auto-remove after 5 seconds
    const timer = setTimeout(() => removeNotification(el), 5000);

    function removeNotification(node) {
      clearTimeout(timer);
      node.style.opacity = "0";
      node.style.transform = "translateX(120px)";
      node.addEventListener("transitionend", () => {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, { once: true });
    }
  }

  // ------------------------------------------------------------------ Utilities
  function escapeHtml(text) {
    if (!text) return "";
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ------------------------------------------------------------------ Module wiring
  function wireModules() {
    // Gallery: click opens viewer; delete opens confirmation; refresh reloads.
    GALLERY.init({
      onClick: (img) => {
        VIEWER.open(img, galleryImages);
      },
      onDelete: (img) => {
        requestDelete(img.id, img.filename);
      },
      onRefresh: refreshGallery,
    });

    // Upload: FileReader previews + validation handled inside UPLOAD module.
    UPLOAD.init();

    // Viewer: delete from viewer opens confirmation.
    VIEWER.init({
      onDelete: (id) => {
        const img = galleryImages.find((i) => i.id === id);
        if (img) requestDelete(id, img.filename);
      },
    });
  }

  // ------------------------------------------------------------------ Boot
  async function boot() {
    wireModules();
    await init();
  }

  boot();

  const publicAPI = {
    init,
    requestDelete,
    refreshGallery,
  };

  return publicAPI;
})();
