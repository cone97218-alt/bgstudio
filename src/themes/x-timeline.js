// Tier B Theme 5: X 影像流 (X Timeline) — Crisp Media Grid, Signature Blue Accent, Clean Hairlines
BGS.themeEngine.register({
  id: 'x-timeline',
  name: 'X 影像流',
  tier: 'makeover',
  description: 'X / Twitter 媒体网格美学 · 标志蓝高亮与锐利分隔线',
  swatch: ['#1d9bf0', '#000000'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] {
  --bgs-radius-card: 12px;
  --bgs-radius-ctrl: 999px;
  --bgs-gap: 6px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #000000;
  --bgs-header-bg: #0a0a0c;
  --bgs-ink: #e7e9ea;
  --bgs-muted: #71767b;
  --bgs-accent: #1d9bf0;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #16181c;
  --bgs-card-solid: #16181c;
  --bgs-recessed: #202327;
  --bgs-pill: #1d1f23;
  --bgs-pill-hover: #2c2f36;
  --bgs-line: #2f3336;
  --bgs-line-strong: #4a5056;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="light"] {
  --bgs-shell-bg: #ffffff;
  --bgs-header-bg: #ffffff;
  --bgs-ink: #0f1419;
  --bgs-muted: #536471;
  --bgs-accent: #1d9bf0;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #f7f9f9;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #eff3f4;
  --bgs-pill: #eff3f4;
  --bgs-pill-hover: #e1e8ed;
  --bgs-line: #eff3f4;
  --bgs-line-strong: #cfd9de;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bgs-bound-badge {
  background: rgba(29, 155, 240, 0.9);
  border-color: transparent;
}
`,
});
