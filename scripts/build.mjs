import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const loaderDir = path.join(rootDir, 'loader');

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const MODULE_ORDER = [
  'core/env.js',
  'core/store.js',
  'core/hot-reload.js',
  'core/theme-manager-bridge.js',
  'core/perf-engine.js',
  'ui/perf-styles.js',
  'ui/base-styles.js',
  'ui/theme-engine.js',
  'themes/native-polish.js',
  'themes/veil-atelier.js',
  'themes/ins-lux.js',
  'themes/xiaohongshu.js',
  'themes/paper-journal.js',
  'themes/x-timeline.js',
  'themes/nature-journal.js',
  'themes/pica-comic.js',
  'themes/ao3-archive.js',
  'ui/studio-ui.js',
  'index.js',
];

function indent(str, spaces) {
  const pad = ' '.repeat(spaces);
  return str
    .split('\n')
    .map((line) => (line.length ? pad + line : line))
    .join('\n');
}

function build() {
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(loaderDir, { recursive: true });

  const chunks = [];
  for (const rel of MODULE_ORDER) {
    const fullPath = path.join(srcDir, rel);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing source module: ${rel}`);
    }
    const code = fs.readFileSync(fullPath, 'utf8').trim();
    chunks.push(`  // === MODULE: ${rel} ===\n${indent(code, 2)}`);
  }

  const buildTime = new Date().toISOString();
  const body = chunks.join('\n\n');
  const hash = crypto.createHash('sha256').update(body).digest('hex').slice(0, 10);
  const versionTag = `${pkg.version}+${hash}`;

  const bundle = `/*!
 * ST BGStudio v${versionTag}
 * Built: ${buildTime}
 * Repo: https://github.com/cone97218-alt/bgstudio
 */
(function (globalScope) {
  'use strict';

  const BGS = {
    VERSION: ${JSON.stringify(pkg.version)},
    BUILD_HASH: ${JSON.stringify(hash)},
    BUILD_TIME: ${JSON.stringify(buildTime)},
    REPO: 'cone97218-alt/bgstudio',
    BRANCH: 'main',
  };

${body}
})(typeof window !== 'undefined' ? window : globalThis);
`;

  const bundlePath = path.join(distDir, 'bgstudio.bundle.js');
  fs.writeFileSync(bundlePath, bundle, 'utf8');

  const versionJson = {
    version: pkg.version,
    buildHash: hash,
    buildTime,
    bundle: 'dist/bgstudio.bundle.js',
    size: Buffer.byteLength(bundle, 'utf8'),
  };
  fs.writeFileSync(
    path.join(distDir, 'version.json'),
    JSON.stringify(versionJson, null, 2) + '\n',
    'utf8'
  );

  const loaderJsPath = path.join(loaderDir, 'loader.js');
  if (fs.existsSync(loaderJsPath)) {
    const loaderCode = fs.readFileSync(loaderJsPath, 'utf8');
    const loaderJson = {
      type: 'script',
      enabled: true,
      name: 'ST背景抽屉优化与美化 (BGStudio · 远程热加载)',
      id: 'st-bgstudio-remote-loader-v1',
      content: loaderCode,
      info: '自动从 GitHub (cone97218-alt/bgstudio) 远程拉取并实时热加载。提供独立的高清缩略图缓存与丝滑滚动性能优化，以及原生微调 / 多套整体大改造皮肤（可独立关闭外观仅保留性能优化），并完整兼容美化管理（bgBinding / window.themeManager）。',
      button: {
        enabled: false,
        buttons: [],
      },
      data: {},
      export_with: {
        data: true,
        button: true,
      },
    };
    fs.writeFileSync(
      path.join(loaderDir, 'bgstudio-loader.json'),
      JSON.stringify(loaderJson, null, 2) + '\n',
      'utf8'
    );
  }

  console.log(`[build] dist/bgstudio.bundle.js (${(versionJson.size / 1024).toFixed(1)} KB) v${versionTag}`);
}

build();
