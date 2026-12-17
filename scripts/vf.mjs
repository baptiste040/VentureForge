#!/usr/bin/env node
// VentureForge state CLI. Used by the /venture-forge skill, agents and the human.
// Run `node scripts/vf.mjs help` for usage.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  TEMPLATE_DIR, MODES, PROFILES, STAGES, OUTCOMES, APPROVAL_KINDS, VFError,
  now, writeJSON, projectDir, listProjects, getActive, setActive, resolveSlug,
  p, loadProject, saveProject, loadApprovals, hasApproval,
} from './lib/core.mjs';
import { lintAll, loadRegisters } from './lib/schema.mjs';
import { runGate, GATES } from './lib/gates.mjs';

const HELP = `VentureForge CLI — node scripts/vf.mjs <command>

Projects
  init <slug> --mode venture-studio|hackathon [--profile a,b] [--title "..."] [--stage s] [--no-git]
  list                                   list projects (* = active)
  use <slug>                             set the active project
  status [slug] [--json]                 project state, gates, approvals, blockers

State
  stage <stage> [--project slug]         move to a stage (build requires approvals + product gate)
  checkpoint "note" [--project slug]     record a checkpoint (commits the project repo if any)
  decide "title" --rationale "..." [--alternatives "..."] [--project slug]
  blocker add|clear "text" [--project slug]
  cost --usd N [--tokens N] [--note "..."] [--project slug]

Quality
  lint [slug]                            validate evidence, hypotheses, scorecard, experiments
  gate <gate> [--project slug] [--record --note "judgment assessment"]
                                         gates: ${Object.keys(GATES).join(', ')}
  recommend "<OUTCOME>" --opportunity ID --rationale "..." [--project slug]
                                         outcomes: ${OUTCOMES.join(' | ')}

Human control
  approve <kind> "scope" [--project slug]  kinds: ${APPROVAL_KINDS.join(', ')}
                                         (the harness hooks force a human permission prompt)
  revoke <approval-id> [--project slug]
`;

function parseArgs(argv) {
  const pos = [];
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) opt[k] = true;
      else { opt[k] = next; i++; }
    } else pos.push(a);
  }
  return { pos, opt };
}

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const cmds = {
  help() { console.log(HELP); },

  init({ pos, opt }) {
    const slug = pos[0];
    const dir = projectDir(slug);
    if (fs.existsSync(dir)) throw new VFError(`Project "${slug}" already exists. Use: vf use ${slug}`);
    const mode = opt.mode;
    if (!MODES.includes(mode)) throw new VFError(`--mode must be one of ${MODES.join(', ')}`);
    const profiles = String(opt.profile || (mode === 'hackathon' ? 'hackathon' : 'yc-style')).split(',').map((s) => s.trim());
    for (const pr of profiles) if (!PROFILES.includes(pr)) throw new VFError(`Unknown profile "${pr}". Profiles: ${PROFILES.join(', ')}`);
    const stage = opt.stage || STAGES[mode][0];
    if (!STAGES[mode].includes(stage)) throw new VFError(`Stage must be one of ${STAGES[mode].join(', ')}`);
    copyDir(TEMPLATE_DIR, dir);
    const t = now();
    const project = {
      schema: 1,
      slug,
      title: opt.title || slug,
      mode,
      profiles,
      stage,
      implementation_path: 'implementation',
      created_at: t,
      updated_at: t,
      gates: Object.fromEntries(Object.keys(GATES).map((g) => [g, { status: 'pending' }])),
      recommendation: null,
      blockers: [],
      checkpoints: [{ at: t, stage, note: 'Project initialized' }],
      costs: [],
    };
    writeJSON(p(slug, 'state', 'project.json'), project);
    writeJSON(p(slug, 'state', 'approvals.json'), []);
    setActive(slug);
    if (!opt['no-git']) {
      try {
        git(dir, 'init', '-q');
        git(dir, 'add', '-A');
        git(dir, '-c', 'user.name=VentureForge', '-c', 'user.email=venture-forge@localhost', 'commit', '-q', '-m', 'vf: initialize project');
      } catch (e) {
        console.log(`(git init skipped: ${e.message.split('\n')[0]})`);
      }
    }
    console.log(`Created projects/${slug} (mode=${mode}, profiles=${profiles.join('+')}, stage=${stage}). Active project set.`);
  },

  list() {
    const active = getActive();
    const all = listProjects();
    if (!all.length) return console.log('No projects yet.');
    for (const s of all) {
      const pr = loadProject(s);
      console.log(`${s === active ? '*' : ' '} ${s.padEnd(28)} ${pr.mode.padEnd(15)} stage=${pr.stage}${pr.recommendation ? `  rec=${pr.recommendation.outcome}` : ''}`);
    }
  },

  use({ pos }) {
    const slug = resolveSlug(pos[0]);
    setActive(slug);
    console.log(`Active project: ${slug}`);
  },

  status({ pos, opt }) {
    const slug = resolveSlug(pos[0] || opt.project);
    const pr = loadProject(slug);
    const ap = loadApprovals(slug).filter((a) => !a.revoked);
    const reg = loadRegisters(slug);
    const lint = lintAll(slug);
    const lintCount = Object.values(lint).reduce((n, l) => n + l.length, 0);
    const summary = {
      slug, title: pr.title, mode: pr.mode, profiles: pr.profiles, stage: pr.stage,
      stage_index: `${STAGES[pr.mode].indexOf(pr.stage) + 1}/${STAGES[pr.mode].length}`,
      recommendation: pr.recommendation,
      gates: Object.fromEntries(Object.entries(pr.gates).map(([k, v]) => [k, v.status])),
      approvals: ap.map((a) => `${a.kind}: ${a.scope}`),
      blockers: pr.blockers,
      counts: {
        evidence: reg.evidence.length,
        hypotheses: reg.hypotheses.length,
        critical_open: reg.hypotheses.filter((h) => h.critical && !['validated', 'invalidated'].includes(h.status)).length,
        opportunities: reg.scorecard.opportunities?.length ?? 0,
        experiments: reg.experiments.length,
      },
      lint_problems: lintCount,
      last_checkpoint: pr.checkpoints.at(-1),
      spend_usd: pr.costs.reduce((n, c) => n + (c.usd || 0), 0),
    };
    if (opt.json) return console.log(JSON.stringify(summary, null, 2));
    console.log(`Project ${slug} — ${pr.title}`);
    console.log(`  mode ${pr.mode} | profiles ${pr.profiles.join('+')} | stage ${pr.stage} (${summary.stage_index})`);
    if (pr.recommendation) console.log(`  recommendation: ${pr.recommendation.outcome} (${pr.recommendation.opportunity}) — ${pr.recommendation.rationale}`);
    console.log(`  gates: ${Object.entries(summary.gates).map(([k, v]) => `${k}=${v}`).join(' ')}`);
    console.log(`  approvals: ${summary.approvals.join(' | ') || 'none'}`);
    const c = summary.counts;
    console.log(`  evidence ${c.evidence} | hypotheses ${c.hypotheses} (${c.critical_open} critical unresolved) | opportunities ${c.opportunities} | experiments ${c.experiments}`);
    if (lintCount) console.log(`  register problems: ${lintCount} (run: node scripts/vf.mjs lint ${slug})`);
    if (pr.blockers.length) console.log(`  blockers:\n${pr.blockers.map((b) => `    - ${b}`).join('\n')}`);
    console.log(`  last checkpoint: ${summary.last_checkpoint.at} — ${summary.last_checkpoint.note}`);
    if (summary.spend_usd) console.log(`  recorded spend: $${summary.spend_usd.toFixed(2)}`);
  },

  stage({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const pr = loadProject(slug);
    const st = pos[0];
    if (!STAGES[pr.mode].includes(st)) throw new VFError(`Stage must be one of ${STAGES[pr.mode].join(', ')}`);
    if (st === 'build') {
      const miss = [];
      if (!hasApproval(slug, 'build')) miss.push('human build approval (vf approve build "...")');
      if (!runGate(slug, 'product').passed) miss.push('product gate (vf gate product)');
      if (miss.length) throw new VFError(`Cannot enter build: missing ${miss.join(' and ')}. Building is conditional, not automatic.`);
    }
    const from = pr.stage;
    pr.stage = st;
    pr.checkpoints.push({ at: now(), stage: st, note: `Stage ${from} -> ${st}` });
    saveProject(slug, pr);
    console.log(`${slug}: stage ${from} -> ${st}`);
  },

  checkpoint({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const pr = loadProject(slug);
    const note = pos[0] || 'checkpoint';
    pr.checkpoints.push({ at: now(), stage: pr.stage, note });
    saveProject(slug, pr);
    const dir = projectDir(slug);
    if (fs.existsSync(path.join(dir, '.git'))) {
      try {
        git(dir, 'add', '-A');
        git(dir, '-c', 'user.name=VentureForge', '-c', 'user.email=venture-forge@localhost', 'commit', '-q', '-m', `vf checkpoint [${pr.stage}]: ${note}`);
        console.log(`Checkpoint committed in projects/${slug}`);
        return;
      } catch { /* nothing to commit */ }
    }
    console.log(`Checkpoint recorded for ${slug}`);
  },

  decide({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const title = pos[0];
    if (!title || !opt.rationale) throw new VFError('Usage: decide "title" --rationale "..." [--alternatives "..."] [--evidence E1,E2]');
    const pr = loadProject(slug);
    const file = p(slug, 'decisions', 'decisions.md');
    const n = (fs.readFileSync(file, 'utf8').match(/^## D\d+/gm) || []).length + 1;
    const entry = `\n## D${n} — ${title}\n- Date: ${now()}\n- Stage: ${pr.stage}\n- Decision: ${title}\n- Rationale: ${opt.rationale}\n` +
      (opt.alternatives ? `- Alternatives considered: ${opt.alternatives}\n` : '') +
      (opt.evidence ? `- Evidence: ${opt.evidence}\n` : '') +
      `- Revisit if: ${opt.revisit || '(not specified)'}\n`;
    fs.appendFileSync(file, entry);
    console.log(`Logged D${n} in projects/${slug}/decisions/decisions.md`);
  },

  blocker({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const pr = loadProject(slug);
    const [action, text] = pos;
    if (action === 'add' && text) pr.blockers.push(text);
    else if (action === 'clear') pr.blockers = text ? pr.blockers.filter((b) => b !== text) : [];
    else throw new VFError('Usage: blocker add "text" | blocker clear ["text"]');
    saveProject(slug, pr);
    console.log(`Blockers: ${pr.blockers.length ? pr.blockers.join(' | ') : 'none'}`);
  },

  cost({ opt }) {
    const slug = resolveSlug(opt.project);
    const pr = loadProject(slug);
    const entry = { at: now(), usd: Number(opt.usd || 0), tokens: opt.tokens ? Number(opt.tokens) : undefined, note: opt.note || '' };
    if (Number.isNaN(entry.usd)) throw new VFError('--usd must be a number');
    pr.costs.push(entry);
    saveProject(slug, pr);
    console.log(`Recorded cost $${entry.usd} for ${slug}`);
  },

  lint({ pos, opt }) {
    const slug = resolveSlug(pos[0] || opt.project);
    const res = lintAll(slug);
    let n = 0;
    for (const [k, errs] of Object.entries(res)) {
      console.log(`${errs.length ? 'FAIL' : 'ok  '} ${k}`);
      for (const e of errs) { console.log(`     - ${e}`); n++; }
    }
    if (n) process.exitCode = 1;
  },

  gate({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const gate = pos[0];
    const res = runGate(slug, gate);
    console.log(`Gate "${gate}" for ${slug}: ${res.passed ? 'mechanical checks PASS' : 'FAIL'}`);
    for (const c of res.checks) console.log(`  [${c.ok ? 'x' : ' '}] ${c.name}${!c.ok && c.detail ? ` — ${c.detail}` : ''}`);
    console.log('  Judgment criteria (Venture Manager must assess and write in --note):');
    for (const j of res.judgment) console.log(`   - ${j}`);
    if (opt.record) {
      if (!res.passed) { process.exitCode = 1; throw new VFError('Not recorded: mechanical checks fail.'); }
      if (typeof opt.note !== 'string' || opt.note.length < 40) throw new VFError('Recording a gate needs --note with a real assessment of the judgment criteria (>= 40 chars).');
      const pr = loadProject(slug);
      pr.gates[gate] = { status: 'passed', at: now(), note: opt.note };
      pr.checkpoints.push({ at: now(), stage: pr.stage, note: `Gate ${gate} passed` });
      saveProject(slug, pr);
      console.log(`Recorded: gate ${gate} passed.`);
    } else if (!res.passed) process.exitCode = 1;
  },

  recommend({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const outcome = String(pos[0] || '').toUpperCase();
    if (!OUTCOMES.includes(outcome)) throw new VFError(`Outcome must be one of: ${OUTCOMES.join(', ')}`);
    if (!opt.rationale) throw new VFError('--rationale is required');
    const pr = loadProject(slug);
    const reg = loadRegisters(slug);
    const opp = (reg.scorecard.opportunities || []).find((o) => o.id === opt.opportunity);
    if (outcome !== 'REJECT' && !opp) throw new VFError('--opportunity must name an opportunity id from opportunities/scorecard.json');
    if (['PROTOTYPE', 'BUILD MVP', 'COMMIT'].includes(outcome)) {
      if (pr.gates.strategy?.status !== 'passed') throw new VFError(`${outcome} requires the strategy gate to be recorded as passed.`);
      const open = (opp.critical_risks || []).filter((r) => r.status === 'open');
      if (open.length) throw new VFError(`${outcome} blocked: unresolved critical risks — ${open.map((r) => r.risk).join(' | ')}. A high score never overrides a critical risk.`);
    }
    if (['BUILD MVP', 'COMMIT'].includes(outcome) && pr.mode !== 'hackathon') {
      const need = outcome === 'COMMIT' ? 3 : 2;
      const crit = reg.hypotheses.filter((h) => h.critical);
      const weak = crit.filter((h) => h.status !== 'validated' || h.validation_level < need);
      if (!crit.length || weak.length) {
        throw new VFError(`${outcome} requires every critical hypothesis validated at level >= ${need} (real customer/commercial evidence). Not yet: ${weak.map((h) => h.id).join(', ') || 'no critical hypotheses defined'}. Consider VALIDATE or PROTOTYPE.`);
      }
    }
    pr.recommendation = { outcome, opportunity: opt.opportunity || null, rationale: opt.rationale, at: now() };
    pr.checkpoints.push({ at: now(), stage: pr.stage, note: `Recommendation: ${outcome}` });
    saveProject(slug, pr);
    console.log(`Recommendation recorded: ${outcome}. It is a recommendation — the human decides.`);
  },

  approve({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const [kind, scope] = pos;
    if (!APPROVAL_KINDS.includes(kind)) throw new VFError(`Kind must be one of ${APPROVAL_KINDS.join(', ')}`);
    if (!scope) throw new VFError('Give the approved scope in quotes, e.g. approve build "MVP per product/spec.md v1"');
    const list = loadApprovals(slug);
    const a = { id: `A${list.length + 1}`, kind, scope, approved_at: now(), via: 'vf approve (human permission prompt)' };
    list.push(a);
    writeJSON(p(slug, 'state', 'approvals.json'), list);
    console.log(`Approval ${a.id} recorded: ${kind} — ${scope}`);
  },

  revoke({ pos, opt }) {
    const slug = resolveSlug(opt.project);
    const list = loadApprovals(slug);
    const a = list.find((x) => x.id === pos[0]);
    if (!a) throw new VFError(`No approval ${pos[0]}`);
    a.revoked = now();
    writeJSON(p(slug, 'state', 'approvals.json'), list);
    console.log(`Revoked ${a.id} (${a.kind}).`);
  },
};

const [cmd, ...rest] = process.argv.slice(2);
try {
  const fn = cmds[cmd || 'help'];
  if (!fn) throw new VFError(`Unknown command "${cmd}". Run: node scripts/vf.mjs help`);
  fn(parseArgs(rest));
} catch (e) {
  if (e instanceof VFError) { console.error(`vf: ${e.message}`); process.exitCode = process.exitCode || 1; }
  else throw e;
}
