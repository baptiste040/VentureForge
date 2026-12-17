// End-to-end lifecycle of a venture-studio project through the harness mechanics:
// init -> research gate -> strategy gate -> recommendation rules -> validation ->
// product gate + human approvals -> build guard -> engineering/launch/growth gates -> resume.
// Uses synthetic data (see helpers.mjs); it tests the harness, not a business.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sandbox, EVIDENCE, opportunity, RESEARCH_MD, RED_TEAM_MD, SPEC_MD } from './helpers.mjs';

test('venture-studio lifecycle enforces evidence, gates and human approval', () => {
  const s = sandbox();
  const P = 'projects/acme';
  try {
    // init
    let r = s.vf('init', 'acme', '--mode', 'venture-studio', '--profile', 'yc-style,profitable-saas', '--title', 'Acme');
    assert.equal(r.code, 0, r.out);
    const st = JSON.parse(s.vf('status', '--json').out);
    assert.equal(st.stage, 'discovery');
    assert.deepEqual(st.profiles, ['yc-style', 'profitable-saas']);

    // research gate fails on empty workspace, cannot be recorded
    assert.equal(s.vf('gate', 'research').code, 1);
    r = s.vf('gate', 'research', '--record', '--note', 'x'.repeat(50));
    assert.notEqual(r.code, 0);
    assert.match(r.out, /Not recorded/);

    // fill research
    s.file(`${P}/evidence/evidence.json`, EVIDENCE);
    s.file(`${P}/research/market.md`, RESEARCH_MD);
    s.file(`${P}/competitors/landscape.md`, '# Landscape\nCompetitor A (E1)\n');
    assert.equal(s.vf('gate', 'research').code, 0);
    r = s.vf('gate', 'research', '--record', '--note', 'short');
    assert.match(r.out, />= 40 chars/);
    r = s.vf('gate', 'research', '--record', '--note', 'Sources open; key claims E1-E2 supported; E3 contradiction kept; price ceiling unknown.');
    assert.equal(r.code, 0, r.out);

    // strategy: one opportunity is not enough
    s.file(`${P}/opportunities/scorecard.json`, { opportunities: [opportunity('O1')] });
    s.file(`${P}/investment-thesis/thesis-application.md`, '# Thesis\n');
    s.file(`${P}/moat-analysis/O1.md`, '# Moat\n');
    s.file(`${P}/red-team/O1.md`, RED_TEAM_MD);
    assert.match(s.vf('gate', 'strategy').out, /\[ \] scorecard has >= 2 opportunities/);

    // two opportunities, O1 with an open critical risk
    const risk = { risk: 'Free incumbent feature', status: 'open' };
    s.file(`${P}/opportunities/scorecard.json`, { opportunities: [opportunity('O1', [risk]), opportunity('O2')] });
    assert.equal(s.vf('gate', 'strategy').code, 0);

    // recommendation rules
    r = s.vf('recommend', 'PROTOTYPE', '--opportunity', 'O1', '--rationale', 'r');
    assert.match(r.out, /requires the strategy gate/);
    s.vf('gate', 'strategy', '--record', '--note', 'Two distinct wedges compared; thesis applied per profile; red team specific.');
    r = s.vf('recommend', 'BUILD MVP', '--opportunity', 'O1', '--rationale', 'r');
    assert.match(r.out, /unresolved critical risks — Free incumbent feature/);
    risk.status = 'mitigated';
    s.file(`${P}/opportunities/scorecard.json`, { opportunities: [opportunity('O1', [risk]), opportunity('O2')] });
    s.file(`${P}/strategy/hypotheses.json`, [{ id: 'H1', statement: 'Firms pay 30 EUR', critical: true, status: 'supported', evidence: ['E1'], validation_level: 1 }]);
    r = s.vf('recommend', 'BUILD MVP', '--opportunity', 'O1', '--rationale', 'r');
    assert.match(r.out, /requires every critical hypothesis validated at level >= 2/);
    r = s.vf('recommend', 'VALIDATE', '--opportunity', 'O1', '--rationale', 'Critical WTP hypothesis only at desk-research level');
    assert.equal(r.code, 0, r.out);

    // validation gate: critical hypothesis needs an experiment
    assert.match(s.vf('gate', 'validation').out, /uncovered: H1/);
    s.file(`${P}/validation/experiments.json`, [{
      id: 'X1', hypothesis: 'H1', level: 3, audience: 'a', method: 'pricing page', cost: '0', duration: '2w',
      success_criteria: '>=5 preorders', limitations: 'l', decision_implications: 'd', status: 'planned',
    }]);
    assert.equal(s.vf('gate', 'validation').code, 0);

    // build is conditional: stage and writes are blocked
    assert.match(s.vf('stage', 'build').out, /Cannot enter build/);
    const write = { tool_name: 'Write', tool_input: { file_path: `${s.root}/${P}/implementation/app.js`, content: 'console.log(1)' } };
    assert.equal(s.hook(write).permissionDecision, 'deny');

    // product gate requires spec + architecture + human approval
    s.file(`${P}/product/spec.md`, SPEC_MD);
    s.file(`${P}/engineering/architecture.md`, '# Architecture\n');
    assert.match(s.vf('gate', 'product').out, /\[ \] human approved the product spec/);
    s.vf('approve', 'product-spec', 'spec v1');
    assert.equal(s.vf('gate', 'product').code, 0);
    s.vf('approve', 'build', 'MVP per spec v1');
    r = s.vf('stage', 'build');
    assert.equal(r.code, 0, r.out);
    assert.equal(s.hook(write).permissionDecision, 'allow');

    // engineering gate
    s.file(`${P}/implementation/app.js`, 'console.log(1)');
    assert.equal(s.vf('gate', 'engineering').code, 1);
    s.file(`${P}/tests/results.md`, '## 2026-12-17\nCommand: npm test\nResult: 4 passed\n');
    s.file(`${P}/implementation/LIMITATIONS.md`, 'Payments are mocked.');
    assert.equal(s.vf('gate', 'engineering').code, 0);

    // launch + growth gates
    s.file(`${P}/reports/demo-readiness.md`, '## What was tested\nx\n## Claims vs reality\ny\n## Risks\nz\n');
    assert.equal(s.vf('gate', 'launch').code, 0);
    assert.equal(s.vf('gate', 'growth').code, 1);
    s.file(`${P}/growth/metrics.md`, 'activation');
    s.file(`${P}/feedback/2027-01-10-call.md`, 'raw');
    s.file(`${P}/strategy/history.md`, '# Strategy history\n\n## 2027-01-12 — Narrow segment\nTrigger: E9\n');
    assert.equal(s.vf('gate', 'growth').code, 0);

    // decisions, checkpoints (git), resume
    assert.equal(s.vf('decide', 'Validate before building', '--rationale', 'H1 at level 1').code, 0);
    assert.match(s.read(`${P}/decisions/decisions.md`), /## D1 — Validate before building/);
    assert.match(s.vf('checkpoint', 'after gates').out, /Checkpoint committed/);
    const status = JSON.parse(s.vf('status', '--json').out);
    assert.equal(status.recommendation.outcome, 'VALIDATE');
    assert.equal(status.gates.research, 'passed');
    assert.equal(status.stage, 'build');
    assert.equal(status.lint_problems, 0);

    // revoking build approval re-locks the implementation directory
    const ap = s.json(`${P}/state/approvals.json`);
    s.vf('revoke', ap.find((a) => a.kind === 'build').id);
    assert.equal(s.hook(write).permissionDecision, 'deny');
  } finally { s.cleanup(); }
});

test('projects are isolated and slugs validated', () => {
  const s = sandbox();
  try {
    assert.equal(s.vf('init', 'one', '--mode', 'hackathon', '--no-git').code, 0);
    assert.equal(s.vf('init', 'two', '--mode', 'venture-studio', '--no-git').code, 0);
    assert.match(s.vf('init', '../evil', '--mode', 'hackathon').out, /Invalid project slug/);
    assert.match(s.vf('init', 'xyz', '--mode', 'nope').out, /--mode must be/);
    s.file('projects/one/evidence/evidence.json', EVIDENCE);
    assert.equal(JSON.parse(s.vf('status', 'two', '--json').out).counts.evidence, 0);
    assert.equal(JSON.parse(s.vf('status', 'one', '--json').out).profiles[0], 'hackathon');
    s.vf('use', 'one');
    assert.equal(JSON.parse(s.vf('status', '--json').out).slug, 'one');
  } finally { s.cleanup(); }
});
