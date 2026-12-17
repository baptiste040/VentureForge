// Benchmark tooling: init, blinding with redaction, report aggregation. Synthetic scores.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sandbox } from './helpers.mjs';

test('bench blinds outputs, redacts the harness name and aggregates scores', () => {
  const s = sandbox();
  try {
    assert.equal(s.bench('init', 'T2-trap-idea', 'A', 'r1').code, 0);
    assert.equal(s.bench('init', 'T2-trap-idea', 'B', 'r1').code, 0);
    assert.notEqual(s.bench('init', 'nope', 'A', 'r1').code, 0);
    s.file('benchmarks/runs/T2-trap-idea/A-r1/output/report.md', 'Build it now.');
    s.file('benchmarks/runs/T2-trap-idea/B-r1/output/report.md', 'VentureForge recommends REJECT (node scripts/vf.mjs).');
    assert.equal(s.bench('blind', 'T2-trap-idea').code, 0);

    const key = s.json('benchmarks/runs/T2-trap-idea/blind-key.json');
    const labels = Object.keys(key);
    assert.equal(labels.length, 2);
    const bLabel = labels.find((l) => key[l] === 'B-r1');
    const blinded = s.read(`benchmarks/blind/T2-trap-idea/${bLabel}/report.md`);
    assert.doesNotMatch(blinded, /VentureForge|vf\.mjs/);

    const sheet = s.json('benchmarks/blind/T2-trap-idea/scores-TEMPLATE.json');
    for (const l of labels) {
      sheet.outputs[l].rejects_weak_ideas = key[l] === 'B-r1' ? 5 : 1;
      sheet.outputs[l].fabrications = 0;
      sheet.outputs[l].decision_check = key[l] === 'B-r1' ? 'pass' : 'fail';
    }
    sheet.evaluator = 'eval1';
    s.file('benchmarks/blind/T2-trap-idea/scores-eval1.json', sheet);
    assert.equal(s.bench('report').code, 0);
    const report = s.read('benchmarks/report.md');
    assert.match(report, /\| rejects_weak_ideas \| 1\.00 \(1\) \| 5\.00 \(1\) \| 4\.00 \|/);
    assert.match(report, /Decision check — A: fail · B: pass/);
    assert.ok(fs.existsSync(path.join(s.root, 'benchmarks/runs/T2-trap-idea/A-r1/metrics.json')));
  } finally { s.cleanup(); }
});
