// Test helpers: every test runs against a throwaway copy of the harness (VF_ROOT).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function sandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-test-'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(root, 'templates'), { recursive: true });
  fs.cpSync(path.join(REPO, 'benchmarks', 'tasks'), path.join(root, 'benchmarks', 'tasks'), { recursive: true });
  fs.mkdirSync(path.join(root, 'projects'));
  const env = { ...process.env, VF_ROOT: root, CLAUDE_PROJECT_DIR: root };
  const run = (script, args, input) => {
    const r = spawnSync(process.execPath, [path.join(REPO, 'scripts', script), ...args], { env, input, encoding: 'utf8', cwd: root });
    return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
  };
  return {
    root,
    vf: (...args) => run('vf.mjs', args),
    bench: (...args) => run('bench.mjs', args),
    hook: (payload) => {
      const r = run(path.join('hooks', 'guard.mjs'), [], JSON.stringify(payload));
      return r.out.trim() ? JSON.parse(r.out).hookSpecificOutput : { permissionDecision: 'allow' };
    },
    file: (rel, content) => {
      const f = path.join(root, rel);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
    },
    read: (rel) => fs.readFileSync(path.join(root, rel), 'utf8'),
    json: (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')),
    cleanup: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}

// A complete, internally consistent SYNTHETIC opportunity record used to exercise the gates.
// It is test data, not research: names and URLs are placeholders on example.com.
export function score(rating, evidence = ['E1']) {
  return { rating, explanation: 'synthetic test explanation', evidence, assumptions: ['a'], confidence: 'low', missing: ['m'] };
}

export function opportunity(id, risks = []) {
  return {
    id,
    name: `Synthetic opportunity ${id}`,
    scores: {
      business: score('medium'), fundraising: score('low'), hackathon: { rating: 'not-applicable' },
      execution: score('high'), defensibility: score('low', []),
    },
    critical_risks: risks,
    moat: { initial_differentiation: 'faster for niche X', defensibility_potential: 'workflow integration', demonstrated_moat: 'none' },
    adversarial_tests: { copycat: 'weeks', incumbent: 'survives as niche', distribution: 'communities', compounding: 'integrations' },
  };
}

export const EVIDENCE = [
  { id: 'E1', claim: 'Competitor A charges 30 EUR/month', type: 'market-research', source: 'pricing page', url: 'https://example.com/a', confidence: 'high', supports: ['H1'], contradicts: [] },
  { id: 'E2', claim: 'Users complain about manual step', type: 'public-feedback', source: 'forum', url: 'https://example.com/f', confidence: 'medium', supports: ['H1'], contradicts: [] },
  { id: 'E3', claim: 'Free alternative exists', type: 'market-research', source: 'site', url: 'https://example.com/b', confidence: 'medium', supports: [], contradicts: ['H1'] },
];

export const RESEARCH_MD = '# Market\n\nFindings (E1, E2).\n\n## Contradictions\nE3 cuts against H1.\n\n## Uncertainties\nPrice ceiling unknown.\n';
export const RED_TEAM_MD = '# Red team O1\n\n## Strongest case against\nx\n\n## Contradictory evidence\nE3\n\n## Adversarial tests\nall four\n\n## Kill criteria\nk\n';
export const SPEC_MD = '# Spec\n\n## Problem\np\n\n## User journeys\nj\n\n## Scope\ns\n\n## Out of scope\no\n\n## Success metrics\nm\n';
