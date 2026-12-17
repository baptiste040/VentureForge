// Quality gates. Each gate = mechanical checks (enforced here) + judgment criteria
// (assessed and written down by the Venture Manager, see methodology/quality-gates.md).
// A gate can only be recorded as passed when every mechanical check passes.
import fs from 'node:fs';
import path from 'node:path';
import { p, listFiles, readText, hasHeading, hasApproval, loadProject } from './core.mjs';
import { loadRegisters, lintEvidence, lintHypotheses, lintScorecard, lintExperiments } from './schema.mjs';

const check = (name, ok, detail = '') => ({ name, ok: Boolean(ok), detail });

function anyFile(slug, dir, pred = () => true) {
  return listFiles(p(slug, dir)).some((f) => pred(readText(f)));
}

export const GATES = {
  research: {
    judgment: [
      'Sources are accessible and credible for the claims they support.',
      'Important claims (market, competitors, pain) are supported by linked evidence.',
      'Contradictions are documented, not smoothed over.',
      'Uncertainties are acknowledged explicitly.',
    ],
    run(slug) {
      const r = loadRegisters(slug);
      const external = r.evidence.filter((e) => e.url || e.artifact);
      return [
        check('research/ has at least one report', listFiles(p(slug, 'research')).length > 0),
        check('competitors/ has at least one analysis', listFiles(p(slug, 'competitors')).length > 0),
        check('evidence register is valid', lintEvidence(slug, r.evidence).length === 0, lintEvidence(slug, r.evidence).join('; ')),
        check('at least 3 sourced evidence items', external.length >= 3, `${external.length} sourced`),
        check('a research report has a Contradictions section', anyFile(slug, 'research', (t) => hasHeading(t, /contradict/i))),
        check('a research report has an Uncertainties section', anyFile(slug, 'research', (t) => hasHeading(t, /uncertaint|unknown/i))),
      ];
    },
  },
  strategy: {
    judgment: [
      'Several genuinely different alternatives were considered.',
      'Trade-offs between them are explicit.',
      'The active investment thesis was applied, not just named.',
      'The Red Team review is substantive (specific, evidence-seeking), not boilerplate.',
    ],
    run(slug) {
      const r = loadRegisters(slug);
      const sc = lintScorecard(r.scorecard, r.evidence);
      const opps = r.scorecard.opportunities ?? [];
      return [
        check('scorecard has >= 2 opportunities', opps.length >= 2, `${opps.length} found`),
        check('scorecard is valid (scores explained, moat honest, 4 adversarial tests)', sc.length === 0, sc.join('; ')),
        check('investment-thesis/ has an application of the thesis', listFiles(p(slug, 'investment-thesis')).length > 0),
        check('moat-analysis/ has an analysis', listFiles(p(slug, 'moat-analysis')).length > 0),
        check('red-team/ report has Contradictory evidence + Adversarial tests sections',
          anyFile(slug, 'red-team', (t) => hasHeading(t, /contradictory evidence/i) && hasHeading(t, /adversarial tests/i))),
      ];
    },
  },
  validation: {
    judgment: [
      'Hypotheses are clearly separated from real evidence.',
      'Experiments target the riskiest, most decision-relevant uncertainties.',
      'Positive feedback is not counted as buying behaviour.',
    ],
    run(slug) {
      const r = loadRegisters(slug);
      const he = lintHypotheses(r.hypotheses, r.evidence);
      const xe = lintExperiments(r.experiments);
      const critical = r.hypotheses.filter((h) => h.critical);
      const openCritical = critical.filter((h) => ['open', 'supported', 'weakened'].includes(h.status));
      const covered = new Set(r.experiments.filter((x) => x.status !== 'cancelled').map((x) => x.hypothesis));
      const uncovered = openCritical.filter((h) => !covered.has(h.id)).map((h) => h.id);
      return [
        check('hypothesis register is valid', he.length === 0, he.join('; ')),
        check('at least one critical hypothesis is identified', critical.length > 0),
        check('experiment register is valid', xe.length === 0, xe.join('; ')),
        check('every unresolved critical hypothesis has an experiment', uncovered.length === 0, uncovered.length ? `uncovered: ${uncovered.join(', ')}` : ''),
      ];
    },
  },
  product: {
    judgment: [
      'Scope is the minimum useful solution for the target user.',
      'Every in-scope feature traces to the value proposition or evidence.',
    ],
    run(slug) {
      const spec = readText(p(slug, 'product', 'spec.md'));
      return [
        check('product/spec.md exists', spec.length > 0),
        check('spec has User journeys section', hasHeading(spec, /user journey/i)),
        check('spec has Scope section', hasHeading(spec, /^#+\s*(in[- ]?)?scope/i)),
        check('spec has Out of scope section', hasHeading(spec, /out of scope|non-goals/i)),
        check('spec has Success metrics section', hasHeading(spec, /success metric|metrics/i)),
        check('engineering/architecture.md exists', readText(p(slug, 'engineering', 'architecture.md')).length > 0),
        check('human approved the product spec (vf approve <slug> product-spec)', hasApproval(slug, 'product-spec')),
      ];
    },
  },
  engineering: {
    judgment: [
      'The approved scope is what was implemented (no silent additions or omissions).',
      'Core user journeys work end to end.',
    ],
    run(slug) {
      const proj = loadProject(slug);
      const impl = path.resolve(p(slug), proj.implementation_path || 'implementation');
      const results = readText(p(slug, 'tests', 'results.md'));
      const lim = readText(path.join(impl, 'LIMITATIONS.md')) || readText(p(slug, 'engineering', 'limitations.md'));
      return [
        check('human authorized the build (vf approve <slug> build)', hasApproval(slug, 'build')),
        check('implementation directory is not empty', fs.existsSync(impl) && fs.readdirSync(impl).filter((f) => !['.gitkeep', '_guide.md'].includes(f)).length > 0),
        check('tests/results.md records Command: and Result:', /Command:/i.test(results) && /Result:/i.test(results)),
        check('known limitations are documented', lim.trim().length > 0),
      ];
    },
  },
  launch: {
    judgment: [
      'The demo or deployment was actually exercised, not just described.',
      'Every product claim matches implemented, verified functionality; mocks are disclosed.',
    ],
    run(slug) {
      const t = readText(p(slug, 'reports', 'demo-readiness.md'));
      return [
        check('reports/demo-readiness.md exists', t.length > 0),
        check('it has a Claims vs reality section', hasHeading(t, /claim/i)),
        check('it has a Risks section', hasHeading(t, /risk/i)),
        check('it records what was tested', hasHeading(t, /test/i)),
      ];
    },
  },
  growth: {
    judgment: [
      'Metrics measure behaviour (usage, conversion, retention, revenue), not vanity.',
      'Strategy changes are traceable to evidence.',
    ],
    run(slug) {
      return [
        check('growth/metrics.md defines metrics', readText(p(slug, 'growth', 'metrics.md')).trim().length > 0),
        check('feedback/ has at least one recorded entry', listFiles(p(slug, 'feedback')).length > 0),
        check('strategy/history.md has at least one dated entry', /^## /m.test(readText(p(slug, 'strategy', 'history.md')))),
      ];
    },
  },
};

export function runGate(slug, gate) {
  const g = GATES[gate];
  if (!g) throw new Error(`Unknown gate "${gate}". Gates: ${Object.keys(GATES).join(', ')}`);
  const checks = g.run(slug);
  return { gate, passed: checks.every((c) => c.ok), checks, judgment: g.judgment };
}
