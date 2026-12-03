/**
 * Flags compare-page sentences that rank weight figures set different ways
 * (an AS 4989:2015 rating against a brand's own figure), and sentences on any
 * page that treat a combined limit as fine for several jumpers at once.
 * See /trampoline-weight-limits/ and lib/weightBasis.ts.
 *
 * Runs in prebuild as a report. Pass --strict to fail the build on any finding
 * (switch prebuild to --strict once the flagged copy has been rewritten).
 */

import fs from 'fs';
import path from 'path';
import { getAllComparePages, resolveSideRows } from '../lib/comparePages';
import { weightsComparable } from '../lib/weightBasis';

const strict = process.argv.includes('--strict');

// Ranking language next to a weight figure or claim.
const RANKING = [
  /\b(?:higher|highest|bigger|larger)\s+(?:weight|capacity|rating|limit)/i,
  /\bcarr(?:y|ies)\s+(?:considerably\s+|far\s+|much\s+)?more\s+weight/i,
  /\bheavier\s+(?:jumpers|kids|children|users|teenagers)/i,
  /\bolder\s+(?:jumpers|kids|children)\b.*\b(?:rated|weight|kg|capacity)\b|\b(?:rated|weight|kg|capacity)\b.*\bolder\s+(?:jumpers|kids|children)\b/i,
  /\b(?:adults|teenagers)\b.*\b(?:rated|weight|kg)\b|\b(?:rated|weight|kg)\b.*\b(?:adults|teenagers)\b/i,
  /\bmuch higher weight/i,
  /\bcapacity (?:gap|is the other gap)/i,
];

// Several jumpers at once, which no standard tests.
const MULTI_JUMPER = [
  /\b(?:several|multiple|two|more than one)\s+(?:jumpers|people|person|kids|children)\b[^.]*\b(?:at once|at a time|together)\b/i,
  /\bif more than one (?:person|child|kid) will jump/i,
];

type Finding = { file: string; line: number; kind: string; text: string };
const findings: Finding[] = [];

function sentences(content: string): Array<{ line: number; text: string }> {
  const out: Array<{ line: number; text: string }> = [];
  content.split('\n').forEach((raw, index) => {
    if (/^\s*(?:---|[a-z_]+:|-\s+")/.test(raw)) return; // frontmatter-ish lines
    for (const text of raw.split(/(?<=[.!?])\s+/)) {
      if (text.trim()) out.push({ line: index + 1, text: text.trim() });
    }
  });
  return out;
}

const root = process.cwd();

for (const page of getAllComparePages()) {
  const file = path.join('content', 'compare', `${page.slug}.mdx`);
  if (!fs.existsSync(path.join(root, file))) continue;

  let rows: ReturnType<typeof resolveSideRows> = [];
  try {
    rows = page.sides.flatMap((side) => resolveSideRows(side));
  } catch {
    continue;
  }
  const comparable = weightsComparable(rows.filter((row) => row.maxWeightKg !== null));
  const body = fs.readFileSync(path.join(root, file), 'utf8').replace(/^---[\s\S]*?---/, (m) => m.replace(/[^\n]/g, ''));

  for (const { line, text } of sentences(body)) {
    if (!comparable && RANKING.some((pattern) => pattern.test(text))) {
      findings.push({ file, line, kind: 'ranks weights set different ways', text });
    }
    if (MULTI_JUMPER.some((pattern) => pattern.test(text))) {
      findings.push({ file, line, kind: 'several jumpers at once', text });
    }
  }
}

for (const dir of ['content/blog', 'content/reviews']) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) continue;
  for (const name of fs.readdirSync(abs).filter((f) => f.endsWith('.mdx'))) {
    const file = path.join(dir, name);
    if (name === 'trampoline-weight-limits.mdx') continue; // the explainer itself
    const body = fs.readFileSync(path.join(root, file), 'utf8');
    for (const { line, text } of sentences(body)) {
      if (MULTI_JUMPER.some((pattern) => pattern.test(text)) && !/\bno\b|\bnot\b|\bnever\b|one (?:jumper|person|child) at a time/i.test(text)) {
        findings.push({ file, line, kind: 'several jumpers at once', text });
      }
    }
  }
}

if (findings.length === 0) {
  console.log('Weight copy audit: no findings.');
} else {
  const header = `Weight copy audit: ${findings.length} sentence(s) to rewrite${strict ? '' : ' (report only)'}.`;
  console[strict ? 'error' : 'log'](header);
  for (const f of findings) console[strict ? 'error' : 'log'](`- ${f.file}:${f.line} [${f.kind}] ${f.text.slice(0, 220)}`);
  if (strict) process.exitCode = 1;
}
