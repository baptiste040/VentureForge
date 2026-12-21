#!/usr/bin/env node
// PreToolUse guard for VentureForge. Reads the hook payload on stdin and returns a
// permission decision. It is a guardrail that keeps the harness honest, not a security
// boundary: a determined user (or a model told to evade it) could work around it.
//
//  deny  - direct writes to a run's state.json or a test's test.json (use scripts/vf.mjs,
//          so criteria stay locked and kill criteria stay as written before the test)
//  deny  - content that looks like a secret (outside .env files)
//  ask   - external / irreversible actions: publish, deploy, push, send, spend, delete
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.env.CLAUDE_PROJECT_DIR || process.env.VF_ROOT || process.cwd());

const SECRET_PATTERNS = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, 'Anthropic API key'],
  [/\bsk-(proj-)?[A-Za-z0-9]{32,}/, 'OpenAI-style API key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/, 'GitHub token'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API key'],
  [/\b(sk|rk)_live_[A-Za-z0-9]{20,}/, 'Stripe live key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
];

const EXTERNAL_BASH = [
  [/\bgit\s+push\b/, 'pushes to a remote repository'],
  [/\bgit\s+reset\s+--hard\b|\bgit\s+clean\s+-[a-z]*f/, 'discards work irreversibly'],
  [/\b(npm|pnpm|yarn|bun)\s+publish\b/, 'publishes a package'],
  [/\b(vercel|netlify|flyctl|fly|wrangler|firebase|railway|heroku|surge)\b[^|;&]*\b(deploy|up|publish|--prod)\b/, 'deploys publicly'],
  [/\bvercel(\s+--prod)?\s*$/, 'deploys publicly'],
  [/\bgh\s+(pr\s+create|release\s+create|repo\s+create|issue\s+create|gist\s+create)\b/, 'creates public content on GitHub'],
  [/\bdocker\s+push\b/, 'publishes an image'],
  [/\b(terraform|pulumi)\s+(apply|up|destroy)\b|\bkubectl\s+(apply|delete)\b/, 'changes infrastructure'],
  [/\bcurl\b[^|;&]*(-X\s*(POST|PUT|PATCH|DELETE)|--data|\s-d\s|--form|\s-F\s)/i, 'sends data to an external service'],
  [/\b(stripe|aws|gcloud|az)\s+\S+\s+(create|delete|purchase)/, 'may spend money or change cloud resources'],
  [/\brm\s+-[a-z]*r[a-z]*f?\s+(?!.*(node_modules|dist|build|\.cache|tmp|temp))/i, 'deletes files recursively'],
];

const EXTERNAL_MCP = /(send|publish|share|deploy|reply|forward|draft|trash|delete|post_|create_issue|create_pull|create_event|purchase|pay)/i;

function out(decision, reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: `[VentureForge] ${reason}` },
  }));
  process.exit(0);
}

function rel(file) {
  const abs = path.resolve(ROOT, file);
  return path.relative(ROOT, abs).split(path.sep).join('/');
}

const CLI_ONLY = /^runs\/[a-z0-9][a-z0-9-]*\/(state\.json|tests\/[^/]+\/test\.json)$/;
const CLI_MSG = 'state.json and tests/*/test.json are written only by scripts/vf.mjs (criteria lock, test add, test result), so a kill criterion cannot be rewritten after its test ran. Use the CLI.';

function checkFileWrite(file, content) {
  const r = rel(file);
  if (CLI_ONLY.test(r)) out('deny', CLI_MSG);
  const base = path.basename(r);
  if (content && !/^\.env(\.|$)/.test(base)) {
    for (const [re, label] of SECRET_PATTERNS) {
      if (re.test(content)) out('deny', `Content looks like a ${label}. Never put secrets in code, docs or logs: read them from environment variables / a git-ignored .env file.`);
    }
  }
}

function checkBash(cmd) {
  // Only commands that WRITE one of the two files: a redirect into it, or a writing tool naming it.
  // Reading them (cat, node -e with require, grep) must stay allowed.
  const OWNED = String.raw`[^\s"'|;&<>]*(state\.json|test\.json)`;
  const writes = new RegExp(String.raw`>>?\s*["']?${OWNED}`).test(cmd)
    || new RegExp(String.raw`\b(tee|sed\s+-i\S*|mv|cp|rm|Set-Content|Out-File|Add-Content)\b[^|;&]*${OWNED}`).test(cmd)
    || new RegExp(String.raw`writeFile(Sync)?\(\s*["'\`]${OWNED}`).test(cmd);
  if (/runs[\\/]|(^|[\s"'./\\])tests[\\/]/.test(cmd) && writes) {
    out('deny', CLI_MSG);
  }
  for (const [re, what] of EXTERNAL_BASH) {
    if (re.test(cmd)) out('ask', `This command ${what}. External or irreversible actions need your explicit approval.`);
  }
}

let raw = '';
process.stdin.on('data', (d) => { raw += d; });
process.stdin.on('end', () => {
  let input;
  try { input = JSON.parse(raw || '{}'); } catch { process.exit(0); }
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const file = ti.file_path || ti.notebook_path;
    const content = [ti.content, ti.new_string, ti.new_source, ...(ti.edits || []).map((e) => e.new_string)].filter(Boolean).join('\n');
    if (file) checkFileWrite(file, content);
  } else if (tool === 'Bash' || tool === 'PowerShell') {
    checkBash(String(ti.command || ''));
  } else if (tool.startsWith('mcp__')) {
    const action = tool.split('__').pop();
    if (EXTERNAL_MCP.test(action)) out('ask', `"${action}" acts on an external service (send / publish / share / delete). Explicit approval required.`);
  }
  process.exit(0);
});
