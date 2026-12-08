// Tier B: 哔咔图库 — manga shelf. Structure: dark charcoal boards, magenta accent,
// thick bottom title band with a corner ribbon so covers read like comic volumes.
BGS.themeEngine.register({
  id: 'pika-gallery',
  name: '哔咔图库',
  tier: 'makeover',
  layout: 'overlay',
  kind: '封面墙',
  description: '炭黑书架 + 品红高亮，标题压成漫画封面书脊，选中角标像书签',
  swatch: ['#ff2e88', '#15161a'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] {
  --bgs-radius-card: 10px;
  --bgs-radius-ctrl: 8px;
  --bgs-gap: 8px;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"][data-bgs-mode="dark"] {
  --bgs-surface: #101116;
  --bgs-header: #15161c;
  --bgs-ink: #f2f2f5;
  --bgs-muted: #9a9aa8;
  --bgs-accent: #ff2e88;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #1c1d25;
  --bgs-card-solid: #1c1d25;
  --bgs-recessed: #1e1f28;
  --bgs-pill: #22232d;
  --bgs-pill-hover: #2c2d3a;
  --bgs-line: rgba(255, 255, 255, 0.09);
  --bgs-line-strong: rgba(255, 46, 136, 0.6);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"][data-bgs-mode="light"] {
  --bgs-surface: #f4f4f6;
  --bgs-header: #ffffff;
  --bgs-ink: #1b1b22;
  --bgs-muted: #6f6f7e;
  --bgs-accent: #e5146f;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #e8e8ee;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #eeeef3;
  --bgs-pill: #ffffff;
  --bgs-pill-hover: #ececf1;
  --bgs-line: #e3e3ea;
  --bgs-line-strong: rgba(229, 20, 111, 0.55);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_custom_content {
  grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)) !important;
  gap: 8px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example {
  outline: 1px solid var(--bgs-line);
  border-radius: 10px;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.28);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example:hover {
  outline-color: var(--bgs-accent);
  transform: translateY(-2px);
}

/* Chunky cover spine */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example .BGSampleTitle {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.01em;
  padding: 18px 7px 6px;
  background: linear-gradient(180deg, transparent 0%, rgba(8, 8, 12, 0.92) 55%);
  border-radius: 0 0 10px 10px;
  border-bottom: 2px solid var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
  color: #ffffff;
  box-shadow: 0 0 0 3px rgba(255, 46, 136, 0.22);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bgs-bound-badge {
  background: rgba(255, 46, 136, 0.92);
  border-color: transparent;
  border-radius: 5px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 8px;
  background: var(--bgs-pill);
  border: 1px solid var(--bgs-line);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-accent);
  border-color: transparent;
  box-shadow: 0 2px 10px rgba(255, 46, 136, 0.3);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_folder_tile {
  border-radius: 10px;
  background: var(--bgs-card);
}
`,
});
