#!/usr/bin/env node
// SessionStart hook: inject the active run's persistent state so work resumes
// from files, not from conversation memory. Prints plain text (added to context).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const vf = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'vf.mjs');
const run = (...args) => {
  try { return execFileSync(process.execPath, [vf, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); }
  catch (e) { return (e.stdout?.toString() || '').trim(); }
};

const list = run('list');
const lines = ['[VentureForge] Runs:', list || 'No runs yet.'];
const status = run('status');
if (status && !status.startsWith('vf:')) {
  lines.push('', '[VentureForge] Active run (from disk — trust this over conversation memory):', status,
    'To continue it: /venture-forge resume. To start another funnel: /venture-forge <niche or brief>.');
}
process.stdout.write(lines.join('\n') + '\n');
