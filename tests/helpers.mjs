// Test helpers: every test runs against a throwaway root (VF_ROOT). All data is synthetic
// (example.com): it is test material, not research.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function sandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-test-'));
  const env = { ...process.env, VF_ROOT: root, CLAUDE_PROJECT_DIR: root };
  const run = (script, args, input) => {
    const r = spawnSync(process.execPath, [path.join(REPO, 'scripts', script), ...args], { env, input, encoding: 'utf8', cwd: root });
    return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
  };
  const s = {
    root,
    vf: (...args) => run('vf.mjs', args),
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
    edit: (rel, fn) => { const d = s.json(rel); fn(d); s.file(rel, d); },
    cleanup: () => fs.rmSync(root, { recursive: true, force: true }),
  };
  return s;
}

export const CRITERIA = [
  { id: 'C1', text: 'Helps residents deal with local administration', kind: 'must', source: '"AI that helps residents"' },
  { id: 'C2', text: 'Original compared with what judges see', kind: 'want', source: 'judging: originality 20%' },
];

// Problems come before ideas (schema 6): P1 is voiced by users, P2 is already paid for.
export const PROBLEMS = [
  { title: 'Permits stuck', who: 'Residents who filed a building permit', problem: 'Residents describe months of waiting', level: 2, evidence: [{ id: 'E1', claim: 'I waited 7 months', type: 'user-voice', source: 'forum', url: 'https://example.com/E1', read: 'full' }] },
  { title: 'Permit files redone', who: 'Small architecture offices', problem: 'Files come back incomplete and are redone by hand', workaround: 'They pay a freelancer 300 euros per file', level: 3, evidence: [{ id: 'E1', claim: 'Freelancer price list with client reviews', type: 'spend', source: 'marketplace', url: 'https://example.com/S1', read: 'full' }] },
];

export const IDEAS = [
  { problem_id: 'P1', title: 'Permit tracker', pitch: 'Residents who filed a building permit cannot see where it is stuck; show the step and the delay.', angle: 'pains', card: { form: 'saas', first_version: 'A page that reads the permit portal of one town', customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
  { problem_id: 'P1', title: 'Form explainer', pitch: 'Residents do not understand municipal forms; explain each field in plain language.', angle: 'obvious', card: { form: 'saas', first_version: 'A page that reads the permit portal of one town', customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
  { problem_id: 'P1', title: 'Crypto for dogs', pitch: 'Dog owners who want a token for their pet; mint a coin per dog and trade it.', angle: 'tech', card: { form: 'saas', first_version: 'A page that reads the permit portal of one town', customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
  { problem_id: 'P1', title: 'Permit status tracker', pitch: 'Show residents the current step of their building permit application and expected delay.', angle: 'workflows', card: { form: 'saas', first_version: 'A page that reads the permit portal of one town', customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
];

// A run with locked criteria and the four synthetic ideas imported as I1..I4.
// schema 5 reproduces a run created before problems and moat existed.
export function seeded(schema = 6) {
  const s = sandbox();
  s.vf('init', 'civic', '--title', 'CivicAI weekend');
  if (schema !== 6) s.edit('runs/civic/state.json', (x) => { x.schema = schema; });
  s.file('runs/civic/brief.md', 'AI that helps residents deal with local public administration.');
  s.file('runs/civic/criteria.json', CRITERIA);
  s.vf('criteria', 'lock');
  if (schema >= 6) {
    s.file('runs/civic/inbox/problems.json', PROBLEMS);
    s.vf('problems', 'import', path.join(s.root, 'runs/civic/inbox/problems.json'));
  }
  s.file('runs/civic/inbox/all.json', IDEAS);
  s.vf('ideas', 'import', path.join(s.root, 'runs/civic/inbox/all.json'));
  return s;
}

export const SRC = (id, extra = {}) => ({ id, claim: 'synthetic claim', type: 'source', source: 'example', url: `https://example.com/${id}`, read: 'full', confidence: 'medium', ...extra });

export const MOAT = { verdict: 'pass', level: 2, note: 'Delay history per town builds up with each file', kind: 'data', asset: 'Real processing times per town and per step', owner: 'Nobody publishes them today', access: 'built', path: 'Each tracked file adds a timing; ten towns are enough to start', evidence: ['E9'] };

export function passScreen(s, id) {
  s.edit(`runs/civic/ideas/${id}.json`, (i) => {
    if (!i.evidence.some((e) => e.id === 'E1')) i.evidence.push(SRC('E1', { type: 'user-voice' }));
    i.evidence.push(SRC('E9', { read: 'snippet' }));
    i.screen.moat = { ...MOAT };
    i.screen.exists = { verdict: 'pass', note: 'Two tools found, neither shows the step', queries: ['permit tracking app', 'suivi permis de construire'], evidence: [] };
    i.screen.user = { verdict: 'pass', note: 'Forum thread of residents waiting', evidence: ['E1'] };
    i.screen.fit = { verdict: 'pass', note: 'Direct resident use', criteria: ['C1'] };
    i.screen.tension = { verdict: 'pass', level: 2, note: 'Residents describe months of waiting', queries: [], evidence: ['E1'] };
    i.market = { level: 0, note: 'Searched investor requests and recent launches: nothing specific', evidence: [] };
    i.card.payer = 'The town hall, on its digital services budget';
    i.screen.venture = { verdict: 'pass', note: 'Could serve every municipality, not a feature of one product', evidence: [] };
    i.potential = { level: 2, note: 'Every resident filing a permit; thousands of municipalities' };
  });
}

export const ATTACK_MD = '# Attack\n\n## Strongest case against\nx\n\n## Contradicting evidence\nE2\n\n## Technology direction\nd\n\n## Moat\nm\n\n## Proposed tests\nt\n';

export function passAttack(s, id) {
  s.file(`runs/civic/attack/${id}.md`, ATTACK_MD);
  s.edit(`runs/civic/ideas/${id}.json`, (i) => {
    i.attack = { verdict: 'survives', strongest_against: 'Municipal back-office data is not exposed, so the status cannot be read at all.' };
  });
}
