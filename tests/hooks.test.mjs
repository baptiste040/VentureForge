// PreToolUse guard and SessionStart hook.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { sandbox, REPO } from './helpers.mjs';

const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });

test('guard protects approvals, state and secrets', () => {
  const s = sandbox();
  try {
    s.vf('init', 'acme', '--mode', 'venture-studio', '--no-git');
    const w = (rel, content = 'x') => s.hook({ tool_name: 'Write', tool_input: { file_path: path.join(s.root, rel), content } }).permissionDecision;
    assert.equal(w('projects/acme/state/approvals.json', '[]'), 'deny');
    assert.equal(w('projects/acme/state/project.json', '{}'), 'deny');
    assert.equal(w('projects/acme/research/market.md'), 'allow');
    assert.equal(w('projects/acme/implementation/_guide.md'), 'allow');
    assert.equal(w('projects/acme/implementation/src/x.ts'), 'deny');
    assert.equal(w('projects/acme/research/notes.md', 'key = sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123'), 'deny');
    assert.equal(w('projects/acme/research/notes.md', 'AKIAABCDEFGHIJKLMNOP'), 'deny');
    assert.equal(w('projects/acme/.env', 'ANTHROPIC_API_KEY=sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123'), 'allow');
    const edit = s.hook({ tool_name: 'Edit', tool_input: { file_path: path.join(s.root, 'projects/acme/state/approvals.json'), old_string: '[]', new_string: '[{}]' } });
    assert.equal(edit.permissionDecision, 'deny');
  } finally { s.cleanup(); }
});

test('guard asks the human for approvals and external actions', () => {
  const s = sandbox();
  try {
    const d = (cmd) => s.hook(bash(cmd)).permissionDecision;
    assert.equal(d('node scripts/vf.mjs approve build "MVP"'), 'ask');
    assert.equal(d('node scripts/vf.mjs revoke A1'), 'ask');
    assert.equal(d('echo [] > projects/acme/state/approvals.json'), 'deny');
    assert.equal(d('cat projects/acme/state/approvals.json'), 'allow');
    assert.equal(d('git push origin main'), 'ask');
    assert.equal(d('npm publish'), 'ask');
    assert.equal(d('vercel deploy --prod'), 'ask');
    assert.equal(d('gh pr create --fill'), 'ask');
    assert.equal(d('curl -X POST https://api.example.com/send -d x'), 'ask');
    assert.equal(d('rm -rf src'), 'ask');
    assert.equal(d('rm -rf node_modules'), 'allow');
    assert.equal(d('node scripts/vf.mjs status'), 'allow');
    assert.equal(d('npm test'), 'allow');
    assert.equal(d('git commit -m "x"'), 'allow');
    assert.equal(s.hook({ tool_name: 'mcp__claude_ai_Gmail__send_message', tool_input: {} }).permissionDecision, 'ask');
    assert.equal(s.hook({ tool_name: 'mcp__claude_ai_Gmail__search_threads', tool_input: {} }).permissionDecision, 'allow');
    assert.equal(s.hook({ tool_name: 'Read', tool_input: { file_path: 'x' } }).permissionDecision, 'allow');
  } finally { s.cleanup(); }
});

test('session-start hook injects active project state', () => {
  const s = sandbox();
  try {
    const run = () => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'hooks', 'session-start.mjs')], { env: { ...process.env, VF_ROOT: s.root }, encoding: 'utf8' }).stdout;
    assert.match(run(), /No projects yet/);
    s.vf('init', 'acme', '--mode', 'hackathon', '--no-git');
    const out = run();
    assert.match(out, /\* acme/);
    assert.match(out, /Active project state \(from disk/);
    assert.match(out, /stage intake/);
  } finally { s.cleanup(); }
});
