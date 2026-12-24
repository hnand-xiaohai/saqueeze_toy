// 纯微信小游戏构建脚本：src/main.js -> minigame/game.js（零 Three.js / 纯原生 Canvas 2D）
// 强校验统一玩具清单与缩略图，零 HTML 抽取、零 CDN 依赖，自动检查 4 MB 主包体积余量。
import { mkdirSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { build, context } from 'esbuild';
import { validateCatalog, TOY_CATALOG, getLaunchToys } from '../src/game/catalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const assetsDir = join(root, 'assets');
const outDir = join(root, 'minigame');
const isWatch = process.argv.includes('--watch');

// 1. 强校验统一玩具清单与缩略图（缺图或漏价直接阻断构建）
const thumbFiles = new Set(readdirSync(join(assetsDir, 'thumbs')).filter(f => f.endsWith('.png')));
validateCatalog(thumbFiles);

// 2. 拷贝小游戏运行所需静态资源
mkdirSync(join(outDir, 'sounds'), { recursive: true });
mkdirSync(join(outDir, 'thumbs'), { recursive: true });

for (const f of ['share.jpg', 'share-timeline.jpg', 'shop-bg.jpg', 'customers.jpg']) {
  copyFileSync(join(assetsDir, f), join(outDir, f));
}
for (const file of readdirSync(join(assetsDir, 'sounds'))) {
  if (file.endsWith('.mp3')) {
    copyFileSync(join(assetsDir, 'sounds', file), join(outDir, 'sounds', file));
  }
}
for (const toy of getLaunchToys()) {
  const file = toy.thumb.replace(/^thumbs\//, '');
  copyFileSync(join(assetsDir, 'thumbs', file), join(outDir, 'thumbs', file));
}

// 3. esbuild 打包纯微信小游戏入口
const buildOptions = {
  entryPoints: [join(root, 'src/main.js')],
  outfile: join(outDir, 'game.js'),
  bundle: true,
  format: 'cjs',
  minify: true,
  target: 'es2018',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  legalComments: 'none',
  define: {
    __WX_AD_UNIT_GOLD__: JSON.stringify(process.env.WX_AD_UNIT_GOLD || ''),
  },
};

function dirSizeBytes(dir) {
  let sum = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    sum += st.isDirectory() ? dirSizeBytes(p) : st.size;
  }
  return sum;
}

function reportSummary() {
  const gameKB = Math.round(statSync(join(outDir, 'game.js')).size / 1024);
  const totalBytes = dirSizeBytes(outDir);
  const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);
  const limitMB = 4.0;
  const headroomPct = Math.round((1 - totalBytes / (limitMB * 1024 * 1024)) * 100);
  console.log(`[wx-minigame] ok: minigame/game.js (${gameKB} KB) | 主包总计 ${totalMB} MB / 4.00 MB (余量 ${headroomPct}%) | 清单校验 ${TOY_CATALOG.length} 款（全量开放 ${getLaunchToys().length} 款）`);
  if (headroomPct < 15) {
    console.warn(`[wx-minigame] 警告：主包剩余空间低于 15%（当前余量 ${headroomPct}%），请注意资源体积！`);
  }
}

if (isWatch) {
  const ctx = await context(buildOptions);
  await ctx.watch();
  reportSummary();
  console.log('[wx-minigame] watching src/ ...');
} else {
  await build(buildOptions);
  reportSummary();
}
