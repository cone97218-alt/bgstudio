// Tier B: 纸感手账 — warm paper + polaroid mounting. Structure: square print inside a
// thick white frame with a bottom margin, washi tape on top, serif ink caption.
BGS.themeEngine.register({
  id: 'paper-journal',
  name: '纸感手账',
  tier: 'makeover',
  layout: 'caption',
  kind: '拍立得',
  description: '方形相纸 + 白色卡纸包边 + 胶带贴角，米色手账纸张质感',
  swatch: ['#f3ede0', '#8b5e3c'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] {
  --bgs-radius-card: 2px;
  --bgs-radius-ctrl: 5px;
  --bgs-gap: 16px;
  --bgs-thumb-ratio: 1 / 1;
  --bgs-title-h: 30px;
  font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="light"] {
  --bgs-surface: #f2ebdc;
  --bgs-header: #f7f1e4;
  --bgs-ink: #2f261b;
  --bgs-muted: #7c6d5b;
  --bgs-accent: #8b5e3c;
  --bgs-solid-ink: #fdf8ee;
  --bgs-card: #fdf8ee;
  --bgs-card-solid: #fdf8ee;
  --bgs-recessed: rgba(47, 38, 27, 0.06);
  --bgs-pill: rgba(47, 38, 27, 0.07);
  --bgs-pill-hover: rgba(47, 38, 27, 0.14);
  --bgs-line: rgba(47, 38, 27, 0.16);
  --bgs-line-strong: rgba(47, 38, 27, 0.34);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="dark"] {
  --bgs-surface: #1b1713;
  --bgs-header: #211c17;
  --bgs-ink: #ece2d2;
  --bgs-muted: #a5967f;
  --bgs-accent: #c8935f;
  --bgs-solid-ink: #1b1713;
  --bgs-card: #2a241d;
  --bgs-card-solid: #2a241d;
  --bgs-recessed: rgba(236, 226, 210, 0.06);
  --bgs-pill: rgba(236, 226, 210, 0.08);
  --bgs-pill-hover: rgba(236, 226, 210, 0.16);
  --bgs-line: rgba(236, 226, 210, 0.16);
  --bgs-line-strong: rgba(236, 226, 210, 0.34);
}

/* Paper fibre texture on the shelf */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] {
  background-image: repeating-linear-gradient(
      0deg,
      rgba(120, 100, 70, 0.035) 0px,
      rgba(120, 100, 70, 0.035) 1px,
      transparent 1px,
      transparent 3px
    ),
    radial-gradient(120% 80% at 50% 0%, rgba(255, 255, 255, 0.28), transparent 70%);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_custom_content {
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr)) !important;
  gap: 18px 14px;
  padding: 10px 4px 4px;
}

/* Polaroid: thick white mount all around, plus a deep chin under the caption */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example {
  outline: none;
  border: 7px solid var(--bgs-card);
  border-bottom-width: 0;
  padding: 0 0 20px;
  border-radius: 2px;
  box-shadow: 0 4px 12px rgba(47, 38, 27, 0.22), 0 1px 2px rgba(47, 38, 27, 0.14);
  background: var(--bgs-card);
  transform: rotate(-0.5deg);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example:nth-child(even) {
  transform: rotate(0.6deg);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example:hover {
  transform: rotate(0deg) translateY(-2px);
  box-shadow: 0 10px 22px rgba(47, 38, 27, 0.28);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example .thumbnail-clipper {
  border-radius: 1px;
  aspect-ratio: 1 / 1;
}

/* Washi tape tucked over the top edge of the print */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example::after {
  content: "";
  position: absolute;
  top: -9px;
  left: 50%;
  width: 42px;
  height: 14px;
  transform: translateX(-50%) rotate(-2.5deg);
  background: linear-gradient(180deg, rgba(214, 196, 160, 0.92), rgba(198, 178, 140, 0.85));
  border-left: 1px dashed rgba(255, 255, 255, 0.5);
  border-right: 1px dashed rgba(255, 255, 255, 0.5);
  box-shadow: 0 1px 3px rgba(47, 38, 27, 0.25);
  z-index: 4;
  pointer-events: none;
}

/* Handwritten-ish caption printed on the polaroid chin */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example .BGSampleTitle {
  display: block;
  min-height: 0;
  padding: 8px 2px 0;
  background: none;
  color: var(--bgs-ink);
  font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
  font-size: 10.5px;
  font-weight: 500;
  font-style: italic;
  text-align: center;
  line-height: 1.35;
  letter-spacing: 0.02em;
  border-radius: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
  outline-offset: 3px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
  left: 3px;
  top: 3px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bgs-bound-badge {
  background: var(--bgs-accent);
  color: var(--bgs-solid-ink);
  border-radius: 2px;
  font-family: inherit;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_folder_tile {
  outline: 1px solid var(--bgs-line);
  border-radius: 2px;
  box-shadow: 0 3px 9px rgba(47, 38, 27, 0.18);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 3px;
  border: 1px solid var(--bgs-line);
  background: var(--bgs-card);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-accent);
  border-color: transparent;
}
`,
});
