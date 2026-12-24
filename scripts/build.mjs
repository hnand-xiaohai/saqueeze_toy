// 纯微信小游戏构建脚本：src/main.js -> minigame/game.js
// 强校验统一玩具清单与缩略图，零 HTML 抽取、零 CDN 依赖，自动检查 4 MB 主包体积余量。
import { readFileSync, mkdirSync, copyFileSync, readdirSync, statSync } from 'node:fs';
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

// 2. 拷贝小游戏运行所需静态资源（首包只打包首发 8 款缩略图以节省体积，其余候补池保留在 assets/thumbs）
mkdirSync(join(outDir, 'sounds'), { recursive: true });
mkdirSync(join(outDir, 'thumbs'), { recursive: true });

copyFileSync(join(assetsDir, 'env-384x512.rgbe'), join(outDir, 'env.bin'));
copyFileSync(join(assetsDir, 'share.jpg'), join(outDir, 'share.jpg'));
copyFileSync(join(assetsDir, 'share-timeline.jpg'), join(outDir, 'share-timeline.jpg'));
copyFileSync(join(assetsDir, 'shop-bg.jpg'), join(outDir, 'shop-bg.jpg'));
copyFileSync(join(assetsDir, 'customers.jpg'), join(outDir, 'customers.jpg'));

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
  inject: [join(root, 'src/wx/shim.js')],
  plugins: [{
    name: 'three-wx-ldr',
    setup(b) {
      b.onLoad({ filter: /three\.module\.js$/ }, a => {
        let t = readFileSync(a.path, 'utf8');
        const sub = (x, y) => {
          if (t.split(x).length !== 2) throw new Error('three.js 补丁锚点未匹配: ' + x);
          t = t.replace(x, y);
        };
        sub(
          `type: HalfFloatType,\n\t\t\tformat: RGBAFormat,`,
          `type: __ldr() ? UnsignedByteType : HalfFloatType,\n\t\t\tformat: RGBAFormat,`
        );
        sub(
          `type: ( extensions.has( 'EXT_color_buffer_half_float' ) || extensions.has( 'EXT_color_buffer_float' ) ) ? HalfFloatType : UnsignedByteType,\n\t\t\t\t\tminFilter: LinearMipmapLinearFilter,\n\t\t\t\t\tsamples: 4,`,
          `type: __ldrT() ? UnsignedByteType : HalfFloatType,\n\t\t\t\t\tminFilter: LinearMipmapLinearFilter,\n\t\t\t\t\tsamples: __noms() ? 0 : 4,`
        );
        return { contents: t, loader: 'js' };
      });
    },
  }],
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
  console.log(`[wx-minigame] ok: minigame/game.js (${gameKB} KB) | 主包总计 ${totalMB} MB / 4.00 MB (余量 ${headroomPct}%) | 清单校验 ${TOY_CATALOG.length} 款（首发 ${getLaunchToys().length} 款）`);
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
