import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(process.cwd(), 'src');
const ALLOWED_TEXTAREA_FILE = path.normalize('src/components/ui/inputs/Inputs.tsx');

const RULES = [
  {
    name: 'Native <select> element',
    regex: /<select[\s>]/g,
    allow: () => false,
  },
  {
    name: 'Native <option> element',
    regex: /<option[\s>]/g,
    allow: () => false,
  },
  {
    name: 'Raw <textarea> outside bespoke UI Inputs.tsx',
    regex: /<textarea[\s>]/g,
    allow: (rel) => rel === ALLOWED_TEXTAREA_FILE,
  },
  {
    name: 'Browser-default title= attribute on native button/input',
    regex: /<(?:button|a|input|div)[^>]*\stitle=/g,
    allow: () => false,
  },
  {
    name: 'Native browser blocking dialog (alert/confirm/prompt)',
    regex: /\b(?:window\.)?(?:alert|confirm|prompt)\(/g,
    allow: () => false,
  },
];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const files = walk(SRC_ROOT);
const violations = [];

for (const absPath of files) {
  const relPath = path.normalize(path.relative(process.cwd(), absPath));
  const content = fs.readFileSync(absPath, 'utf8');

  for (const rule of RULES) {
    if (rule.allow(relPath)) continue;
    const matches = content.match(rule.regex);
    if (matches && matches.length > 0) {
      violations.push({
        file: relPath,
        rule: rule.name,
        count: matches.length,
      });
    }
  }
}

if (violations.length > 0) {
  console.error('Native control guardrail FAILED:\n');
  for (const v of violations) {
    console.error(` - ${v.file}: ${v.rule} (${v.count} occurrence(s))`);
  }
  process.exit(1);
}

console.log(`Guardrail PASSED: scanned ${files.length} source files with 0 native control violations.`);
