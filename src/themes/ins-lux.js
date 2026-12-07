// Tier B Theme 2: INS 画廊 — High-fashion Minimal Photography Feed, Pure Contrast, Rounded Cards
BGS.themeEngine.register({
  id: 'ins-lux',
  name: 'INS 画廊',
  tier: 'makeover',
  description: '极简高定摄影墙 · 纯净黑白灰画廊底板 · 圆润胶囊控件',
  swatch: ['#111111', '#f5f5f5'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] {
  --bgs-radius-card: 14px;
  --bgs-radius-ctrl: 999px;
  --bgs-gap: 10px;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="light"] {
  --bgs-shell-bg: #ffffff;
  --bgs-header-bg: #ffffff;
  --bgs-ink: #111111;
  --bgs-muted: #737373;
  --bgs-accent: #111111;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #fafafa;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #f3f3f3;
  --bgs-pill: #f4f4f5;
  --bgs-pill-hover: #e4e4e7;
  --bgs-line: #ececec;
  --bgs-line-strong: #d4d4d8;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #0c0c0e;
  --bgs-header-bg: #0f0f12;
  --bgs-ink: #fafafa;
  --bgs-muted: #8e8e93;
  --bgs-accent: #ffffff;
  --bgs-solid-ink: #0c0c0e;
  --bgs-card: #16161a;
  --bgs-card-solid: #16161a;
  --bgs-recessed: #1c1c21;
  --bgs-pill: #1e1e24;
  --bgs-pill-hover: #2c2c34;
  --bgs-line: rgba(255, 255, 255, 0.09);
  --bgs-line-strong: rgba(255, 255, 255, 0.22);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example {
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example:hover {
  transform: scale(1.012);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example .BGSampleTitle {
  font-weight: 600;
  padding: 20px 11px 8px;
}
`,
});
