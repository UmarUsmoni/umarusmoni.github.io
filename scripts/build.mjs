import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const cssSources = [
  'css/index.css',
  'css/components.css',
  'css/sections.css',
  'css/animations.css',
];

const jsSources = [
  'js/a11y.js',
  'js/main.js',
];

function minifyCss(raw) {
  // Strip block comments safely
  let out = raw.replace(/\/\*[\s\S]*?\*\//g, '');
  // Preserve quoted strings before whitespace folding
  const strings = [];
  out = out.replace(/(["'])(?:\\.|(?!\1)[^\\\r\n])*\1/g, (match) => {
    const token = `__STR_${strings.length}__`;
    strings.push(match);
    return token;
  });
  out = out
    .replace(/\r?\n|\t/g, ' ')
    .replace(/\s{2,}/g, ' ')
    // '+' and '-' stay untouched: whitespace around them is required inside calc() and clamp()
    .replace(/\s*([{};,>~])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .replace(/@media\s*\(/g, '@media(')
    .replace(/\)\s*and\s*\(/g, ') and (')
    .replace(/\s+!important/g, '!important')
    .trim();
  return out.replace(/__STR_(\d+)__/g, (_, i) => strings[Number(i)]);
}

function minifyJsSafe(raw) {
  // Strip line comments only on full lines / trailing whitespace without touching URLs inside strings,
  // and collapse redundant blank lines cleanly.
  const lines = raw.split(/\r?\n/);
  const cleaned = [];
  let inBlockComment = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inBlockComment && trimmed.startsWith('/*')) {
      if (!trimmed.endsWith('*/')) inBlockComment = true;
      continue;
    }
    if (inBlockComment) {
      if (trimmed.endsWith('*/')) inBlockComment = false;
      continue;
    }
    if (!trimmed || trimmed.startsWith('//')) continue;
    cleaned.push(trimmed);
  }
  return cleaned.join('\n') + '\n';
}

const cssCombined = cssSources
  .map((rel) => readFileSync(resolve(ROOT, rel), 'utf8'))
  .join('\n');
const cssMin = minifyCss(cssCombined);
const cssOutPath = resolve(ROOT, 'css/bundle.min.css');
writeFileSync(cssOutPath, cssMin, 'utf8');

const jsCombined = jsSources
  .map((rel) => readFileSync(resolve(ROOT, rel), 'utf8'))
  .join('\n');
const jsMin = minifyJsSafe(jsCombined);
const jsOutPath = resolve(ROOT, 'js/app.min.js');
writeFileSync(jsOutPath, jsMin, 'utf8');

// One file per language, so a visitor downloads only the dictionary they read
const { PORTFOLIO_I18N } = await import(pathToFileURL(resolve(ROOT, 'js/i18n.js')).href);
mkdirSync(resolve(ROOT, 'js/i18n'), { recursive: true });
const dictionaries = Object.entries(PORTFOLIO_I18N).map(([lang, dictionary]) => {
  const path = resolve(ROOT, `js/i18n/${lang}.js`);
  writeFileSync(path, `export default ${JSON.stringify(dictionary)};\n`, 'utf8');
  return [`js/i18n/${lang}.js`, path];
});

for (const [label, path] of [
  ['css/bundle.min.css', cssOutPath],
  ['js/app.min.js', jsOutPath],
  ...dictionaries,
]) {
  const bytes = statSync(path).size;
  const gz = gzipSync(readFileSync(path)).length;
  console.log(`${label}: ${bytes} B (${gz} B gzip)`);
}
