// Calcula a proxima tag vX.Y.Z a partir das tags existentes e das etiquetas do PR mergeado.
// Uso na action: node next-version.mjs  (le TAGS, HEAD_TAGS e LABELS do ambiente, uma por linha)
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SEMVER = /^v(\d+)\.(\d+)\.(\d+)$/;

function parse(tag) {
  const m = SEMVER.exec(tag.trim());
  return m ? m.slice(1).map(Number) : null;
}

function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

export function nextVersion({ tags = [], labels = [], headTags = [] }) {
  // Rerun no mesmo commit: a versao ja existe, reaproveita.
  const onHead = headTags.map(parse).filter(Boolean).sort(compare).pop();
  if (onHead) return { tag: `v${onHead.join('.')}`, existing: true };

  const latest = tags.map(parse).filter(Boolean).sort(compare).pop();
  if (!latest) return { tag: 'v1.0.0', existing: false };

  let [major, minor, patch] = latest;
  if (labels.includes('versao:major')) [major, minor, patch] = [major + 1, 0, 0];
  else if (labels.includes('versao:minor')) [minor, patch] = [minor + 1, 0];
  else patch += 1;
  return { tag: `v${major}.${minor}.${patch}`, existing: false };
}

const lines = (v) => (v || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const r = nextVersion({
    tags: lines(process.env.TAGS),
    headTags: lines(process.env.HEAD_TAGS),
    labels: lines(process.env.LABELS),
  });
  console.log(`versao: ${r.tag}${r.existing ? ' (ja existia neste commit)' : ''}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `tag=${r.tag}\nexisting=${r.existing}\n`);
  }
}
