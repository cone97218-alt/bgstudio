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
  'core/batch-delete.js',
  'ui/perf-styles.js',
  'ui/base-styles.js',
  'ui/theme-engine.js',
  'themes/native-polish.js',
  'themes/veil-atelier.js',
  'themes/ins-lux.js',
  'themes/xiaohongshu.js',
  'themes/paper-journal.js',
  'themes/x-timeline.js',
  'themes/natural-field-guide.js',
  'themes/pika-gallery.js',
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
    chunks.push(`  // === MODULE: ${rel} ===\n  {\n${indent(code, 4)}\n  }`);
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
      name: '背景优化与美化',
      id: 'st-bgstudio-remote-loader-v1',
      content: loaderCode,
      info: '背景抽屉性能优化、高清缩略图、批量删除与多风格外观，支持远程热更新。',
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
