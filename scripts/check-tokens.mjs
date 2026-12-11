import fs from 'node:fs';
import path from 'node:path';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractVars(blockText) {
  const vars = {};
  const re = /(--[a-z0-9-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;/g;
  for (const m of blockText.matchAll(re)) {
    vars[m[1]] = m[2].toUpperCase();
  }
  return vars;
}

const cssPath = path.resolve(process.cwd(), 'src/styles/tokens.css');
const css = fs.readFileSync(cssPath, 'utf8');

if (/--accent-/i.test(css)) {
  console.error('Forbidden --accent-* CSS custom property found in tokens.css.');
  process.exit(1);
}

const lightMatch = css.match(/:root\s*\{([\s\S]*?)\n  \}/);
const darkMatch = css.match(/:root\[data-theme='dark'\]\s*\{([\s\S]*?)\n  \}/);

if (!lightMatch || !darkMatch) {
  console.error('Could not parse :root light and :root[data-theme="dark"] blocks in tokens.css.');
  process.exit(1);
}

const themes = {
  light: extractVars(lightMatch[1]),
  dark: extractVars(darkMatch[1]),
};

const surfaces = ['--bg', '--surface', '--raised'];
const textTokens = [
  '--text',
  '--muted',
  '--ink-plant',
  '--ink-plant-clay',
  '--ink-bind',
  '--ink-iqra',
  '--ink-sim',
  '--ink-sim-amber',
  '--ink-crawl',
  '--ink-threat',
  '--ink-gait',
  '--ink-expense',
];

let minInk = Infinity;
let minBorder = Infinity;
const failures = [];

for (const [themeName, vars] of Object.entries(themes)) {
  for (const surf of surfaces) {
    const surfHex = vars[surf];
    if (!surfHex) {
      failures.push(`${themeName}: missing surface ${surf}`);
      continue;
    }
    const borderHex = vars['--border-interactive'];
    const borderRatio = contrastRatio(borderHex, surfHex);
    minBorder = Math.min(minBorder, borderRatio);
    if (borderRatio < 3.0) {
      failures.push(`${themeName}: --border-interactive (${borderHex}) on ${surf} (${surfHex}) = ${borderRatio.toFixed(2)}:1 < 3.00:1`);
    }
    for (const ink of textTokens) {
      const inkHex = vars[ink];
      if (!inkHex) {
        failures.push(`${themeName}: missing ink ${ink}`);
        continue;
      }
      const ratio = contrastRatio(inkHex, surfHex);
      minInk = Math.min(minInk, ratio);
      if (ratio < 4.5) {
        failures.push(`${themeName}: ${ink} (${inkHex}) on ${surf} (${surfHex}) = ${ratio.toFixed(2)}:1 < 4.50:1`);
      }
    }
  }
}

if (failures.length > 0) {
  for (const f of failures) console.error(f);
  process.exit(1);
}

console.log(
  `Token contrast check passed (${Object.keys(themes).length} themes, min ink ${minInk.toFixed(2)}:1 >= 4.50:1, min border ${minBorder.toFixed(2)}:1 >= 3.00:1).`,
);
