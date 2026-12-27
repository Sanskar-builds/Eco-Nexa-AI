import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { transform } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '../src');

function collectFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const files = collectFiles(SRC_DIR);
let errors = 0;

for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  const loader = file.endsWith('.jsx') ? 'jsx' : 'js';
  try {
    await transform(code, { loader, jsx: 'automatic', sourcefile: file });
  } catch (err) {
    errors += 1;
    console.error(`[lint] Parse error in ${path.relative(SRC_DIR, file)}:`, err.message);
  }
}

if (errors > 0) {
  console.error(`[lint] Failed with ${errors} error(s) across ${files.length} files.`);
  process.exit(1);
}

console.log(`[lint] Passed: ${files.length} JS/JSX files validated cleanly.`);
