/* ==========================================================================
   SnapZone — Upload
   File selection, drag-and-drop, FileReader previews, validation.
   ========================================================================== */

const UPLOAD = (() => {
  // ------------------------------------------------------------------ Config
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
  const MAX_FILES = 10;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

  // ------------------------------------------------------------------ State
  const files = []; // { file, preview, id, error, valid }

  // ------------------------------------------------------------------ DOM
  const $ = (id) => document.getElementById(id);
  const els = {
    dropZone: $("drop-zone"),
    fileInput: $("file-input"),
    dropBrowse: $("drop-browse"),
    fileList: $("file-list"),
    clearFiles: $("clear-files"),
    uploadActions: $("upload-actions"),
    uploadCount: $("upload-count"),
    startUpload: $("start-upload"),
    progressWrap: $("progress-wrap"),
    progressBar: $("progress-bar"),
    progressFill: $("progress-bar").querySelector(".progress-fill"),
    progressPercent: $("progress-percent"),
  };

  // ------------------------------------------------------------------ Init
  function init(onFilesChange) {
    bindEvents();
    return publicAPI;
  }

  function bindEvents() {
    // Click to browse
    els.dropBrowse.addEventListener("click", () => els.fileInput.click());
    els.dropZone.addEventListener("click", (e) => {
      if (e.target.closest(".drop-browse")) return;
      els.fileInput.click();
    });

    // File input change
    els.fileInput.addEventListener("change", (e) => {
      handleFiles(Array.from(e.target.files || []));
      els.fileInput.value = "";
    });

    // Drag & drop
    els.dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.dropZone.classList.add("dragover");
    });
    els.dropZone.addEventListener("dragleave", () => {
      els.dropZone.classList.remove("dragover");
    });
    els.dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.dropZone.classList.remove("dragover");
      handleFiles(Array.from(e.dataTransfer.files || []));
    });

    // Clear all
    els.clearFiles.addEventListener("click", clearAll);

    // Start upload
    els.startUpload.addEventListener("click", () => {
      const valid = files.filter((f) => f.valid && !f.error);
      if (valid.length) publicAPI.uploadValid(valid);
    });
  }

  // ------------------------------------------------------------------ File handling
  async function handleFiles(fileList) {
    // Enforce max selection across batch
    const remainingSlots = MAX_FILES - files.length;
    const toAdd = fileList.slice(0, remainingSlots);

    if (toAdd.length < fileList.length) {
      notify(`Only ${remainingSlots} more image(s) can be added (max ${MAX_FILES} per batch).`, "warning");
    }

    for (const file of toAdd) {
      await processFile(file);
    }

    render();
  }

  async function processFile(file) {
    // Validate type
    if (!ALLOWED_TYPES.includes(file.type)) {
      files.push(makeRecord(file, null, false, "Unsupported format (JPEG, PNG, WebP only)."));
      return;
    }

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      files.push(makeRecord(file, null, false, `File too large (${formatSize(file.size)}). Max 10 MB.`));
      return;
    }

    // Generate FileReader preview (mandatory requirement)
    const preview = await readFileAsDataURL(file);
    files.push(makeRecord(file, preview, true, null));
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.onabort = () => reject(new Error("File read aborted."));
      reader.readAsDataURL(file);
    });
  }

  function makeRecord(file, preview, valid, error) {
    return {
      id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      preview,
      valid,
      error,
      name: file.name,
      size: file.size,
      type: file.type,
      uploaded: false,
      uploading: false,
    };
  }

  // ------------------------------------------------------------------ Rendering
  function render() {
    els.fileList.innerHTML = "";

    if (files.length === 0) {
      els.uploadActions.hidden = true;
      els.clearFiles.disabled = true;
      return;
    }

    els.clearFiles.disabled = false;

    for (const record of files) {
      const item = document.createElement("div");
      item.className = `file-item ${record.valid ? "valid" : "invalid"}`;
      item.dataset.id = record.id;

      const previewImg = record.preview
        ? `<img class="file-thumb" src="${escapeAttr(record.preview)}" alt="">`
        : `<div class="file-thumb" style="background:var(--bg-surface);border-color:var(--border-strong);display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.75rem;">&#128065;</div>`;

      item.innerHTML = `
        ${previewImg}
        <div class="file-info">
          <div class="file-name">${escapeHtml(record.name)}</div>
          <div class="file-meta">
            <span>${formatSize(record.size)}</span>
            <span>${formatType(record.type)}</span>
            <span class="file-status ${record.valid ? "valid" : "invalid"}">
              ${record.valid ? "Valid" : "Invalid"}
            </span>
          </div>
        </div>
        ${record.error ? `<div class="file-error">${escapeHtml(record.error)}</div>` : ""}
        <button class="file-remove" aria-label="Remove ${escapeHtml(record.name)}">&#215;</button>
      `;

      item.querySelector(".file-remove").addEventListener("click", () => removeFile(record.id));

      els.fileList.appendChild(item);
    }

    const validCount = files.filter((f) => f.valid && !f.uploaded).length;
    els.uploadCount.textContent = `${files.length} selected${validCount !== files.length ? ` (${validCount} valid)` : ""}`;
    els.uploadActions.hidden = validCount === 0;
  }

  function removeFile(id) {
    const index = files.findIndex((f) => f.id === id);
    if (index === -1) return;
    files.splice(index, 1);
    render();
  }

  function clearAll() {
    files.length = 0;
    render();
  }

  function markUploading(id, uploading) {
    const record = files.find((f) => f.id === id);
    if (record) record.uploading = uploading;
    render();
  }

  function markUploaded(id) {
    const record = files.find((f) => f.id === id);
    if (record) record.uploaded = true;
    render();
  }

  // ------------------------------------------------------------------ Upload flow
  async function uploadValid(validFiles) {
    // Prevent duplicate submissions: disable start button while uploading.
    els.startUpload.disabled = true;

    const progress = els.progressWrap;
    progress.hidden = false;

    let completed = 0;
    const total = validFiles.length;
    const results = { success: [], failed: [] };

    for (const record of validFiles) {
      markUploading(record.id, true);
      try {
        const res = await API.upload(record.file, record.preview);
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res));
        }
        record.uploaded = true;
        results.success.push(record);
      } catch (err) {
        results.failed.push({ ...record, error: err.message });
        // Keep file selected so user can retry; do not block others.
      }
      completed++;
      setProgress(completed / total);
    }

    els.startUpload.disabled = false;
    progress.hidden = true;

    render();

    return results;
  }

  function setProgress(ratio) {
    const pct = Math.round(ratio * 100);
    els.progressFill.style.width = `${pct}%`;
    els.progressPercent.textContent = `${pct}%`;
  }

  function reset() {
    // Keep failed / invalid files so they can be retried; only drop
    // successfully uploaded records. Reset progress UI.
    const remaining = files.filter((f) => !f.uploaded);
    files.length = 0;
    remaining.forEach((f) => files.push(f));
    els.progressWrap.hidden = true;
    els.progressFill.style.width = `0%`;
    els.progressPercent.textContent = `0%`;
    els.startUpload.disabled = false;
    render();
  }

  // ------------------------------------------------------------------ Utilities
  function formatSize(bytes) {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  function formatType(type) {
    const map = { "image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WebP" };
    return map[type] || type;
  }

  async function extractErrorMessage(res) {
    try {
      const data = await res.json();
      return data.error || data.message || `Upload failed (${res.status})`;
    } catch (e) {
      return `Upload failed (${res.status})`;
    }
  }

  function notify(msg, type = "info") {
    // Dispatch custom event for app.js to render notification.
    window.dispatchEvent(new CustomEvent("snz:notify", { detail: { msg, type } }));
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
    files: () => files,
    render,
    removeFile,
    clearAll,
    markUploading,
    markUploaded,
    uploadValid,
    reset,
  };

  window.UPLOAD = publicAPI;
  return publicAPI;
})();
