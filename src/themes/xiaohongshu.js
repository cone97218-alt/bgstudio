// Tier B Theme 3: 小红书 (Xiaohongshu) — Signature Red Accent, Visual Note Feed Cards
BGS.themeEngine.register({
  id: 'xiaohongshu',
  name: '小红书',
  tier: 'makeover',
  description: '经典小红书视觉笔记流 · 标志红高亮与饱满圆角图文卡片',
  swatch: ['#ff2442', '#ffffff'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] {
  --bgs-radius-card: 12px;
  --bgs-radius-ctrl: 999px;
  --bgs-gap: 10px;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="light"] {
  --bgs-shell-bg: #f7f7f7;
  --bgs-header-bg: #ffffff;
  --bgs-ink: #333333;
  --bgs-muted: #666666;
  --bgs-accent: #ff2442;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #ffffff;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #f2f2f2;
  --bgs-pill: #f0f0f0;
  --bgs-pill-hover: #e5e5e5;
  --bgs-line: #ebebeb;
  --bgs-line-strong: #d6d6d6;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #121212;
  --bgs-header-bg: #181818;
  --bgs-ink: #f0f0f0;
  --bgs-muted: #9e9e9e;
  --bgs-accent: #ff3b5c;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #1e1e1e;
  --bgs-card-solid: #1e1e1e;
  --bgs-recessed: #262626;
  --bgs-pill: #262626;
  --bgs-pill-hover: #333333;
  --bgs-line: #2a2a2a;
  --bgs-line-strong: #444444;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bgs-brand-title::before {
  content: "";
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--bgs-accent);
  margin-right: 7px;
  vertical-align: middle;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bgs-bound-badge {
  background: rgba(255, 36, 66, 0.9);
  border-color: rgba(255, 255, 255, 0.25);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example.selected-background {
  outline: 2.5px solid var(--bgs-accent);
}
`,
});
