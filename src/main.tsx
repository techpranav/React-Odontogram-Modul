import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const urlParams = new URLSearchParams(window.location.search);
const isEmbedded = urlParams.get("embedded") === "1";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App enableNotes language="en" />
    </React.StrictMode>
  );
}

if (isEmbedded) {
  document.documentElement.classList.add("odontogram-embedded");
}

// ═══════════════════════════════════════════════════════════════════════════
// Host Communication Bridge (postMessage API for CloudDesk integration)
// ═══════════════════════════════════════════════════════════════════════════

window.addEventListener("message", (event) => {
  if (event.data?.type === "odontogram:config") {
    const { darkMode, readOnly, hideChrome, language } = event.data;
    if (typeof darkMode === "boolean") {
      document.documentElement.classList.toggle("dark", darkMode);
    }
    if (hideChrome) {
      document.documentElement.classList.add("odontogram-embedded");
    } else {
      document.documentElement.classList.remove("odontogram-embedded");
    }
    if (typeof readOnly === "boolean") {
      // Library exposes setReadOnly from App
      const fn = (window as any).__odontogram_setReadOnly;
      if (fn) fn(readOnly);
    }
  }

  if (event.data?.type === "odontogram:command") {
    const { command, view, visible, format, data } = event.data;

    if (command === "toggleView") {
      const btnMap: Record<string, string> = {
        occlusal: "btnOcclView",
        wisdom: "btnWisdomVisible",
        bone: "btnBoneVisible",
        pulp: "btnPulpVisible",
      };
      const btnId = btnMap[view];
      if (btnId) {
        const btn = document.getElementById(btnId) as HTMLButtonElement | null;
        if (btn) {
          const currentlyActive = btn.getAttribute("aria-pressed") === "true";
          if ((visible && !currentlyActive) || (!visible && currentlyActive)) {
            btn.click();
          }
        }
      }
    }

    if (command === "export") {
      const exportBtnMap: Record<string, string> = {
        png: "btnStatusPngExport",
        jpg: "btnStatusJpgExport",
        fhir: "btnStatusFhirExport",
        json: "btnStatusExport",
      };
      const btnId = exportBtnMap[format];
      if (btnId) {
        const btn = document.getElementById(btnId) as HTMLButtonElement | null;
        if (btn) btn.click();
      }
    }

    if (command === "clearSelection") {
      const btn = document.getElementById("btnSelectNoneChart") as HTMLButtonElement | null;
      if (btn) btn.click();
    }

    // Export chart state as JSON (for CloudDesk persistence)
    if (command === "getState") {
      const exportBtn = document.getElementById("btnStatusExport") as HTMLButtonElement | null;
      if (exportBtn) {
        // Intercept the download and send data to parent instead
        const originalCreateElement = document.createElement.bind(document);
        let intercepted = false;
        const origCreateObjectURL = URL.createObjectURL;
        URL.createObjectURL = function(blob: Blob) {
          if (!intercepted && blob.type === "application/json") {
            intercepted = true;
            blob.text().then((text) => {
              try {
                const chartData = JSON.parse(text);
                window.parent.postMessage(
                  { type: "odontogram:stateExport", data: chartData },
                  "*"
                );
              } catch (e) { /* parsing failed */ }
            });
          }
          URL.createObjectURL = origCreateObjectURL;
          return origCreateObjectURL(blob);
        };
        exportBtn.click();
        setTimeout(() => { URL.createObjectURL = origCreateObjectURL; }, 500);
      }
    }

    // Import chart state from CloudDesk (load persisted data)
    if (command === "setState" && data) {
      const importBtn = document.getElementById("btnStatusImport") as HTMLButtonElement | null;
      if (importBtn) {
        // Programmatically trigger import with the provided data
        const jsonStr = JSON.stringify(data);
        const blob = new Blob([jsonStr], { type: "application/json" });
        const file = new File([blob], "clouddesk-chart.json", { type: "application/json" });
        
        // Find the hidden file input and simulate upload
        const fileInput = document.querySelector('input[type="file"][accept=".json"]') as HTMLInputElement | null;
        if (fileInput) {
          const dt = new DataTransfer();
          dt.items.add(file);
          fileInput.files = dt.files;
          fileInput.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    }
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// Tooth Selection Event Bridge
// ═══════════════════════════════════════════════════════════════════════════

function setupToothSelectionBridge() {
  const observer = new MutationObserver(() => {
    const activeLabel = document.getElementById("activeToothLabel");
    if (activeLabel) {
      const text = activeLabel.textContent?.trim() || "";
      const match = text.match(/\d+/);
      const toothNumber = match ? parseInt(match[0], 10) : null;
      
      if (window.parent !== window) {
        window.parent.postMessage(
          { type: "odontogram:toothSelect", toothNumber },
          "*"
        );
      }
    }
  });

  const waitForLabel = setInterval(() => {
    const label = document.getElementById("activeToothLabel");
    if (label) {
      clearInterval(waitForLabel);
      observer.observe(label, { childList: true, characterData: true, subtree: true });
    }
  }, 100);

  const waitForGrid = setInterval(() => {
    const grid = document.getElementById("toothGrid");
    if (grid) {
      clearInterval(waitForGrid);
      grid.addEventListener("click", () => {
        setTimeout(() => {
          const activeLabel = document.getElementById("activeToothLabel");
          if (activeLabel && window.parent !== window) {
            const text = activeLabel.textContent?.trim() || "";
            const match = text.match(/\d+/);
            const toothNumber = match ? parseInt(match[0], 10) : null;
            window.parent.postMessage(
              { type: "odontogram:toothSelect", toothNumber },
              "*"
            );
          }
        }, 50);
      });
    }
  }, 100);
}

// ═══════════════════════════════════════════════════════════════════════════
// Ready Signal & Initialization
// ═══════════════════════════════════════════════════════════════════════════

function initBridge() {
  setupToothSelectionBridge();
  
  // Signal to parent that odontogram is ready
  if (window.parent !== window) {
    window.parent.postMessage({ type: "odontogram:ready" }, "*");
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initBridge);
} else {
  initBridge();
}
