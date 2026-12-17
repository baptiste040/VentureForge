#!/usr/bin/env node
// PreToolUse guard for VentureForge. Reads the hook payload on stdin and returns a
// permission decision. It is a guardrail that keeps the harness honest, not a security
// boundary: a determined user (or a model told to evade it) could work around it.
//
//  deny  - Claude writing approvals.json / project.json directly (use scripts/vf.mjs)
//  deny  - writes into a project's implementation/ before a human approved "build"
//  deny  - content that looks like a secret (outside .env files)
//  ask   - recording an approval (the permission prompt IS the human approval)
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

function projectOf(relPath) {
  const m = relPath.match(/^projects\/([a-z0-9][a-z0-9-]*)\/(.*)$/);
  return m ? { slug: m[1], inner: m[2] } : null;
}

function approvedBuild(slug) {
  try {
    const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'projects', slug, 'state', 'approvals.json'), 'utf8'));
    return list.some((a) => a.kind === 'build' && !a.revoked);
  } catch { return false; }
}

function implPath(slug) {
  try {
    const pr = JSON.parse(fs.readFileSync(path.join(ROOT, 'projects', slug, 'state', 'project.json'), 'utf8'));
    return (pr.implementation_path || 'implementation').replace(/\\/g, '/').replace(/\/$/, '');
  } catch { return 'implementation'; }
}

function checkFileWrite(file, content) {
  const r = rel(file);
  const pj = projectOf(r);
  if (pj) {
    if (pj.inner === 'state/approvals.json') out('deny', 'approvals.json is human-only. Ask the user; an approval is recorded with `node scripts/vf.mjs approve <kind> "scope"`, which triggers a permission prompt they must accept.');
    if (pj.inner === 'state/project.json') out('deny', 'project.json is managed by scripts/vf.mjs (stage, gate, recommend, checkpoint, blocker, cost) so its integrity checks run. Use the CLI.');
    const ip = implPath(pj.slug);
    const inImpl = pj.inner === ip || pj.inner.startsWith(ip + '/');
    if (inImpl && !pj.inner.endsWith('_guide.md') && !approvedBuild(pj.slug)) {
      out('deny', `Building is conditional. No human "build" approval for project ${pj.slug}. Finish /venture-forge design (product gate), then ask the user to approve: node scripts/vf.mjs approve build "scope" --project ${pj.slug}`);
    }
  }
  const base = path.basename(r);
  if (content && !/^\.env(\.|$)/.test(base)) {
    for (const [re, label] of SECRET_PATTERNS) {
      if (re.test(content)) out('deny', `Content looks like a ${label}. Never put secrets in code, docs or logs: read them from environment variables / a git-ignored .env file.`);
    }
  }
}

function checkBash(cmd) {
  if (/approvals\.json/.test(cmd) && !/^\s*(cat|type|less|head|tail|jq|node\s+scripts\/vf\.mjs\s+status)\b/.test(cmd)) {
    out('deny', 'approvals.json is human-only. Use `node scripts/vf.mjs approve` (it triggers a human permission prompt).');
  }
  if (/state[\\/]+project\.json/.test(cmd) && /(>|\btee\b|sed\s+-i|\bmv\b|\bcp\b|\brm\b|writeFile)/.test(cmd)) {
    out('deny', 'project.json is managed by scripts/vf.mjs. Use the CLI.');
  }
  if (/vf\.mjs["']?\s+(approve|revoke)\b/.test(cmd)) {
    out('ask', `HUMAN APPROVAL REQUIRED. Accepting this prompt records your decision: ${cmd.replace(/^.*vf\.mjs["']?\s+/, '')}. Decline if you did not decide this yourself.`);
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
