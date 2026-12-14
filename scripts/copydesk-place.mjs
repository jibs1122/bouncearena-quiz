#!/usr/bin/env node
/**
 * Places copydesk final.md output into the site. Mechanical only: it moves copy that
 * came out of copydesk into the right fields and never writes prose of its own.
 *
 *   node scripts/copydesk-place.mjs compare <final.md> <slug>
 *     final.md starts with "Description:" and "Meta:" lines, then the page body
 *     (opening, "## Quick verdict", "## Full spec comparison" and any footnote).
 *     Replaces description, seo.meta_description and the body of content/compare/<slug>.mdx.
 *
 *   node scripts/copydesk-place.mjs brand <final.md> <brand-slug>
 *     final.md has "### blurb" and "### warranty" sections.
 *     Replaces that brand's blurb and warranty strings in lib/brands.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [kind, finalPath, slug] = process.argv.slice(2);
if (!kind || !finalPath || !slug) {
  console.error('usage: copydesk-place.mjs compare|brand <final.md> <slug>');
  process.exit(2);
}
const final = fs.readFileSync(finalPath, 'utf8').replace(/\r\n/g, '\n');

const yamlString = (s) => JSON.stringify(s);

if (kind === 'compare') {
  const desc = final.match(/^Description:\s*(.+)$/m)?.[1]?.trim();
  const meta = final.match(/^Meta:\s*(.+)$/m)?.[1]?.trim();
  if (!desc || !meta) throw new Error(`${finalPath}: missing Description or Meta line`);
  const body = final
    .split('\n')
    .filter((l) => !/^(Description|Meta):/.test(l))
    .join('\n')
    .trim();
  if (!body.includes('## Quick verdict') || !body.includes('## Full spec comparison')) {
    throw new Error(`${finalPath}: body is missing a required heading`);
  }
  if (/^#\s/m.test(body)) throw new Error(`${finalPath}: body has an H1`);

  const file = path.join(ROOT, 'content/compare', `${slug}.mdx`);
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`${file}: no frontmatter`);
  let fm = m[1];
  if (!/^description: .*$/m.test(fm)) throw new Error(`${file}: no description line`);
  if (!/^ {2}meta_description: .*$/m.test(fm)) throw new Error(`${file}: no seo.meta_description line`);
  fm = fm.replace(/^description: .*$/m, () => `description: ${yamlString(desc)}`);
  fm = fm.replace(/^ {2}meta_description: .*$/m, () => `  meta_description: ${yamlString(meta)}`);
  fs.writeFileSync(file, `---\n${fm}\n---\n\n${body}\n`);
  console.log(`placed ${slug}`);
} else if (kind === 'brand') {
  const section = (name) =>
    final.match(new RegExp(`^### ${name}\\s*\\n([\\s\\S]*?)(?=^### |$(?![\\s\\S]))`, 'm'))?.[1]?.trim().replace(/\s+/g, ' ');
  const blurb = section('blurb');
  const warranty = section('warranty');
  if (!blurb || !warranty) throw new Error(`${finalPath}: missing blurb or warranty section`);

  const file = path.join(ROOT, 'lib/brands.ts');
  const src = fs.readFileSync(file, 'utf8');
  const start = src.indexOf(`slug: '${slug}',`);
  if (start < 0) throw new Error(`lib/brands.ts: no brand with slug ${slug}`);
  const end = src.indexOf('affiliate:', start);
  const block = src.slice(start, end);
  const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const next = block
    .replace(/blurb:\s*\n?\s*(['"`])(?:\\.|(?!\1)[\s\S])*\1,/, () => `blurb:\n      ${q(blurb)},`)
    .replace(/warranty:\s*\n?\s*(['"`])(?:\\.|(?!\1)[\s\S])*\1,/, () => `warranty:\n      ${q(warranty)},`);
  if (next === block) throw new Error(`lib/brands.ts: nothing replaced for ${slug}`);
  fs.writeFileSync(file, src.slice(0, start) + next + src.slice(end));
  console.log(`placed brand ${slug}`);
} else {
  throw new Error(`unknown kind ${kind}`);
}
