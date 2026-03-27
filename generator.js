/**
 * RecipePure — Bookmarklet Generator
 *
 * Reads the bookmarklet source from index.html, minifies it,
 * and outputs the final javascript: URL.
 *
 * Usage:
 *   node generator.js           → print URL to stdout
 *   node generator.js --update  → also update index.html textarea default
 *   node generator.js --stats   → show size stats
 *
 * Run from the /bookmarklet directory.
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// ── Read bookmarklet source from index.html ───────────────────
const html    = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const srcMatch = html.match(/<script[^>]+id="bm-src"[^>]*>([\s\S]*?)<\/script>/i);

if (!srcMatch) {
  console.error('ERROR: Could not find <script id="bm-src"> in index.html');
  process.exit(1);
}

const rawSource = srcMatch[1].trim();

// ── Basic minification ────────────────────────────────────────
function minify(src) {
  return src
    // Remove single-line comments (but NOT URLs like https://)
    .replace(/(?<!:)\/\/(?!.*https?:).*$/gm, '')
    // Remove multi-line comments
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // Collapse multiple whitespace/newlines to single space
    .replace(/\s{2,}/g, ' ')
    // Remove spaces around operators and punctuation
    .replace(/\s*([{}();,=+\-*/<>!&|?:[\]])\s*/g, '$1')
    .trim();
}

const minified = minify(rawSource);
const bookmarklet = 'javascript:' + encodeURIComponent(minified);

// ── Stats ─────────────────────────────────────────────────────
const args = process.argv.slice(2);

if (args.includes('--stats') || args.includes('-s')) {
  const rawSize      = Buffer.byteLength(rawSource, 'utf8');
  const minSize      = Buffer.byteLength(minified, 'utf8');
  const bookmarkSize = Buffer.byteLength(bookmarklet, 'utf8');
  const ratio        = ((1 - minSize / rawSize) * 100).toFixed(1);

  console.log('── RecipePure Bookmarklet Stats ──────────────────');
  console.log(`  Raw source  : ${(rawSize / 1024).toFixed(1)} KB`);
  console.log(`  Minified    : ${(minSize / 1024).toFixed(1)} KB  (${ratio}% reduction)`);
  console.log(`  Bookmarklet : ${(bookmarkSize / 1024).toFixed(1)} KB  (URL-encoded)`);
  console.log('──────────────────────────────────────────────────');
}

// ── Output ────────────────────────────────────────────────────
if (args.includes('--update') || args.includes('-u')) {
  // Write minified bookmarklet URL to a standalone file
  const outPath = path.join(__dirname, 'bookmarklet.min.txt');
  fs.writeFileSync(outPath, bookmarklet, 'utf8');
  console.log(`✓ Written to: ${outPath}`);
} else {
  // Print to stdout
  console.log(bookmarklet);
}
