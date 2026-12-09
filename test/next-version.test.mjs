import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextVersion } from '../.github/actions/next-version/next-version.mjs';

// Cenario 9 / AC5: versao calculada pela etiqueta do PR
test('repo sem tag comeca em v1.0.0', () => {
  assert.equal(nextVersion({ tags: [], labels: [] }).tag, 'v1.0.0');
});

test('sem etiqueta soma patch sobre a maior tag', () => {
  assert.equal(nextVersion({ tags: ['v1.4.2', 'v1.4.3', 'v1.3.9'], labels: [] }).tag, 'v1.4.4');
});

test('versao:minor zera o patch', () => {
  assert.equal(nextVersion({ tags: ['v1.4.3'], labels: ['versao:minor'] }).tag, 'v1.5.0');
});

test('versao:major zera minor e patch', () => {
  assert.equal(nextVersion({ tags: ['v1.4.3'], labels: ['versao:major', 'versao:minor'] }).tag, 'v2.0.0');
});

test('compara numerico, nao alfabetico (v1.10.0 > v1.9.0)', () => {
  assert.equal(nextVersion({ tags: ['v1.9.0', 'v1.10.0'], labels: [] }).tag, 'v1.10.1');
});

test('ignora tags fora do padrao vX.Y.Z (controller-v1.13.0, v2.7.43-beta, latest)', () => {
  assert.equal(
    nextVersion({ tags: ['controller-v9.0.0', 'v3.0.0-beta', 'latest', 'v1.2.0'], labels: [] }).tag,
    'v1.2.1',
  );
});

// Adversarial: rerun do job no mesmo commit nao pode criar outra versao
test('commit que ja tem tag vX.Y.Z reaproveita a tag', () => {
  const r = nextVersion({ tags: ['v1.4.3', 'v1.4.4'], labels: ['versao:major'], headTags: ['v1.4.4'] });
  assert.equal(r.tag, 'v1.4.4');
  assert.equal(r.existing, true);
});

test('commit sem tag no HEAD gera tag nova (contra-prova)', () => {
  const r = nextVersion({ tags: ['v1.4.3'], labels: [], headTags: ['controller-v1.0.0'] });
  assert.equal(r.tag, 'v1.4.4');
  assert.equal(r.existing, false);
});
