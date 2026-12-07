// Pure Performance CSS (works independently even when Appearance uiEnabled === false)
const PERF_STYLE_ID = 'st-bgs-perf-style';

const PERF_CSS = `
/* === ST BGStudio: Pure Performance & Crisp Preview Layer === */
#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_tabs .bg_tab_panel {
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  will-change: scroll-position;
}

#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_menu_content,
#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_custom_content,
#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_folder_grid {
  contain: layout style;
}

#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_example,
#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_folder_tile {
  contain: layout style paint;
  content-visibility: auto;
  contain-intrinsic-size: auto 150px;
  box-shadow: none;
  transform: translateZ(0);
}

#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_example .jg-menu,
#Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_folder_tile .bg_folder_tile_menu {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  background-color: rgba(16, 16, 20, 0.82);
  transition: opacity 0.12s ease-out, transform 0.12s ease-out;
}

#Backgrounds[data-bgs-perf="on"] .thumbnail-clipper,
#Backgrounds[data-bgs-perf="on"] .bg_folder_tile_cover {
  image-rendering: auto;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* Crisp readable title in native mode when enabled */
#Backgrounds[data-bgs-perf="on"][data-bgs-crisp-title="on"]:not([data-bgs-ui="on"]) .bg_example .BGSampleTitle {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  padding: 14px 8px 5px;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.78) 100%);
  color: #f5f5f5;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.75);
  opacity: 0.92;
  letter-spacing: 0.01em;
}

/* Filter & Fast-Search hidden */
#Backgrounds .bg_example.bgs-filter-hidden,
#Backgrounds .bg_example.bgs-search-hidden,
#Backgrounds .bg_folder_tile.bgs-search-hidden {
  display: none !important;
}

/* Batch Delete Mode (works both with Appearance ON and OFF) */
#bgs-batch-bar {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  background: rgb(from var(--SmartThemeChatTintColor, #1a1a20) r g b / 0.96);
  border-bottom: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.14));
  flex-shrink: 0;
  flex-wrap: wrap;
}

#bgs-batch-bar.is-visible {
  display: flex;
}

.bgs-batch-count {
  font-size: 12.5px;
  font-weight: 700;
}

.bgs-batch-btns {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.bgs-batch-btn {
  padding: 4px 10px;
  border-radius: 7px;
  border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.18));
  background: rgba(128, 128, 128, 0.16);
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.bgs-batch-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.bgs-batch-btn.is-danger {
  background: #dc2626;
  border-color: transparent;
  color: #ffffff;
}

#Backgrounds.bgs-batch-mode .bg_example .jg-menu {
  display: none !important;
}

#Backgrounds.bgs-batch-mode .bg_example {
  cursor: pointer;
}

#Backgrounds.bgs-batch-mode .bg_example.bgs-batch-selected {
  outline: 2.5px solid #ef4444 !important;
  outline-offset: -1px;
}

#Backgrounds.bgs-batch-mode .bg_example.bgs-batch-selected::after {
  content: "\\f00c";
  font-family: "Font Awesome 6 Free";
  font-weight: 900;
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 6;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #ef4444;
  color: #ffffff;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
}

/* Bound theme badge (美化管理 window.themeManager integration) */
#Backgrounds .bgs-bound-badge {
  position: absolute;
  top: 5px;
  left: 5px;
  z-index: 4;
  max-width: calc(100% - 42px);
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.35;
  color: #ffffff;
  background: rgba(18, 18, 24, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.22);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
}

#Backgrounds .bg_example.selected-background .bgs-bound-badge {
  left: 26px;
  max-width: calc(100% - 64px);
}

/* Quick HD Lightbox preview button on cards */
#Backgrounds .bgs-preview-btn {
  position: absolute;
  left: 5px;
  bottom: 24px;
  z-index: 5;
  width: 24px;
  height: 24px;
  padding: 0;
  margin: 0;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 6px;
  background: rgba(16, 16, 20, 0.76);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  cursor: pointer;
  opacity: 0;
  transform: scale(0.92);
  transition: opacity 0.14s ease, transform 0.14s ease, background-color 0.14s ease;
}

#Backgrounds .bg_example:hover .bgs-preview-btn,
#Backgrounds .bg_example:focus-within .bgs-preview-btn {
  opacity: 1;
  transform: scale(1);
}

#Backgrounds .bgs-preview-btn:hover {
  background: rgba(255, 255, 255, 0.22);
}

@media (max-width: 720px), (hover: none) {
  #Backgrounds .bgs-preview-btn {
    opacity: 0.78;
    transform: scale(1);
    width: 26px;
    height: 26px;
  }
}

/* Compact icon-only native entry buttons when Appearance is OFF */
#bgs-native-entry-btn,
#bgs-native-batch-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

#Backgrounds[data-bgs-ui="on"] #bgs-native-entry-btn,
#Backgrounds[data-bgs-ui="on"] #bgs-native-batch-btn {
  display: none !important;
}
`;

function injectPerfStyles() {
  const { doc, onCleanup } = BGS.env;
  let el = doc.getElementById(PERF_STYLE_ID);
  if (!el) {
    el = doc.createElement('style');
    el.id = PERF_STYLE_ID;
    doc.head.appendChild(el);
  }
  el.textContent = PERF_CSS;
  onCleanup(() => {
    const node = doc.getElementById(PERF_STYLE_ID);
    if (node) node.remove();
  });
}

BGS.perfStyles = {
  inject: injectPerfStyles,
};
