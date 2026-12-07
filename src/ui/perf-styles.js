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

/* Filter hidden */
#Backgrounds .bg_example.bgs-filter-hidden {
  display: none !important;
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

/* Compact native entry button when Appearance is OFF */
#bgs-native-entry-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

#Backgrounds[data-bgs-ui="on"] #bgs-native-entry-btn {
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
