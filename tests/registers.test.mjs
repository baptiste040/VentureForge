// Honesty rules encoded in the register linter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sandbox, EVIDENCE, opportunity } from './helpers.mjs';

test('lint rejects fake validation, unsourced research and unexplained scores', () => {
  const s = sandbox();
  try {
    s.vf('init', 'acme', '--mode', 'venture-studio', '--no-git');
    s.file('projects/acme/evidence/evidence.json', [
      ...EVIDENCE,
      { id: 'E4', claim: 'Market is big', type: 'market-research', source: 'blog', confidence: 'low' },
      { id: 'E5', claim: '8/10 interviewees want it', type: 'verified-customer', source: 'interviews', confidence: 'high' },
    ]);
    s.file('projects/acme/strategy/hypotheses.json', [
      { id: 'H1', statement: 'They will pay', critical: true, status: 'validated', evidence: ['E1', 'E2'], validation_level: 1 },
      { id: 'H2', statement: 'x', critical: false, status: 'open', evidence: ['E1'], validation_level: 3 },
    ]);
    const bad = opportunity('O1');
    bad.scores.business = { rating: 'very-high', explanation: 'trust me', evidence: [], assumptions: [], confidence: 'high', missing: [] };
    bad.moat.demonstrated_moat = { claim: 'network effects', evidence: ['E1'] };
    delete bad.adversarial_tests.incumbent;
    s.file('projects/acme/opportunities/scorecard.json', { opportunities: [bad] });
    s.file('projects/acme/validation/experiments.json', [{ id: 'X1', hypothesis: 'H1', level: 1, status: 'done' }]);

    const r = s.vf('lint', 'acme');
    assert.equal(r.code, 1);
    assert.match(r.out, /E4: market-research needs a url or an artifact/);
    assert.match(r.out, /E5: verified-customer needs an artifact/);
    assert.match(r.out, /H1: "validated" requires real-world evidence/);
    assert.match(r.out, /H2: validation_level 3 exceeds what its evidence supports \(1\)/);
    assert.match(r.out, /very-high rating with zero linked evidence/);
    assert.match(r.out, /demonstrated_moat must be "none"/);
    assert.match(r.out, /adversarial_tests.incumbent missing/);
    assert.match(r.out, /level must be 2, 3 or 4/);
    assert.match(r.out, /done experiments need a result/);
  } finally { s.cleanup(); }
});

test('real-world evidence with a human-supplied artifact supports validation', () => {
  const s = sandbox();
  try {
    s.vf('init', 'acme', '--mode', 'venture-studio', '--no-git');
    s.file('projects/acme/evidence/interviews-2026-12.md', 'raw notes supplied by the founder');
    s.file('projects/acme/evidence/evidence.json', [
      ...EVIDENCE,
      { id: 'E4', claim: '6/10 firms spend >4h/month on it', type: 'verified-customer', source: 'founder interviews', artifact: 'evidence/interviews-2026-12.md', confidence: 'medium' },
    ]);
    s.file('projects/acme/strategy/hypotheses.json', [
      { id: 'H1', statement: 'Pain is frequent', critical: true, status: 'validated', evidence: ['E4'], validation_level: 2 },
    ]);
    const r = s.vf('lint', 'acme');
    assert.equal(r.code, 0, r.out);
  } finally { s.cleanup(); }
});
