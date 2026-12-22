// 双端小游戏构建脚本：支持微信小游戏（--target=wx）与抖音小游戏（--target=tt）
// 从 index.html 抽取 3D 引擎核心，强校验统一玩具清单与缩略图，无 CDN 依赖打包。
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { build } from 'esbuild';
import { validateCatalog, TOY_CATALOG } from '../../js/core/catalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const rootPro = join(here, '../..');

const args = process.argv.slice(2);
const targetArg = args.find(a => a.startsWith('--target='));
const target = targetArg ? targetArg.split('=')[1] : 'wx';
if (target !== 'wx' && target !== 'tt') {
  throw new Error(`不支持的构建目标: ${target}（仅支持 wx 或 tt）`);
}

// 1. 强校验统一玩具清单与缩略图文件（缺图或漏价直接失败）
const wxThumbsDir = join(here, '../minigame/thumbs');
const existingThumbs = new Set(existsSync(wxThumbsDir) ? readdirSync(wxThumbsDir) : []);
validateCatalog(existingThumbs);

// 2. 从 index.html 安全提取主引擎模块（兼容多行 import、任意 environmentIntensity 数值与相对路径）
const html = readFileSync(join(rootPro, 'index.html'), 'utf8');
const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!m) throw new Error('index.html 里没找到主引擎 <script type="module"> 代码');

const scriptSrc = m[1].replace(/\r\n/g, '\n');
// 正确抽取单行与多行 import 语句
const importMatches = [];
const bodyWithoutImports = scriptSrc.replace(/^\s*import\s[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, match => {
  // 重写相对路径 ./js/... -> ../../js/...（适配 gen/game.js 所在层级）
  importMatches.push(match.replace(/from\s+['"]\.\/js\//g, "from '../../../js/"));
  return '';
});

const ENV_RE = /scene\.environment\s*=\s*pmrem\.fromScene\(new RoomEnvironment\(\),\s*0\.04\)\.texture;\s*\n\s*scene\.environmentIntensity\s*=\s*[0-9.]+;/;
if (!ENV_RE.test(bodyWithoutImports)) {
  throw new Error('index.html 里未找到 PMREM 环境光设置，请检查构建适配');
}

const ENV_B = '__bakeEnv(renderer, scene, THREE, RoomEnvironment);';
const canvasTexCount = (bodyWithoutImports.match(/new THREE\.CanvasTexture\(/g) || []).length;

const genDir = join(here, 'gen');
mkdirSync(genDir, { recursive: true });

const gameModuleSrc = `${importMatches.join('\n')}
export function boot() {
${bodyWithoutImports.replace(/new THREE\.CanvasTexture\(/g, '__tex(').replace(ENV_RE, ENV_B)}
window.__r = { renderer, scene };
}
`;
writeFileSync(join(genDir, 'game.js'), gameModuleSrc);
for (const f of ['shim.js', 'ui.js', 'main.js']) {
  const content = readFileSync(join(here, f), 'utf8')
    // 调整 gen/ 目录到 platform/ 与 js/core/ 的相对路径
    .replace(/\.\.\/\.\.\/platform\//g, '../../../platform/')
    .replace(/\.\.\/\.\.\/js\/core\//g, '../../../js/core/');
  writeFileSync(join(genDir, f), content);
}

// 3. 抽取音效时间轴元数据
const soundWindow = {};
new Function('window', 'atob', readFileSync(join(rootPro, 'sounds.js'), 'utf8'))(soundWindow, null);
writeFileSync(join(genDir, 'sounds-meta.js'), 'export default ' + JSON.stringify(soundWindow.NIE_SOUNDS.meta) + ';\n');

// 4. 准备目标小游戏输出目录（wxapp/minigame 或 ttapp/minigame）
const outDir = target === 'tt'
  ? join(rootPro, 'ttapp/minigame')
  : join(here, '../minigame');

mkdirSync(join(outDir, 'sounds'), { recursive: true });
mkdirSync(join(outDir, 'thumbs'), { recursive: true });

copyFileSync(join(here, 'env-384x512.rgbe'), join(outDir, 'env.bin'));
for (const name in soundWindow.NIE_SOUNDS.meta) {
  copyFileSync(join(rootPro, 'sounds', name + '.mp3'), join(outDir, 'sounds', name + '.mp3'));
}

if (target === 'tt') {
  // 复制所有已校验缩略图与分享图到抖音小游戏包，并生成抖音 game.json
  for (const file of existingThumbs) {
    copyFileSync(join(wxThumbsDir, file), join(outDir, 'thumbs', file));
  }
  for (const shareImg of ['share.jpg', 'share-timeline.jpg']) {
    const srcImg = join(here, '../minigame', shareImg);
    if (existsSync(srcImg)) copyFileSync(srcImg, join(outDir, shareImg));
  }
  const ttGameJson = {
    deviceOrientation: 'portrait',
    networkTimeout: { request: 10000, connectSocket: 10000, uploadFile: 10000, downloadFile: 10000 },
  };
  writeFileSync(join(outDir, 'game.json'), JSON.stringify(ttGameJson, null, 2) + '\n');
}

const outFile = join(outDir, 'game.js');
await build({
  entryPoints: [join(genDir, 'main.js')],
  outfile: outFile,
  bundle: true,
  format: 'cjs',
  minify: true,
  target: 'es2018',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  legalComments: 'none',
  define: {
    __AD_UNIT_GOLD__: JSON.stringify(process.env.KACHA_AD_UNIT_GOLD || ''),
  },
  inject: [join(genDir, 'shim.js')],
  nodePaths: [join(here, 'node_modules'), join(rootPro, '../node_modules')],
  plugins: [{
    name: 'three-ldr',
    setup(b) {
      b.onLoad({ filter: /three\.module\.js$/ }, a => {
        let t = readFileSync(a.path, 'utf8');
        const sub = (x, y) => {
          if (t.split(x).length !== 2) throw new Error('three.js 里没找到要改的地方: ' + x);
          t = t.replace(x, y);
        };
        sub(`type: HalfFloatType,\n\t\t\tformat: RGBAFormat,`, `type: __ldr() ? UnsignedByteType : HalfFloatType,\n\t\t\tformat: RGBAFormat,`);
        sub(
          `type: ( extensions.has( 'EXT_color_buffer_half_float' ) || extensions.has( 'EXT_color_buffer_float' ) ) ? HalfFloatType : UnsignedByteType,\n\t\t\t\t\tminFilter: LinearMipmapLinearFilter,\n\t\t\t\t\tsamples: 4,`,
          `type: __ldrT() ? UnsignedByteType : HalfFloatType,\n\t\t\t\t\tminFilter: LinearMipmapLinearFilter,\n\t\t\t\t\tsamples: __noms() ? 0 : 4,`
        );
        return { contents: t, loader: 'js' };
      });
    },
  }],
});

const sizeKB = (readFileSync(outFile).length / 1024) | 0;
console.log(`[${target}] ok: ${outFile} (${sizeKB} KB, ${canvasTexCount} canvas tex, ${TOY_CATALOG.length} catalog toys verified)`);
