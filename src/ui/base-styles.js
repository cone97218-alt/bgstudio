// Base appearance layer: shell / header / tabs / grid / card / title + settings & lightbox UI.
// Everything is scoped to #Backgrounds[data-bgs-ui="on"] so the native look returns 100% when Appearance is OFF.
const BASE_STYLE_ID = 'st-bgs-base-style';

const BASE_CSS = `
/* === Font Awesome 6 Free regular safeguard === */
#Backgrounds i.fa-regular,
#st-bgs-settings-overlay i.fa-regular,
#st-bgs-lightbox-overlay i.fa-regular {
  font-family: "Font Awesome 6 Free" !important;
  font-weight: 400 !important;
}

/* ============================================================
   Shell
   ============================================================ */
#Backgrounds[data-bgs-ui="on"] {
  --bgs-radius-card: 8px;
  --bgs-radius-ctrl: 6px;
  --bgs-gap: 6px;
  --bgs-ink: var(--SmartThemeBodyColor);
  --bgs-muted: var(--SmartThemeEmColor, var(--SmartThemeBodyColor));
  --bgs-accent: var(--SmartThemeQuoteColor);
  --bgs-solid-ink: #ffffff;
  --bgs-line: var(--SmartThemeBorderColor);
  --bgs-line-strong: var(--SmartThemeBorderColor);
  --bgs-surface: var(--SmartThemeBlurTintColor);
  --bgs-header: var(--SmartThemeBlurTintColor);
  --bgs-card: transparent;
  --bgs-recessed: rgba(128, 128, 128, 0.14);
  --bgs-pill: rgba(128, 128, 128, 0.14);
  --bgs-pill-hover: rgba(128, 128, 128, 0.26);
  --bgs-title-h: 0px;
  color: var(--bgs-ink);
  background-color: var(--bgs-surface) !important;
}

/* ============================================================
   Header: keep the native single-action-row but never let it overflow
   ============================================================ */
#Backgrounds[data-bgs-ui="on"] #bg-header-fixed {
  background-color: var(--bgs-header);
  border-bottom: 1px solid var(--bgs-line);
  padding: 6px 8px 7px;
}

#Backgrounds[data-bgs-ui="on"] .bg-header-row-1,
#Backgrounds[data-bgs-ui="on"] .bg-header-row-2 {
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  row-gap: 6px;
  width: 100%;
}

#Backgrounds[data-bgs-ui="on"] .bg-header-row-2 {
  flex-wrap: nowrap;
}

#Backgrounds[data-bgs-ui="on"] .bg-header-row-1 h3 {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin: 0;
  white-space: nowrap;
}

#Backgrounds[data-bgs-ui="on"] .bg-header-row-1 .menu_button {
  margin: 0;
  min-height: 28px;
  border-radius: var(--bgs-radius-ctrl);
}

#Backgrounds[data-bgs-ui="on"] #bg-filter,
#Backgrounds[data-bgs-ui="on"] #bg-sort,
#Backgrounds[data-bgs-ui="on"] #background_fitting {
  background-color: var(--bgs-recessed);
  color: var(--bgs-ink);
  border: 1px solid var(--bgs-line);
  border-radius: var(--bgs-radius-ctrl);
  height: 28px;
  min-height: 28px;
  padding: 2px 8px;
  font-size: 12.5px;
  box-sizing: border-box;
  margin: 0;
}

#Backgrounds[data-bgs-ui="on"] #bg-filter {
  flex: 1 1 0;
  width: auto;
  min-width: 80px;
}

#Backgrounds[data-bgs-ui="on"] #bg-sort {
  flex: 0 0 auto;
  width: auto;
  max-width: 6.5em;
}

/* Our two icon buttons live at the end of row 1 and must look native */
#Backgrounds[data-bgs-ui="on"] #bgs-native-batch-btn,
#Backgrounds[data-bgs-ui="on"] #bgs-native-entry-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  min-width: 30px;
  height: 28px;
  padding: 0;
  margin: 0;
  flex-shrink: 0;
  font-size: 12.5px;
  line-height: 1;
}

/* ============================================================
   Tabs
   ============================================================ */
#Backgrounds[data-bgs-ui="on"] #bg_tabs {
  background: transparent;
  padding: 0;
  gap: 0;
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list {
  margin: 0;
  padding: 7px 8px;
  border-bottom: 1px solid var(--bgs-line);
  align-items: center;
  gap: 6px;
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button {
  min-width: 76px;
  border-radius: 999px;
  background: var(--bgs-pill);
  border: 1px solid var(--bgs-line);
  opacity: 1;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button:hover {
  background: var(--bgs-pill-hover);
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button a {
  color: var(--bgs-muted);
  font-size: 12.5px;
  font-weight: 600;
  padding: 4px 12px;
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-accent);
  border-color: transparent;
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
  color: var(--bgs-solid-ink);
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls {
  right: 8px;
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls .menu_button {
  margin: 0;
  height: 26px;
  min-height: 26px;
  border-radius: var(--bgs-radius-ctrl);
  background: var(--bgs-pill);
  border: 1px solid var(--bgs-line);
}

#Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tab_panel {
  padding: 8px;
}

/* ============================================================
   Grid
   ============================================================ */
#Backgrounds[data-bgs-ui="on"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"] #bg_custom_content {
  gap: var(--bgs-gap);
}

#Backgrounds[data-bgs-ui="on"] .bg_folder_grid.bg_list {
  gap: var(--bgs-gap);
  margin-bottom: 10px;
}

#Backgrounds[data-bgs-ui="on"] .bg_folder_breadcrumb {
  padding: 2px 0 6px;
}

/* ============================================================
   Card
   ============================================================ */
#Backgrounds[data-bgs-ui="on"] .bg_example,
#Backgrounds[data-bgs-ui="on"] .bg_folder_tile {
  border-radius: var(--bgs-radius-card);
  outline: 1px solid var(--bgs-line);
  outline-offset: -1px;
  background-color: var(--bgs-card);
  box-shadow: none;
  transition: outline-color 0.14s ease, transform 0.14s ease;
}

#Backgrounds[data-bgs-ui="on"] .bg_example:hover {
  outline-color: var(--bgs-line-strong);
}

#Backgrounds[data-bgs-ui="on"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
  outline-offset: -1px;
}

#Backgrounds[data-bgs-ui="on"] .bg_example.locked-background {
  outline: 2px solid #eab308;
  outline-offset: -1px;
}

/* Native check mark on the selected card -> small badge instead of a bare glyph */
#Backgrounds[data-bgs-ui="on"] .bg_example.selected-background::before {
  content: "\\f00c";
  font-family: "Font Awesome 6 Free";
  font-weight: 900;
  position: absolute;
  left: 5px;
  top: 5px;
  z-index: 5;
  width: 17px;
  height: 17px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  border-radius: 50%;
  color: var(--bgs-solid-ink);
  background: var(--bgs-accent);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  pointer-events: none;
}

/* Folder tile */
#Backgrounds[data-bgs-ui="on"] .bg_folder_tile_overlay {
  border-radius: 0 0 var(--bgs-radius-card) var(--bgs-radius-card);
  font-size: 11.5px;
}

/* ============================================================
   Card ratio presets
   ============================================================ */
#Backgrounds[data-bgs-ui="on"][data-bgs-ratio="16/9"] .bg_example { aspect-ratio: 16 / 9 !important; }
#Backgrounds[data-bgs-ui="on"][data-bgs-ratio="4/3"] .bg_example { aspect-ratio: 4 / 3 !important; }
#Backgrounds[data-bgs-ui="on"][data-bgs-ratio="1/1"] .bg_example { aspect-ratio: 1 / 1 !important; }
#Backgrounds[data-bgs-ui="on"][data-bgs-ratio="3/4"] .bg_example { aspect-ratio: 3 / 4 !important; }

/* ============================================================
   Title (overlay mode: the ST default structure, title lives inside .thumbnail-clipper)
   ============================================================ */
#Backgrounds[data-bgs-ui="on"] .bg_example .BGSampleTitle {
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: 0.01em;
  padding: 14px 8px 5px;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.72) 60%);
  color: #f7f7f7;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-radius: 0 0 var(--bgs-radius-card) var(--bgs-radius-card);
  transition: opacity 0.14s ease;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-titles="always"] .bg_example .BGSampleTitle {
  opacity: 0.96;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-titles="hover"] .bg_example .BGSampleTitle {
  opacity: 0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-titles="hover"] .bg_example:hover .BGSampleTitle,
#Backgrounds[data-bgs-ui="on"][data-bgs-titles="hover"] .bg_example:focus-within .BGSampleTitle {
  opacity: 1;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-titles="clean"] .bg_example .BGSampleTitle {
  opacity: 0 !important;
  pointer-events: none;
}

/* ============================================================
   Caption layout  (data-bgs-layout="caption")
   The engine moves .BGSampleTitle out of .thumbnail-clipper so the title
   becomes a real caption block under the image instead of an overlay.
   ============================================================ */
#Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example {
  --bgs-title-h: 34px;
  aspect-ratio: auto !important;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--bgs-card-solid, var(--bgs-card));
}

#Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example .thumbnail-clipper {
  position: relative;
  inset: auto;
  top: auto;
  left: auto;
  right: auto;
  bottom: auto;
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  aspect-ratio: var(--bgs-thumb-ratio, 4 / 3);
  border-radius: var(--bgs-radius-card) var(--bgs-radius-card) 0 0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example .BGSampleTitle {
  position: static;
  opacity: 1 !important;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  min-height: var(--bgs-title-h);
  padding: 6px 9px 7px;
  background: none;
  color: var(--bgs-ink);
  text-shadow: none;
  text-align: left;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-radius: 0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"][data-bgs-titles="clean"] .bg_example .BGSampleTitle {
  display: none;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
}

/* The floating preview button is merged into the native .jg-menu row instead of
   floating over the artwork, so no extra chrome is needed here. */
#Backgrounds[data-bgs-ui="on"] .bgs-preview-btn {
  width: 24px;
  height: 24px;
  padding: 5px;
  font-size: 1.05em;
  border-radius: 5px;
  color: #fff;
  cursor: pointer;
  opacity: 0.9;
}

#Backgrounds[data-bgs-ui="on"] .bgs-preview-btn:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

/* ============================================================
   Optional hidden scrollbar
   ============================================================ */
#Backgrounds[data-bgs-ui="on"][data-bgs-scrollbar="hidden"] #bg_tabs .bg_tab_panel,
#st-bgs-settings-overlay[data-bgs-scrollbar="hidden"] .bgs-drawer-body {
  scrollbar-width: none !important;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-scrollbar="hidden"] #bg_tabs .bg_tab_panel::-webkit-scrollbar,
#st-bgs-settings-overlay[data-bgs-scrollbar="hidden"] .bgs-drawer-body::-webkit-scrollbar {
  display: none !important;
}

/* ============================================================
   Settings slide-over
   ============================================================ */
#st-bgs-settings-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 99980 !important;
  display: flex;
  justify-content: flex-end;
  background: rgba(0, 0, 0, 0.45);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}

#st-bgs-settings-overlay.is-open {
  opacity: 1;
  pointer-events: auto;
}

.bgs-drawer-panel {
  width: min(400px, 92vw);
  height: 100dvh !important;
  background: rgb(from var(--SmartThemeChatTintColor, #17171c) r g b / 0.99);
  color: var(--SmartThemeBodyColor, #f1f1f1);
  border-left: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.14));
  box-shadow: -12px 0 36px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  transform: translate3d(100%, 0, 0);
  transition: transform 0.2s cubic-bezier(0.2, 0.85, 0.25, 1);
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  box-sizing: border-box;
}

#st-bgs-settings-overlay.is-open .bgs-drawer-panel {
  transform: translate3d(0, 0, 0);
}

.bgs-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.12));
  flex-shrink: 0;
}

.bgs-drawer-head h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Square icon button used by the settings header */
.bgs-icon-btn {
  width: 30px;
  height: 30px;
  padding: 0;
  margin: 0;
  border-radius: 8px;
  border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.16));
  background: rgba(128, 128, 128, 0.14);
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.bgs-icon-btn:hover {
  background: rgba(128, 128, 128, 0.26);
}

.bgs-drawer-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 14px 16px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bgs-section {
  border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.12));
  border-radius: 12px;
  padding: 12px;
  background: rgba(128, 128, 128, 0.07);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bgs-section-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.78;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bgs-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
}

.bgs-row-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.bgs-row-sub {
  font-size: 11px;
  opacity: 0.65;
  line-height: 1.35;
}

.bgs-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 42px;
  height: 24px;
  padding: 0;
  margin: 0;
  border: none;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.36);
  flex-shrink: 0;
  cursor: pointer;
  transition: background-color 0.16s ease;
  -webkit-tap-highlight-color: transparent;
}

.bgs-switch::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  transition: transform 0.16s cubic-bezier(0.2, 0.85, 0.3, 1);
  pointer-events: none;
}

.bgs-switch.is-on {
  background: #3b82f6;
}

.bgs-switch.is-on::after {
  transform: translate3d(18px, 0, 0);
}

/* Confirm dialog */
#st-bgs-confirm-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 99995 !important;
  background: rgba(0, 0, 0, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  box-sizing: border-box;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.14s ease;
}

#st-bgs-confirm-overlay.is-open {
  opacity: 1;
  pointer-events: auto;
}

.bgs-confirm-box {
  width: min(360px, 92vw);
  padding: 18px;
  border-radius: 14px;
  background: rgb(from var(--SmartThemeChatTintColor, #1a1a20) r g b / 0.99);
  color: var(--SmartThemeBodyColor, #f1f1f1);
  border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.16));
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bgs-confirm-title {
  font-size: 15px;
  font-weight: 700;
}

.bgs-confirm-msg {
  font-size: 13px;
  line-height: 1.5;
  opacity: 0.85;
}

.bgs-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}

.bgs-action-btn.is-danger {
  background: #dc2626;
  border-color: transparent;
  color: #ffffff;
}

.bgs-action-btn.is-danger:hover {
  background: #b91c1c;
}

/* Segmented pills */
.bgs-seg {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: rgba(128, 128, 128, 0.14);
  flex-wrap: wrap;
}

.bgs-seg-btn {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 9px;
  border-radius: 6px;
  cursor: pointer;
  opacity: 0.78;
  transition: background-color 0.14s ease, opacity 0.14s ease;
}

.bgs-seg-btn:hover {
  opacity: 1;
}

.bgs-seg-btn.is-active {
  background: var(--SmartThemeQuoteColor, #4f8ef7);
  color: #ffffff;
  opacity: 1;
}

/* Theme picker */
.bgs-theme-group-label {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.65;
  margin-top: 2px;
}

.bgs-theme-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.bgs-theme-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.14));
  background: rgba(128, 128, 128, 0.08);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}

.bgs-theme-card:hover {
  background: rgba(128, 128, 128, 0.15);
}

.bgs-theme-card.is-active {
  border-color: var(--SmartThemeQuoteColor, #4f8ef7);
  box-shadow: inset 0 0 0 1px var(--SmartThemeQuoteColor, #4f8ef7);
}

.bgs-theme-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.bgs-theme-name {
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bgs-swatches {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}

.bgs-swatch-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(128, 128, 128, 0.35);
}

.bgs-theme-desc {
  font-size: 10.5px;
  opacity: 0.68;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bgs-theme-kind {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.2);
  opacity: 0.8;
  align-self: flex-start;
}

.bgs-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.16));
  background: rgba(128, 128, 128, 0.14);
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.14s ease;
}

.bgs-action-btn:hover {
  background: rgba(128, 128, 128, 0.24);
}

.bgs-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.16);
}

.bgs-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #9ca3af;
}

.bgs-status-dot.is-ok {
  background: #22c55e;
}

.bgs-section.is-muted-section {
  opacity: 0.52;
}

/* ============================================================
   HD Lightbox
   ============================================================ */
#st-bgs-lightbox-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 99990 !important;
  background: rgba(8, 8, 12, 0.88);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(16px, env(safe-area-inset-top, 16px)) 16px max(16px, env(safe-area-inset-bottom, 16px));
  box-sizing: border-box;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease;
}

#st-bgs-lightbox-overlay.is-open {
  opacity: 1;
  pointer-events: auto;
}

.bgs-lb-frame {
  max-width: min(92vw, 1100px);
  max-height: 76dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.bgs-lb-img {
  max-width: 100%;
  max-height: 76dvh;
  object-fit: contain;
  border-radius: 10px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
  background: #111;
}

.bgs-lb-bar {
  margin-top: 14px;
  width: min(92vw, 720px);
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(24, 24, 30, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #f4f4f5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.bgs-lb-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1 1 200px;
}

.bgs-lb-name {
  font-size: 13.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bgs-lb-sub {
  font-size: 11.5px;
  color: rgba(244, 244, 245, 0.68);
}

.bgs-lb-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.bgs-lb-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.bgs-lb-btn.is-primary {
  background: var(--SmartThemeQuoteColor, #4f8ef7);
  border-color: transparent;
}

@media (max-width: 720px) {
  #Backgrounds[data-bgs-ui="on"] #bg-header-fixed {
    padding: 5px 6px 6px;
  }
  #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tab_panel {
    padding: 6px;
  }
  .bgs-theme-grid {
    grid-template-columns: 1fr;
  }
}
`;

function injectBaseStyles() {
  const { doc, onCleanup } = BGS.env;
  let el = doc.getElementById(BASE_STYLE_ID);
  if (!el) {
    el = doc.createElement('style');
    el.id = BASE_STYLE_ID;
    doc.head.appendChild(el);
  }
  el.textContent = BASE_CSS;
  onCleanup(() => {
    const node = doc.getElementById(BASE_STYLE_ID);
    if (node) node.remove();
  });
}

BGS.baseStyles = {
  inject: injectBaseStyles,
};
