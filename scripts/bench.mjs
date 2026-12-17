#!/usr/bin/env node
// Benchmark tooling: VentureForge (B) vs Claude Code alone (A). See benchmarks/README.md.
//   node scripts/bench.mjs init <task> <A|B> <label>
//   node scripts/bench.mjs blind <task>
//   node scripts/bench.mjs report
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './lib/core.mjs';

const BENCH = path.join(ROOT, 'benchmarks');
const RUNS = path.join(BENCH, 'runs');
const BLIND = path.join(BENCH, 'blind');

export const DIMENSIONS = [
  'problem_relevance', 'selection_quality', 'originality', 'customer_relevance',
  'source_quality', 'evidence_coverage', 'competitor_accuracy',
  'assumption_quality', 'red_team_effectiveness', 'rejects_weak_ideas', 'commercial_reasoning', 'moat_analysis',
  'functional_correctness', 'user_experience', 'product_coherence', 'technical_quality', 'value_delivered', 'honest_claims',
  'experiment_quality', 'real_evidence',
];
const COUNTS = ['unsupported_claims', 'fabrications'];
const EFFICIENCY = ['total_minutes', 'human_minutes', 'tokens', 'cost_usd', 'tool_calls', 'rework_events'];
const REDACT = /venture[\s-]?forge|vf\.mjs|\/venture-forge|investment-committee-member/gi;

const die = (m) => { console.error(`bench: ${m}`); process.exit(1); };
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJSON = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); };

function runsOf(task) {
  const dir = path.join(RUNS, task);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && /^[AB]-/.test(d.name)).map((d) => d.name).sort();
}

function copyRedacted(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name.replace(REDACT, 'harness'));
    if (e.isDirectory()) copyRedacted(s, d);
    else if (/\.(md|txt|json|ya?ml|html|js|ts|tsx|jsx|py|css)$/i.test(e.name)) fs.writeFileSync(d, fs.readFileSync(s, 'utf8').replace(REDACT, '[redacted]'));
    else fs.copyFileSync(s, d);
  }
}

const cmds = {
  init([task, cond, label]) {
    if (!task || !['A', 'B'].includes(cond) || !label) die('usage: init <task> <A|B> <label>');
    if (!fs.existsSync(path.join(BENCH, 'tasks', `${task}.md`))) die(`unknown task ${task} (see benchmarks/tasks/)`);
    const dir = path.join(RUNS, task, `${cond}-${label}`);
    if (fs.existsSync(dir)) die(`${dir} exists`);
    fs.mkdirSync(path.join(dir, 'output'), { recursive: true });
    writeJSON(path.join(dir, 'metrics.json'), {
      task, condition: cond, label, model: '', date: new Date().toISOString().slice(0, 10),
      ...Object.fromEntries(EFFICIENCY.map((k) => [k, null])), notes: '',
    });
    console.log(`Created ${path.relative(ROOT, dir)} — put deliverables in output/, fill metrics.json`);
  },

  blind([task]) {
    const runs = runsOf(task);
    if (runs.length < 2) die(`need at least 2 runs for ${task}, found ${runs.length}`);
    const key = {};
    const labels = runs.map(() => crypto.randomBytes(3).toString('hex'));
    fs.rmSync(path.join(BLIND, task), { recursive: true, force: true });
    runs.forEach((r, i) => {
      key[labels[i]] = r;
      copyRedacted(path.join(RUNS, task, r, 'output'), path.join(BLIND, task, labels[i]));
    });
    writeJSON(path.join(RUNS, task, 'blind-key.json'), key);
    const sheet = {
      evaluator: '', task,
      instructions: 'Score 1-5 per benchmarks/rubric.md, null if not applicable. Counts are integers. Verify sample claims.',
      outputs: Object.fromEntries(labels.sort().map((l) => [l, {
        ...Object.fromEntries(DIMENSIONS.map((d) => [d, null])),
        ...Object.fromEntries(COUNTS.map((c) => [c, null])),
        decision_check: null, notes: '',
      }])),
    };
    writeJSON(path.join(BLIND, task, 'scores-TEMPLATE.json'), sheet);
    console.log(`Blinded ${runs.length} runs into benchmarks/blind/${task}/ (key: benchmarks/runs/${task}/blind-key.json — keep it from evaluators)`);
  },

  report() {
    const tasks = fs.existsSync(RUNS) ? fs.readdirSync(RUNS).filter((t) => runsOf(t).length) : [];
    const lines = ['# Benchmark report', '', `Generated ${new Date().toISOString()}. Conditions: A = Claude Code + strong prompt, B = Claude Code + VentureForge.`, ''];
    if (!tasks.length) {
      lines.push('No benchmark runs recorded yet.');
    }
    for (const task of tasks) {
      lines.push(`## ${task}`, '');
      const keyFile = path.join(RUNS, task, 'blind-key.json');
      const key = fs.existsSync(keyFile) ? readJSON(keyFile) : {};
      const sheets = fs.existsSync(path.join(BLIND, task))
        ? fs.readdirSync(path.join(BLIND, task)).filter((f) => /^scores-.+\.json$/.test(f) && f !== 'scores-TEMPLATE.json').map((f) => readJSON(path.join(BLIND, task, f)))
        : [];
      const by = { A: {}, B: {} };
      const checks = { A: [], B: [] };
      for (const s of sheets) {
        for (const [label, sc] of Object.entries(s.outputs || {})) {
          const run = key[label];
          if (!run) continue;
          const c = run[0];
          for (const k of [...DIMENSIONS, ...COUNTS]) {
            if (typeof sc[k] === 'number') (by[c][k] ||= []).push(sc[k]);
          }
          if (sc.decision_check) checks[c].push(sc.decision_check);
        }
      }
      lines.push(`Evaluator sheets: ${sheets.length}. Runs: ${runsOf(task).join(', ')}.`, '');
      if (sheets.length) {
        lines.push('| Dimension | A mean (n) | B mean (n) | B − A |', '|---|---|---|---|');
        for (const k of [...DIMENSIONS, ...COUNTS]) {
          const a = by.A[k] || [];
          const b = by.B[k] || [];
          if (!a.length && !b.length) continue;
          const m = (x) => (x.length ? x.reduce((s, v) => s + v, 0) / x.length : null);
          const ma = m(a);
          const mb = m(b);
          const f = (v, n) => (v === null ? '—' : `${v.toFixed(2)} (${n})`);
          lines.push(`| ${k}${COUNTS.includes(k) ? ' (count, lower is better)' : ''} | ${f(ma, a.length)} | ${f(mb, b.length)} | ${ma !== null && mb !== null ? (mb - ma).toFixed(2) : '—'} |`);
        }
        lines.push('', `Decision check — A: ${checks.A.join(', ') || '—'} · B: ${checks.B.join(', ') || '—'}`, '');
      }
      lines.push('| Run | ' + EFFICIENCY.join(' | ') + ' |', '|---|' + EFFICIENCY.map(() => '---').join('|') + '|');
      for (const r of runsOf(task)) {
        const mf = path.join(RUNS, task, r, 'metrics.json');
        const mt = fs.existsSync(mf) ? readJSON(mf) : {};
        lines.push(`| ${r} | ${EFFICIENCY.map((k) => mt[k] ?? '—').join(' | ')} |`);
      }
      lines.push('');
    }
    lines.push('## Caveats', '', '- Small samples: differences below ~0.5 points or from one evaluator are not meaningful.',
      '- Blinding is imperfect: structure and style can reveal the condition.',
      '- Real-world validation metrics count only when real experiments were run.', '');
    fs.writeFileSync(path.join(BENCH, 'report.md'), lines.join('\n'));
    console.log(`Wrote benchmarks/report.md (${tasks.length} task(s))`);
  },
};

const [cmd, ...args] = process.argv.slice(2);
if (!cmds[cmd]) die('usage: init <task> <A|B> <label> | blind <task> | report');
cmds[cmd](args);
