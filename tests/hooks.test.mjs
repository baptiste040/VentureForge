// PreToolUse guard and SessionStart hook.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { sandbox, REPO } from './helpers.mjs';

const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
// Synthetic, non-functional key shape, assembled at runtime so this file itself passes the guard.
const FAKE_KEY = ['sk', 'ant', 'api03', 'abcdefghijklmnopqrstuvwxyz0123'].join('-');

test('guard protects CLI-owned files and secrets', () => {
  const s = sandbox();
  try {
    const w = (rel, content = 'x') => s.hook({ tool_name: 'Write', tool_input: { file_path: path.join(s.root, rel), content } }).permissionDecision;
    assert.equal(w('runs/civic/state.json', '{}'), 'deny');
    assert.equal(w('runs/civic/tests/I1-T1/test.json', '{}'), 'deny');
    assert.equal(w('runs/civic/tests/I1-T1/probe.mjs'), 'allow');
    assert.equal(w('runs/civic/ideas/I1.json', '{}'), 'allow');
    assert.equal(w('runs/civic/attack/I1.md'), 'allow');
    assert.equal(w('runs/civic/attack/I1.md', `key = ${FAKE_KEY}`), 'deny');
    assert.equal(w('runs/civic/tests/I1-T1/.env', `ANTHROPIC_API_KEY=${FAKE_KEY}`), 'allow');
    const edit = s.hook({ tool_name: 'Edit', tool_input: { file_path: path.join(s.root, 'runs/civic/tests/I1-T1/test.json'), old_string: 'a', new_string: 'b' } });
    assert.equal(edit.permissionDecision, 'deny');
    const d = (cmd) => s.hook(bash(cmd)).permissionDecision;
    assert.equal(d('echo {} > runs/civic/tests/I1-T1/test.json'), 'deny');
    assert.equal(d('sed -i s/a/b/ runs/civic/state.json'), 'deny');
    assert.equal(d('cat runs/civic/state.json'), 'allow');
    // reading is allowed even when the command contains ">" elsewhere
    assert.equal(d(`node -e "const t=require('./runs/civic/tests/I1-T1/test.json');console.log(t.id+' => '+t.outcome)"`), 'allow');
    assert.equal(d('cat runs/civic/tests/I1-T1/test.json > /dev/null'), 'allow');
    assert.equal(d('cp other.json runs/civic/tests/I1-T1/test.json'), 'deny');
  } finally { s.cleanup(); }
});

test('guard asks the human before external or irreversible actions', () => {
  const s = sandbox();
  try {
    const d = (cmd) => s.hook(bash(cmd)).permissionDecision;
    assert.equal(d('git push origin main'), 'ask');
    assert.equal(d('npm publish'), 'ask');
    assert.equal(d('vercel deploy --prod'), 'ask');
    assert.equal(d('curl -X POST https://api.example.com/send -d x'), 'ask');
    assert.equal(d('rm -rf src'), 'ask');
    assert.equal(d('rm -rf node_modules'), 'allow');
    assert.equal(d('node scripts/vf.mjs status'), 'allow');
    assert.equal(d('curl -s https://example.com/data.csv -o tests/I1-T1/data.csv'), 'allow');
    assert.equal(s.hook({ tool_name: 'mcp__claude_ai_Gmail__send_message', tool_input: {} }).permissionDecision, 'ask');
    assert.equal(s.hook({ tool_name: 'mcp__claude_ai_Gmail__search_threads', tool_input: {} }).permissionDecision, 'allow');
  } finally { s.cleanup(); }
});

test('session-start hook injects the active run', () => {
  const s = sandbox();
  try {
    const run = () => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'hooks', 'session-start.mjs')], { env: { ...process.env, VF_ROOT: s.root }, encoding: 'utf8' }).stdout;
    assert.match(run(), /No runs yet/);
    s.vf('init', 'civic', '--title', 'Civic');
    const out = run();
    assert.match(out, /\* civic/);
    assert.match(out, /Active run \(from disk/);
    assert.match(out, /criteria: 0 \(NOT locked\)/);
  } finally { s.cleanup(); }
});
