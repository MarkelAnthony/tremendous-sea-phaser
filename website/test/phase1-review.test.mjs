import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('production uses approved controllers, not review entries', () => {
  for (const path of ['src/main.ts', 'src/gameplay/startSea.ts', 'src/gameplay/SeaCaptainArt.ts']) {
    assert.doesNotMatch(read(path), /contactReview|Phase1Branch|BaselineBranch/);
  }
  assert.match(read('src/gameplay/startSea.ts'), /approvedCombat\/install/);
});

test('Baseline special clock adapter is review-only and preserves immediate resolver', () => {
  assert.match(read('src/gameplay/contactReview/baseline.ts'), /import "\.\/BaselineBranch"/);
  const adapter = read('src/gameplay/contactReview/BaselineBranch.ts');
  for (const name of ['Haymaker', 'Megaton', 'Eviscerate', 'Fury', 'Wraithfire']) assert.match(adapter, new RegExp('play(?:Branch)?' + name));
  assert.doesNotMatch(adapter, /resolveCardEffects|onContact|timeScale\s*=/);
  assert.match(read('src/gameplay/contactReview/baseline.ts'), /phase1-baseline-ui\.js/);
});

test('Comparison synchronizes setup before playing either panel', () => {
  const comparison = read('public/phase1-comparison.html');
  assert.match(comparison, /w\.setupPhase1\(captain,stance,card,block\)/);
  assert.match(comparison, /requestAnimationFrame/);
  assert.match(comparison, /16,368/);
});

test('Contact log reports scaled animation milliseconds', () => {
  const controls = read('public/reviews/phase1-controls.js');
  assert.match(controls, /playbackMs\+=\(now-previousSceneMs\)\*reviewClockScene\.time\.timeScale/);
  assert.match(controls, /ms:Math\.round\(playbackMs\)/);
});
