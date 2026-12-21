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

export const IDEAS = [
  { title: 'Permit tracker', pitch: 'Residents who filed a building permit cannot see where it is stuck; show the step and the delay.', angle: 'pains', card: { customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
  { title: 'Form explainer', pitch: 'Residents do not understand municipal forms; explain each field in plain language.', angle: 'obvious', card: { customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
  { title: 'Crypto for dogs', pitch: 'Dog owners who want a token for their pet; mint a coin per dog and trade it.', angle: 'tech', card: { customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
  { title: 'Permit status tracker', pitch: 'Show residents the current step of their building permit application and expected delay.', angle: 'workflows', card: { customer: 'Residents who filed a building permit', problem: 'They cannot see where their file is stuck', product: 'A page showing the current step and delay', vision: 'Every administrative file becomes trackable like a parcel' } },
];

// A run with locked criteria and the four synthetic ideas imported as I1..I4.
export function seeded() {
  const s = sandbox();
  s.vf('init', 'civic', '--title', 'CivicAI weekend');
  s.file('runs/civic/brief.md', 'AI that helps residents deal with local public administration.');
  s.file('runs/civic/criteria.json', CRITERIA);
  s.vf('criteria', 'lock');
  s.file('runs/civic/inbox/all.json', IDEAS);
  s.vf('ideas', 'import', path.join(s.root, 'runs/civic/inbox/all.json'));
  return s;
}

export const SRC = (id, extra = {}) => ({ id, claim: 'synthetic claim', type: 'source', source: 'example', url: `https://example.com/${id}`, read: 'full', confidence: 'medium', ...extra });

export function passScreen(s, id) {
  s.edit(`runs/civic/ideas/${id}.json`, (i) => {
    i.evidence.push(SRC('E1', { type: 'user-voice' }));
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

export const ATTACK_MD = '# Attack\n\n## Strongest case against\nx\n\n## Contradicting evidence\nE2\n\n## Technology direction\nd\n\n## Proposed tests\nt\n';

export function passAttack(s, id) {
  s.file(`runs/civic/attack/${id}.md`, ATTACK_MD);
  s.edit(`runs/civic/ideas/${id}.json`, (i) => {
    i.attack = { verdict: 'survives', strongest_against: 'Municipal back-office data is not exposed, so the status cannot be read at all.' };
  });
}
