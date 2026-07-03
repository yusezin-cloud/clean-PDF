(() => {
  "use strict";

  const { PDFDocument, PDFName } = window.PDFLib;

  const INFO_KEYS = [
    "Title", "Author", "Subject", "Keywords",
    "Producer", "Creator", "CreationDate", "ModDate",
  ];

  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  const fileList = document.getElementById("file-list");

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  ["dragenter", "dragover"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
    })
  );
  dropzone.addEventListener("drop", (e) => {
    handleFiles(e.dataTransfer.files);
  });

  fileInput.addEventListener("change", () => {
    handleFiles(fileInput.files);
    fileInput.value = "";
  });

  function handleFiles(fileListInput) {
    const files = Array.from(fileListInput).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (files.length === 0) return;
    fileList.hidden = false;
    files.forEach(processFile);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function createFileItem(file) {
    const li = document.createElement("li");
    li.className = "file-item";
    li.innerHTML = `
      <svg class="file-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.6"/>
        <path d="M14 3v4h4" stroke="currentColor" stroke-width="1.6"/>
      </svg>
      <div class="file-info">
        <div class="file-name"></div>
        <div class="file-status">Cleaning…</div>
      </div>
      <div class="file-actions"></div>
    `;
    li.querySelector(".file-name").textContent = `${file.name} · ${formatBytes(file.size)}`;
    fileList.prepend(li);
    return li;
  }

  async function processFile(file) {
    const li = createFileItem(file);
    const statusEl = li.querySelector(".file-status");
    const actionsEl = li.querySelector(".file-actions");

    try {
      const bytes = await file.arrayBuffer();
      const { cleanedBytes, removedCount } = await cleanPdfBytes(bytes);

      const blob = new Blob([cleanedBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      statusEl.textContent =
        removedCount > 0
          ? `Cleaned — removed ${removedCount} metadata field${removedCount === 1 ? "" : "s"}`
          : "Cleaned — no metadata found";
      statusEl.classList.add("done");

      const link = document.createElement("a");
      link.className = "btn primary";
      link.href = url;
      link.download = cleanedFileName(file.name);
      link.textContent = "Download";
      actionsEl.appendChild(link);
    } catch (err) {
      console.error(err);
      statusEl.textContent = `Failed: ${err.message || "could not process this file"}`;
      statusEl.classList.add("error");
    }
  }

  function cleanedFileName(originalName) {
    const base = originalName.replace(/\.pdf$/i, "");
    return `${base}-cleaned.pdf`;
  }

  async function cleanPdfBytes(bytes) {
    const pdfDoc = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });

    let removedCount = 0;

    const infoRef = pdfDoc.context.trailerInfo.Info;
    const infoDict = infoRef ? pdfDoc.context.lookup(infoRef) : undefined;
    if (infoDict && typeof infoDict.delete === "function") {
      for (const key of INFO_KEYS) {
        const name = PDFName.of(key);
        if (infoDict.get(name) !== undefined) {
          infoDict.delete(name);
          removedCount += 1;
        }
      }
    }

    if (pdfDoc.catalog.get(PDFName.of("Metadata")) !== undefined) {
      pdfDoc.catalog.delete(PDFName.of("Metadata"));
      removedCount += 1;
    }
    if (pdfDoc.catalog.get(PDFName.of("OpenAction")) !== undefined) {
      pdfDoc.catalog.delete(PDFName.of("OpenAction"));
      removedCount += 1;
    }
    if (pdfDoc.catalog.get(PDFName.of("AA")) !== undefined) {
      pdfDoc.catalog.delete(PDFName.of("AA"));
      removedCount += 1;
    }

    const namesRef = pdfDoc.catalog.get(PDFName.of("Names"));
    const namesDict = namesRef ? pdfDoc.context.lookup(namesRef) : undefined;
    if (namesDict && typeof namesDict.delete === "function") {
      if (namesDict.get(PDFName.of("JavaScript")) !== undefined) {
        namesDict.delete(PDFName.of("JavaScript"));
        removedCount += 1;
      }
    }

    const cleanedBytes = await pdfDoc.save();
    return { cleanedBytes, removedCount };
  }
})();
