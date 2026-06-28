import { useEffect, useRef, useState } from "react";
import { destroyOdontogram, initOdontogram, setNumberingSystem, clearSelection, setOcclusalVisible, setWisdomVisible, setShowBase, setHealthyPulpVisible, registerPlugins, setPluginState, getPluginState, getToothStateSummary, setReadOnly, getReadOnly, setNotesEnabled, getNotesEnabled, exportFhir, exportImage, setImportFormat } from "./odontogram";
export { clearSelection, setOcclusalVisible, setWisdomVisible, setShowBase, setHealthyPulpVisible, registerPlugins, setPluginState, getPluginState, getToothStateSummary, setReadOnly, getReadOnly, setNotesEnabled, getNotesEnabled, exportFhir, exportImage, setImportFormat };
export type { FhirExportOptions } from "./fhir/types";
import { startIntroTour } from "./tour";
export { startIntroTour } from "./tour";
import { useI18n } from "./i18n/useI18n";
import type { Language } from "./i18n/translations";
import type { NumberingSystem } from "./utils/numbering";
import { applyThemeConfig, type OdontogramThemeConfig } from "./theme";
export type { OdontogramThemeConfig };
import type { OdontogramPlugin, PluginLayer } from "./plugin";
export type { OdontogramPlugin, PluginLayer };
import icon8Url from "./assets/icon-svgs/icon_8.svg";
import iconGumUrl from "./assets/icon-svgs/icon_gum.svg";
import iconNoSelectionUrl from "./assets/icon-svgs/icon_no_selection.svg";
import iconOcclUrl from "./assets/icon-svgs/icon_occl.svg";
import iconPulpUrl from "./assets/icon-svgs/icon_pulp.svg";

/**
 * Props for the main Odontogram application component.
 *
 * All props are optional — when omitted, the component operates in
 * **standalone** mode with internal state. When provided, the component
 * operates in **controlled** mode and delegates state to the parent.
 */
type AppProps = {
  /** Override the UI language (controlled mode). */
  language?: Language;
  /** Callback when the user changes the language. */
  onLanguageChange?: (lang: Language) => void;
  /** Override the tooth numbering system (controlled mode). */
  numberingSystem?: NumberingSystem;
  /** Callback when the user changes the numbering system. */
  onNumberingChange?: (system: NumberingSystem) => void;
  /** Override dark mode state (controlled mode). */
  darkMode?: boolean;
  /** Callback when the user toggles dark mode. */
  onDarkModeChange?: (dark: boolean) => void;
  /**
   * Custom theme configuration. Overrides the default color palette via
   * CSS custom properties (`--odon-*`). See {@link OdontogramThemeConfig}.
   */
  themeConfig?: OdontogramThemeConfig;
  /**
   * Custom SVG plugins for extending the odontogram with additional visual
   * overlays and per-tooth custom state. See {@link OdontogramPlugin}.
   */
  plugins?: OdontogramPlugin[];
  /**
   * When true, disables all interactions (click, touch, keyboard).
   * Useful for print/report/view modes.
   */
  readOnly?: boolean;
  /**
   * When true, enables per-tooth notes. Double-click a tooth to add/edit a note.
   * Notes are shown in hover tooltips and included in JSON export/import.
   */
  enableNotes?: boolean;
};

const NUMBERING_OPTIONS: { value: NumberingSystem; labelKey: string }[] = [
  { value: "FDI", labelKey: "numbering.fdi" },
  { value: "UNIVERSAL", labelKey: "numbering.universal" },
  { value: "PALMER", labelKey: "numbering.palmer" },
];

const LANGUAGE_OPTIONS: { value: Language; labelKey: string }[] = [
  { value: "hu", labelKey: "language.hu" },
  { value: "en", labelKey: "language.en" },
  { value: "de", labelKey: "language.de" },
  { value: "es", labelKey: "language.es" },
  { value: "it", labelKey: "language.it" },
  { value: "sk", labelKey: "language.sk" },
  { value: "pl", labelKey: "language.pl" },
  { value: "ru", labelKey: "language.ru" },
];

/**
 * Root React component for the Odontogram Editor.
 */
export default function App({
  language,
  onLanguageChange,
  numberingSystem,
  onNumberingChange,
  darkMode,
  onDarkModeChange,
  themeConfig,
  plugins,
  readOnly: readOnlyProp,
  enableNotes,
}: AppProps){
  const { lang, setLang, t } = useI18n({ language, onLanguageChange });
  const [internalNumbering, setInternalNumbering] = useState<NumberingSystem>(numberingSystem ?? "FDI");
  const themeRootRef = useRef<HTMLDivElement | null>(null);
  const currentNumbering = numberingSystem ?? internalNumbering;
  const [languageOpen, setLanguageOpen] = useState(false);
  const [numberingOpen, setNumberingOpen] = useState(false);
  const languageRef = useRef<HTMLDivElement | null>(null);
  const numberingRef = useRef<HTMLDivElement | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const importRef = useRef<HTMLDivElement | null>(null);
  const [chartView, setChartView] = useState<"grid" | "arch">("grid");
  const [inspectorTab, setInspectorTab] = useState<"surfaces" | "conditions" | "restorations" | "periodontal" | "notes">("surfaces");

  const [internalDark, setInternalDark] = useState<boolean>(() => {
    if (darkMode !== undefined) return darkMode;
    if (typeof document !== "undefined") return document.documentElement.classList.contains("dark");
    return false;
  });
  const isDark = darkMode !== undefined ? darkMode : internalDark;

  useEffect(() => {
    if (darkMode === undefined) {
      document.documentElement.classList.toggle("dark", isDark);
    }
  }, [isDark, darkMode]);

  const toggleDark = () => {
    const next = !isDark;
    if (darkMode !== undefined) {
      onDarkModeChange?.(next);
    } else {
      setInternalDark(next);
      onDarkModeChange?.(next);
    }
  };

  const setNumbering = (next: NumberingSystem) => {
    if(numberingSystem){
      onNumberingChange?.(next);
      return;
    }
    setInternalNumbering(next);
    onNumberingChange?.(next);
  };

  useEffect(() => {
    initOdontogram();
    return () => {
      destroyOdontogram();
    };
  }, []);

  useEffect(() => {
    setNumberingSystem(currentNumbering);
  }, [currentNumbering]);

  useEffect(() => {
    applyThemeConfig(themeRootRef.current, themeConfig);
  }, [themeConfig]);

  useEffect(() => {
    registerPlugins(plugins ?? []);
  }, [plugins]);

  useEffect(() => {
    setReadOnly(readOnlyProp ?? false);
  }, [readOnlyProp]);

  useEffect(() => {
    setNotesEnabled(enableNotes ?? false);
  }, [enableNotes]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      const target = event.target as Node;
      if(!languageRef.current?.contains(target)){
        setLanguageOpen(false);
      }
      if(!numberingRef.current?.contains(target)){
        setNumberingOpen(false);
      }
      if(!exportRef.current?.contains(target)){
        setExportOpen(false);
      }
      if(!importRef.current?.contains(target)){
        setImportOpen(false);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  const numberingLabelKey = currentNumbering === "FDI"
    ? "numbering.fdi"
    : currentNumbering === "UNIVERSAL"
      ? "numbering.universal"
      : "numbering.palmer";

  return (
    <div ref={themeRootRef} className="odontogram-root">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.5 2 6 4 6 7c0 2 .5 4 1 6 .5 2 1.5 5 2.5 7 .5 1 1 2 2.5 2s2-1 2.5-2c1-2 2-5 2.5-7 .5-2 1-4 1-6 0-3-2.5-5-6-5z" fill="url(#toothGrad)" stroke="var(--accent)" strokeWidth="1.5"/>
              <defs><linearGradient id="toothGrad" x1="6" y1="2" x2="18" y2="22"><stop stopColor="#e0e7ff"/><stop offset="1" stopColor="#c7d2fe"/></linearGradient></defs>
            </svg>
          </div>
          <div>
            <div className="title">{t("app.title")}</div>
            <div className="subtitle">{t("app.subtitle")}</div>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-ghost btn-sm topbar-btn" onClick={() => startIntroTour()}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/></svg>
            {t("intro.start")}
          </button>
          <div className="topbar-group dropdown" ref={languageRef}>
            <button
              className="btn btn-ghost btn-sm topbar-btn"
              onClick={() => setLanguageOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={languageOpen}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
              {t(LANGUAGE_OPTIONS.find((opt) => opt.value === lang)?.labelKey ?? "language.hu")}
            </button>
            {languageOpen && (
              <div className="dropdown-menu" role="menu" aria-label={t("language.label")}>
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className="dropdown-item"
                    role="menuitemradio"
                    aria-checked={lang === opt.value}
                    onClick={() => {
                      setLang(opt.value);
                      setLanguageOpen(false);
                    }}
                  >
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            className="btn-theme"
            onClick={toggleDark}
            title={isDark ? t("theme.light") : t("theme.dark")}
            aria-label={isDark ? t("theme.light") : t("theme.dark")}
          >
            {isDark ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
              </svg>
            )}
          </button>
          <div className="topbar-group dropdown" ref={numberingRef}>
            <button
              className="btn btn-ghost btn-sm topbar-btn"
              onClick={() => setNumberingOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={numberingOpen}
            >
              {t("numbering.label")}: {t(numberingLabelKey)}
            </button>
            {numberingOpen && (
              <div className="dropdown-menu" role="menu" aria-label={t("numbering.label")}>
                {NUMBERING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={"dropdown-item"}
                    role="menuitemradio"
                    aria-checked={currentNumbering === opt.value}
                    onClick={() => {
                      setNumbering(opt.value);
                      setNumberingOpen(false);
                    }}
                  >
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* Hidden export buttons kept for host capture + wireControls wiring */}
          <button id="btnStatusExport" hidden aria-hidden="true" tabIndex={-1}>{t("topbar.exportStatus")}</button>
          <button id="btnStatusFhirExport" hidden aria-hidden="true" tabIndex={-1}>{t("topbar.exportFhir")}</button>
          <button id="btnStatusPngExport" hidden aria-hidden="true" tabIndex={-1}>{t("topbar.exportPng")}</button>
          <button id="btnStatusJpgExport" hidden aria-hidden="true" tabIndex={-1}>{t("topbar.exportJpg")}</button>
          <div className="topbar-group dropdown" ref={exportRef}>
            <button id="btnExportMenu" className="btn btn-ghost btn-sm topbar-btn" onClick={() => setExportOpen((o) => !o)} aria-haspopup="menu" aria-expanded={exportOpen}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
              {t("topbar.export")}
            </button>
            {exportOpen && (
              <div className="dropdown-menu" role="menu" aria-label={t("topbar.export")}>
                <button className="dropdown-item" role="menuitem" onClick={() => { (document.getElementById("btnStatusExport") as HTMLButtonElement | null)?.click(); setExportOpen(false); }}>{t("export.menu.statusJson")}</button>
                <button className="dropdown-item" role="menuitem" onClick={() => { (document.getElementById("btnStatusFhirExport") as HTMLButtonElement | null)?.click(); setExportOpen(false); }}>{t("export.menu.fhir")}</button>
                <button className="dropdown-item" role="menuitem" onClick={() => { (document.getElementById("btnStatusPngExport") as HTMLButtonElement | null)?.click(); setExportOpen(false); }}>{t("export.menu.png")}</button>
                <button className="dropdown-item" role="menuitem" onClick={() => { (document.getElementById("btnStatusJpgExport") as HTMLButtonElement | null)?.click(); setExportOpen(false); }}>{t("export.menu.jpg")}</button>
              </div>
            )}
          </div>
          <button id="btnStatusImport" hidden aria-hidden="true" tabIndex={-1}>{t("topbar.importStatus")}</button>
          <div className="topbar-group dropdown" ref={importRef}>
            <button id="btnImportMenu" className="btn btn-ghost btn-sm topbar-btn" onClick={() => setImportOpen((o) => !o)} aria-haspopup="menu" aria-expanded={importOpen}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
              {t("topbar.import")}
            </button>
            {importOpen && (
              <div className="dropdown-menu" role="menu" aria-label={t("topbar.import")}>
                <button className="dropdown-item" role="menuitem" onClick={() => { setImportFormat("status"); (document.getElementById("btnStatusImport") as HTMLButtonElement | null)?.click(); setImportOpen(false); }}>{t("import.menu.statusJson")}</button>
                <button className="dropdown-item" role="menuitem" onClick={() => { setImportFormat("fhir"); (document.getElementById("btnStatusImport") as HTMLButtonElement | null)?.click(); setImportOpen(false); }}>{t("import.menu.fhir")}</button>
              </div>
            )}
          </div>
          <input id="statusImportInput" type="file" accept="application/json" hidden />
        </div>
      </header>

      <main className="layout">
        <section className="chart">
          <div className="chart-header">
            <div className="chart-header-left">
              <div className="chart-title">{t("chart.title")}</div>
              <div className="chart-hint">{t("chart.hint")}</div>
            </div>
            <div className="chart-header-center">
              <div className="view-toggle">
                <button className={`view-toggle-btn ${chartView === "grid" ? "active" : ""}`} onClick={() => setChartView("grid")}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                  Grid
                </button>
                <button className={`view-toggle-btn ${chartView === "arch" ? "active" : ""}`} onClick={() => setChartView("arch")}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22c-4 0-7-2-8-5-1-3-.5-7 1-10s4-5 7-5 5.5 2 7 5 2 7 1 10c-1 3-4 5-8 5z"/></svg>
                  Arch
                </button>
              </div>
            </div>
            <div className="chart-actions">
              <button id="btnOcclView" className="btn btn-toggle btn-icon" aria-pressed="true" title={t("chart.actions.occlusal")} aria-label={t("chart.actions.occlusal")} data-icon-src={iconOcclUrl} data-xline="1"></button>
              <button id="btnWisdomVisible" className="btn btn-toggle btn-icon" aria-pressed="true" title={t("chart.actions.wisdom")} aria-label={t("chart.actions.wisdom")} data-icon-src={icon8Url} data-xline="1"></button>
              <button id="btnBoneVisible" className="btn btn-toggle btn-icon" aria-pressed="true" title={t("chart.actions.bone")} aria-label={t("chart.actions.bone")} data-icon-src={iconGumUrl} data-xline="1"></button>
              <button id="btnPulpVisible" className="btn btn-toggle btn-icon" aria-pressed="true" title={t("chart.actions.pulp")} aria-label={t("chart.actions.pulp")} data-icon-src={iconPulpUrl} data-xline="1"></button>
              <button id="btnSelectNoneChart" className="btn btn-ghost btn-icon" title={t("chart.actions.clearSelection")} aria-label={t("chart.actions.clearSelection")}>
                <img className="icon-img" src={iconNoSelectionUrl} alt="" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="chart-body">
            <div id="toothGrid" className={`tooth-grid ${chartView === "arch" ? "arch-view" : ""}`} aria-label={t("chart.aria.toothGrid")}></div>
          </div>
          {/* Legend bar */}
          <div className="chart-legend">
            <div className="legend-items">
              <span className="legend-item"><span className="legend-dot legend-healthy"></span>Healthy</span>
              <span className="legend-item"><span className="legend-dot legend-caries"></span>Caries</span>
              <span className="legend-item"><span className="legend-dot legend-restoration"></span>Restoration</span>
              <span className="legend-item"><span className="legend-dot legend-filling"></span>Filling</span>
              <span className="legend-item"><span className="legend-dot legend-crown"></span>Crown</span>
              <span className="legend-item"><span className="legend-dot legend-implant"></span>Implant</span>
              <span className="legend-item"><span className="legend-dot legend-missing"></span>Missing</span>
              <span className="legend-item"><span className="legend-dot legend-selected"></span>Selected</span>
            </div>
            {/* Quick tools */}
            <div className="quick-tools">
              <button className="quick-tool-btn" title="Caries" onClick={() => { const el = document.getElementById("cariesSection"); el?.scrollIntoView({behavior:"smooth"}); }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4m-7.07-3.93 2.83-2.83m8.48-8.48 2.83-2.83M2 12h4m12 0h4m-3.93 7.07-2.83-2.83M6.76 6.76 3.93 3.93"/></svg>
                <span>Caries</span>
              </button>
              <button className="quick-tool-btn" title="Filling" onClick={() => { const el = document.getElementById("fillingSection"); el?.scrollIntoView({behavior:"smooth"}); }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 3v18M3 12h18"/><rect x="7" y="7" width="10" height="10" rx="2"/></svg>
                <span>Filling</span>
              </button>
              <button className="quick-tool-btn" title="Crown" onClick={() => { const el = document.getElementById("crownRow"); el?.scrollIntoView({behavior:"smooth"}); }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 20h20M5 20V8l3.5 4L12 4l3.5 8L19 8v12"/></svg>
                <span>Crown</span>
              </button>
              <button className="quick-tool-btn" title="Implant" onClick={() => { const sel = document.getElementById("toothSelect") as HTMLSelectElement; if(sel){sel.value="implant";sel.dispatchEvent(new Event("change",{bubbles:true}))} }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2v6m0 0-3 2m3-2 3 2M9 10v10a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V10"/></svg>
                <span>Implant</span>
              </button>
              <button className="quick-tool-btn" title="Missing" onClick={() => { const sel = document.getElementById("toothSelect") as HTMLSelectElement; if(sel){sel.value="none";sel.dispatchEvent(new Event("change",{bubbles:true}))} }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                <span>Missing</span>
              </button>
              <button className="quick-tool-btn" title="Note" onClick={() => { const grid = document.getElementById("toothGrid"); const active = grid?.querySelector(".tooth-tile.active"); if(active){const ev=new MouseEvent("dblclick",{bubbles:true}); active.dispatchEvent(ev)} }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8m8 4H8m2-8H8"/></svg>
                <span>Note</span>
              </button>
            </div>
          </div>
        </section>
        <aside className="panel">
          <div className="panel-header">
            <div className="panel-header-top">
              <div className="panel-title-row">
                <span className="panel-title">Tooth Inspector</span>
                <div className="panel-title-actions">
                  <button id="btnSelectNone" className="btn btn-ghost btn-sm btn-danger" title={t("panel.clearSelection")} aria-label={t("panel.clearSelection")}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    Clear
                  </button>
                  <button id="btnToggleControlsCard" className="icon-btn" title={t("actions.collapse", { label: t("panel.controls") })} aria-label={t("actions.collapse", { label: t("panel.controls") })}>
                    <span className="toggle-icon" aria-hidden="true">−</span>
                  </button>
                </div>
              </div>
              <div className="panel-tooth-info">
                <span id="activeToothLabel" className="pill pill-lg">{t("selection.none")}</span>
              </div>
            </div>
            {/* Inspector tabs */}
            <div className="inspector-tabs">
              <button className={`inspector-tab ${inspectorTab === "surfaces" ? "active" : ""}`} onClick={() => setInspectorTab("surfaces")}>Surfaces</button>
              <button className={`inspector-tab ${inspectorTab === "conditions" ? "active" : ""}`} onClick={() => setInspectorTab("conditions")}>Conditions</button>
              <button className={`inspector-tab ${inspectorTab === "restorations" ? "active" : ""}`} onClick={() => setInspectorTab("restorations")}>Restorations</button>
              <button className={`inspector-tab ${inspectorTab === "periodontal" ? "active" : ""}`} onClick={() => setInspectorTab("periodontal")}>Periodontal</button>
              <button className={`inspector-tab ${inspectorTab === "notes" ? "active" : ""}`} onClick={() => setInspectorTab("notes")}>Notes</button>
            </div>
          </div>

          <div className="panel-body">
            {/* Selection actions - always visible */}
            <div id="controlsActions" className="select-actions">
              <div className="select-actions-row">
                <button id="btnSelectAll" className="btn btn-ghost btn-xs" title={t("panel.selectActions.all")}>{t("panel.selectActions.all")}</button>
                <button id="btnSelectAllPresent" className="btn btn-ghost btn-xs fade-toggle" title={t("panel.selectActions.present")}>{t("panel.selectActions.present")}</button>
                <button id="btnSelectPermanent" className="btn btn-ghost btn-xs fade-toggle" title={t("panel.selectActions.permanent")}>{t("panel.selectActions.permanent")}</button>
                <button id="btnSelectMilk" className="btn btn-ghost btn-xs fade-toggle" title={t("panel.selectActions.milk")}>{t("panel.selectActions.milk")}</button>
                <button id="btnSelectImplants" className="btn btn-ghost btn-xs fade-toggle" title={t("panel.selectActions.implants")}>{t("panel.selectActions.implants")}</button>
                <button id="btnSelectAllMissing" className="btn btn-ghost btn-xs fade-toggle" title={t("panel.selectActions.missing")}>{t("panel.selectActions.missing")}</button>
              </div>
              <div className="select-actions-row">
                <button id="btnSelectUpper" className="btn btn-ghost btn-xs" title={t("panel.selectActions.upper")}>{t("panel.selectActions.upper")}</button>
                <button id="btnSelectUpperFront" className="btn btn-ghost btn-xs" title={t("panel.selectActions.upperFront")}>{t("panel.selectActions.upperFront")}</button>
                <button id="btnSelectUpperMolar" className="btn btn-ghost btn-xs" title={t("panel.selectActions.upperMolar")}>{t("panel.selectActions.upperMolar")}</button>
                <button id="btnSelectLower" className="btn btn-ghost btn-xs" title={t("panel.selectActions.lower")}>{t("panel.selectActions.lower")}</button>
                <button id="btnSelectLowerFront" className="btn btn-ghost btn-xs" title={t("panel.selectActions.lowerFront")}>{t("panel.selectActions.lowerFront")}</button>
                <button id="btnSelectLowerMolar" className="btn btn-ghost btn-xs" title={t("panel.selectActions.lowerMolar")}>{t("panel.selectActions.lowerMolar")}</button>
              </div>
            </div>

            <div id="warnings" className="warnings"></div>

            {/* Surfaces tab content (caries + filling surfaces) */}
            <div className={`tab-content ${inspectorTab === "surfaces" ? "active" : ""}`}>
              {/* 3D-style tooth surface diagram */}
              <div className="tooth-surface-diagram">
                <svg width="100%" height="80" viewBox="0 0 200 80" className="surface-svg">
                  <defs>
                    <linearGradient id="toothBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#f8fafc"/>
                      <stop offset="50%" stopColor="#e2e8f0"/>
                      <stop offset="100%" stopColor="#cbd5e1"/>
                    </linearGradient>
                    <filter id="innerShadow">
                      <feOffset dx="0" dy="1"/>
                      <feGaussianBlur stdDeviation="1"/>
                      <feComposite operator="out" in="SourceGraphic" result="shadow"/>
                      <feFlood floodColor="rgba(15,23,42,0.1)"/>
                      <feComposite operator="in" in2="shadow"/>
                      <feComposite operator="over" in2="SourceGraphic"/>
                    </filter>
                  </defs>
                  <rect x="25" y="10" width="150" height="60" rx="8" fill="url(#toothBodyGrad)" stroke="#cbd5e1" strokeWidth="1" filter="url(#innerShadow)"/>
                  <line x1="100" y1="10" x2="100" y2="70" stroke="#94a3b8" strokeWidth=".5" strokeDasharray="2"/>
                  <line x1="25" y1="40" x2="175" y2="40" stroke="#94a3b8" strokeWidth=".5" strokeDasharray="2"/>
                  <text x="100" y="7" textAnchor="middle" fontSize="7" fill="#64748b" fontWeight="600">B</text>
                  <text x="20" y="43" textAnchor="middle" fontSize="7" fill="#64748b" fontWeight="600">M</text>
                  <text x="100" y="79" textAnchor="middle" fontSize="7" fill="#64748b" fontWeight="600">L</text>
                  <text x="180" y="43" textAnchor="middle" fontSize="7" fill="#64748b" fontWeight="600">D</text>
                  <text x="100" y="43" textAnchor="middle" fontSize="7" fill="#94a3b8" fontWeight="500">O</text>
                </svg>
              </div>
              <section id="cariesSection" className="card">
                <div className="card-title card-title-row">
                  <span>{t("caries.title")}</span>
                  <button id="btnToggleCariesCard" className="icon-btn" title={t("actions.collapse", { label: t("caries.title") })} aria-label={t("actions.collapse", { label: t("caries.title") })}>
                    <span className="toggle-icon" aria-hidden="true">−</span>
                  </button>
                </div>
                <div className="hint">{t("caries.hint")}</div>
                <div id="cariesChecks"></div>
                <div id="cariesSubcrownRow" className="check-grid subcrown-row"></div>
              </section>

              <section id="fillingSection" className="card">
                <div className="card-title card-title-row">
                  <span>{t("filling.title")}</span>
                  <button id="btnToggleFillingCard" className="icon-btn" title={t("actions.collapse", { label: t("filling.title") })} aria-label={t("actions.collapse", { label: t("filling.title") })}>
                    <span className="toggle-icon" aria-hidden="true">−</span>
                  </button>
                </div>
                <div className="row">
                  <span>{t("filling.typeLabel")}</span>
                  <select id="fillingSelect"></select>
                </div>
                <div id="fillingSurfaceChecks" className="check-grid hidden"></div>
                <label id="fissureSealingRow" className="row fissure-row">
                  <input type="checkbox" id="fissureSealing" />
                  <span>{t("filling.fissureSealing")}</span>
                </label>
              </section>
            </div>

            {/* Conditions tab content (tooth details + statuses) */}
            <div className={`tab-content ${inspectorTab === "conditions" ? "active" : ""}`}>
              <section className="card" id="statusCard">
                <div className="card-title card-title-row">
                  <span>{t("status.title")}</span>
                  <button id="btnToggleStatusCard" className="icon-btn" title={t("actions.collapse", { label: t("status.title") })} aria-label={t("actions.collapse", { label: t("status.title") })}>
                    <span className="toggle-icon" aria-hidden="true">−</span>
                  </button>
                </div>
                <div className="row status-actions" id="statusCardBody">
                  <button id="btnResetAll" className="btn btn-ghost btn-sm">{t("status.resetAll")}</button>
                  <button id="btnPrimaryDentition" className="btn btn-ghost btn-sm">{t("status.primaryDentition")}</button>
                  <button id="btnMixedDentition" className="btn btn-ghost btn-sm">{t("status.mixedDentition")}</button>
                  <button id="btnEdentulous" className="btn btn-toggle btn-sm" aria-pressed="false">{t("status.edentulous")}</button>
                </div>
                <div className="row status-extra-row">
                  <span>{t("status.extraLabel")}</span>
                  <select id="statusExtraSelect"></select>
                  <button id="statusExtraApply" className="btn btn-ghost btn-sm">{t("status.extraApply")}</button>
                </div>
              </section>

              <section className="card">
                <div className="card-title card-title-row">
                  <span>{t("tooth.title")}</span>
                  <button id="btnResetTooth" className="btn btn-ghost btn-sm" title={t("tooth.resetTitle")} aria-label={t("tooth.resetTitle")}>{t("tooth.reset")}</button>
                </div>
                <div className="row">
                  <span>{t("tooth.baseLabel")}</span>
                  <select id="toothSelect"></select>
                </div>
                <div id="bridgeUnitRow" className="row">
                  <span>{t("tooth.bridgeLabel")}</span>
                  <select id="bridgeUnitSelect"></select>
                </div>
                <label id="extractionRow" className="row">
                  <input type="checkbox" id="extractionWound" />
                  <span>{t("tooth.extractionWound")}</span>
                </label>
                <label id="missingClosedRow" className="row">
                  <input type="checkbox" id="missingClosed" />
                  <span>{t("tooth.missingClosed")}</span>
                </label>
                <div id="crownRow" className="row">
                  <span>{t("tooth.crownLabel")}</span>
                  <select id="crownSelect"></select>
                </div>
                <div id="brokenCrownRow" className="row inline-checks contact-row">
                  <label>
                    <input type="checkbox" id="brokenMesial" />
                    <span>{t("tooth.broken.mesial")}</span>
                  </label>
                  <label>
                    <input type="checkbox" id="brokenIncisal" />
                    <span>{t("tooth.broken.incisal")}</span>
                  </label>
                  <label>
                    <input type="checkbox" id="brokenDistal" />
                    <span>{t("tooth.broken.distal")}</span>
                  </label>
                </div>
                <div id="contactPointRow" className="row inline-checks contact-row">
                  <label>
                    <input type="checkbox" id="contactMesial" />
                    <span>{t("tooth.contact.mesialMissing")}</span>
                  </label>
                  <label>
                    <input type="checkbox" id="contactDistal" />
                    <span>{t("tooth.contact.distalMissing")}</span>
                  </label>
                </div>
                <div id="bruxismRow" className="row inline-checks bruxism-row">
                  <label>
                    <input type="checkbox" id="bruxismWear" />
                    <span>{t("tooth.bruxism.edgeWear")}</span>
                  </label>
                  <label>
                    <input type="checkbox" id="bruxismNeckWear" />
                    <span>{t("tooth.bruxism.neckWear")}</span>
                  </label>
                </div>
                <div id="crownActionsRow" className="row inline-checks bridge-actions-row">
                  <label id="bridgePillarRow" className="inline-check">
                    <input type="checkbox" id="bridgePillar" />
                    <span>{t("tooth.bridgePillar")}</span>
                  </label>
                  <label id="extractionPlanRow" className="inline-check">
                    <input type="checkbox" id="extractionPlan" />
                    <span>{t("tooth.extractionPlan")}</span>
                  </label>
                </div>
                <label id="crownReplaceRow" className="row">
                  <input type="checkbox" id="crownReplace" />
                  <span>{t("tooth.crownReplace")}</span>
                </label>
                <label id="crownNeededRow" className="row">
                  <input type="checkbox" id="crownNeeded" />
                  <span>{t("tooth.crownNeeded")}</span>
                </label>
              </section>
            </div>

            {/* Restorations tab content (endo) */}
            <div className={`tab-content ${inspectorTab === "restorations" ? "active" : ""}`}>
              <section id="endoSection" className="card">
                <div className="card-title card-title-row">
                  <span>{t("endo.title")}</span>
                  <button id="btnToggleEndoCard" className="icon-btn" title={t("actions.collapse", { label: t("endo.title") })} aria-label={t("actions.collapse", { label: t("endo.title") })}>
                    <span className="toggle-icon" aria-hidden="true">−</span>
                  </button>
                </div>
                <div className="hint">{t("endo.hint")}</div>
                <div className="row">
                  <select id="endoSelect"></select>
                </div>
                <div className="row inline-checks">
                  <label>
                    <input type="checkbox" id="pulpInflam" />
                    <span>{t("endo.pulpitis")}</span>
                  </label>
                  <label>
                    <input type="checkbox" id="endoResection" />
                    <span>{t("endo.resection")}</span>
                  </label>
                  <label>
                    <input type="checkbox" id="parapulpalPin" />
                    <span>{t("endo.parapulpalPin")}</span>
                  </label>
                </div>
              </section>
            </div>

            {/* Periodontal tab content (inflammation) */}
            <div className={`tab-content ${inspectorTab === "periodontal" ? "active" : ""}`}>
              <section id="inflammationSection" className="card">
                <div className="card-title card-title-row">
                  <span>{t("inflammation.title")}</span>
                  <button id="btnToggleInflammationCard" className="icon-btn" title={t("actions.collapse", { label: t("inflammation.title") })} aria-label={t("actions.collapse", { label: t("inflammation.title") })}>
                    <span className="toggle-icon" aria-hidden="true">−</span>
                  </button>
                </div>
                <div id="mobilityRow" className="row">
                  <span>{t("inflammation.mobilityLabel")}</span>
                  <select id="mobilitySelect"></select>
                </div>
                <div id="modsChecks" className="check-grid"></div>
                <div id="periapicalTypeRow" className="row hidden">
                  <span>{t("periapical.typeLabel")}</span>
                  <select id="periapicalTypeSelect"></select>
                </div>
              </section>
            </div>

            {/* Notes tab content placeholder */}
            <div className={`tab-content ${inspectorTab === "notes" ? "active" : ""}`}>
              <div className="card">
                <div className="card-title">Notes</div>
                <div className="hint">Double-click a tooth in the chart to add or edit a note. Notes are saved with the chart data.</div>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
