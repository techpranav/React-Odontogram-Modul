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

// Embedded mode: hide chrome and emit events to parent
if (isEmbedded) {
  document.documentElement.classList.add("odontogram-embedded");
}

// Host communication via postMessage (when embedded in iframe)
window.addEventListener("message", (event) => {
  if (event.data?.type === "odontogram:config") {
    const { darkMode, readOnly, hideChrome } = event.data;
    if (typeof darkMode === "boolean") {
      document.documentElement.classList.toggle("dark", darkMode);
    }
    if (hideChrome) {
      document.documentElement.classList.add("odontogram-embedded");
    }
  }

  if (event.data?.type === "odontogram:command") {
    const { command, view, visible, format } = event.data;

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
  }
});

// Emit tooth selection events to parent when embedded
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

  // Also listen to clicks on tooth elements in the grid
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

// Initialize bridge after DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupToothSelectionBridge);
} else {
  setupToothSelectionBridge();
}
