#!/usr/bin/env node
// VentureForge funnel CLI. Used by the /venture-forge skill, its agents and the human.
// Run `node scripts/vf.mjs help` for usage.
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT, LIVE, KILL_STAGES, TEST_KINDS, TEST_OUTCOMES, LANGS, VFError,
  now, nonEmpty, readJSON, writeJSON, runDir, listRuns, getActive, setActive, resolveSlug, p,
  loadState, saveState, loadCriteria, criteriaHash,
  loadIdeas, loadIdea, saveIdea, nextIdeaId, blankIdea, loadTests,
} from './lib/core.mjs';
import { lintAll, lintCriteria, lintIdea, lintTest, context } from './lib/lint.mjs';
import { buildReport, funnel } from './lib/report.mjs';

const HELP = `VentureForge funnel CLI — node scripts/vf.mjs <command>   (every command accepts --run <slug>)

Runs
  init <slug> --title "..." [--lang fr|en]   create runs/<slug>/ and make it the active run
  list | use <slug> | status [--json]

Criteria (fixed before any idea exists)
  criteria lock [--relock "reason"]          validate criteria.json and freeze it

Ideas
  ideas import <file.json>                   add ideas from a JSON array of {title, pitch, angle, seed, card}
  advance <id> [<id> ...]                    new -> screened -> attacked -> finalist (checks the work exists)
  kill <id> --stage ${KILL_STAGES.join('|')} --reason "..." [--evidence E1,E2] [--duplicate-of I3]
  revive <id> --reason "..."                 undo a kill
  rank <id,id,...>                           order the finalists, best first

Tests (kill criteria are written before the test runs and cannot be edited afterwards)
  test add <idea> --kind ${TEST_KINDS.join('|')} --question "..." --method "..." --kill "..."
  test result <test-id> --outcome ${TEST_OUTCOMES.join('|')} --result "..." --artifact <path in the run>

Output
  lint                                       check criteria, ideas and tests
  report                                     write RESULTS.md from the registers
`;

function parseArgs(argv) {
  const pos = [];
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) opt[a.slice(2)] = true;
      else { opt[a.slice(2)] = next; i++; }
    } else pos.push(a);
  }
  return { pos, opt };
}

const NEXT = { new: 'screened', screened: 'attacked', attacked: 'finalist' };
const list = (v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
const str = (v, name) => { if (!nonEmpty(v)) throw new VFError(`--${name} "..." is required`); return v.trim(); };

function requireLocked(slug) {
  const state = loadState(slug);
  if (!state.criteria_locked) throw new VFError('Criteria are not locked. Write criteria.json from the brief, then: vf criteria lock. Ideas come after the criteria, not before.');
  const errs = lintCriteria(loadCriteria(slug), state);
  if (errs.length) throw new VFError(errs.join('\n'));
  return state;
}

const cmds = {
  help() { console.log(HELP); },

  init({ pos, opt }) {
    const slug = pos[0];
    const dir = runDir(slug);
    if (fs.existsSync(dir)) throw new VFError(`Run "${slug}" already exists. Use: vf use ${slug}`);
    const lang = opt.lang || 'fr';
    if (!LANGS.includes(lang)) throw new VFError(`--lang must be one of ${LANGS.join(', ')}`);
    for (const d of ['ideas', 'inbox', 'attack', 'tests', 'human']) fs.mkdirSync(path.join(dir, d), { recursive: true });
    const t = now();
    writeJSON(path.join(dir, 'state.json'), {
      schema: 4, slug, title: typeof opt.title === 'string' ? opt.title : slug, lang,
      created_at: t, updated_at: t, criteria_locked: null, log: [{ at: t, event: 'run created' }],
    });
    writeJSON(path.join(dir, 'criteria.json'), []);
    fs.writeFileSync(path.join(dir, 'brief.md'), '');
    setActive(slug);
    console.log(`Created runs/${slug}. Active run set. Next: save the brief verbatim in runs/${slug}/brief.md, write criteria.json, then: vf criteria lock`);
  },

  list() {
    const active = getActive();
    const all = listRuns();
    if (!all.length) return console.log('No runs yet.');
    for (const s of all) {
      const f = funnel(loadIdeas(s));
      console.log(`${s === active ? '*' : ' '} ${s.padEnd(28)} ideas=${f.generated} standing=${f.standing}  ${loadState(s).title}`);
    }
  },

  use({ pos }) {
    const slug = resolveSlug(pos[0]);
    setActive(slug);
    console.log(`Active run: ${slug}`);
  },

  status({ pos, opt }) {
    const slug = resolveSlug(pos[0] || opt.run);
    const state = loadState(slug);
    const ideas = loadIdeas(slug);
    const tests = loadTests(slug);
    const f = funnel(ideas);
    const lint = lintAll(slug);
    const problems = Object.values(lint).reduce((n, l) => n + l.length, 0);
    const by = (st) => ideas.filter((i) => i.status === st).map((i) => i.id);
    const summary = {
      slug, title: state.title, lang: state.lang,
      criteria: { count: loadCriteria(slug).length, locked: Boolean(state.criteria_locked) },
      funnel: f,
      waiting: { screen: by('new'), attack: by('screened'), selection: by('attacked') },
      finalists: ideas.filter((i) => i.status === 'finalist').sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9)).map((i) => ({ id: i.id, title: i.title, rank: i.rank })),
      tests: { planned: tests.filter((t) => t.status === 'planned').map((t) => t.id), done: tests.filter((t) => t.status === 'done').length },
      lint_problems: problems,
      last_event: state.log.at(-1),
    };
    if (opt.json) return console.log(JSON.stringify(summary, null, 2));
    console.log(`Run ${slug} — ${state.title}`);
    console.log(`  criteria: ${summary.criteria.count} (${summary.criteria.locked ? 'locked' : 'NOT locked'})`);
    console.log(`  funnel: ${f.generated} generated -> ${f.unique} unique -> ${f.screened} passed screen -> ${f.attacked} survived attack -> ${f.finalists} finalists -> ${f.standing} standing`);
    const w = summary.waiting;
    console.log(`  waiting: screen ${w.screen.length}${w.screen.length ? ` (${w.screen.join(' ')})` : ''} | attack ${w.attack.length}${w.attack.length ? ` (${w.attack.join(' ')})` : ''} | selection ${w.selection.length}${w.selection.length ? ` (${w.selection.join(' ')})` : ''}`);
    if (summary.finalists.length) console.log(`  finalists: ${summary.finalists.map((x) => `${x.rank ? `#${x.rank} ` : ''}${x.id} ${x.title}`).join(' | ')}`);
    console.log(`  tests: ${summary.tests.done} done, ${summary.tests.planned.length} planned${summary.tests.planned.length ? ` (${summary.tests.planned.join(' ')})` : ''}`);
    if (problems) console.log(`  register problems: ${problems} (run: node scripts/vf.mjs lint)`);
    console.log(`  last event: ${summary.last_event.at} — ${summary.last_event.event}`);
  },

  criteria({ pos, opt }) {
    if (pos[0] !== 'lock') throw new VFError('Usage: criteria lock [--relock "reason"]');
    const slug = resolveSlug(opt.run);
    const state = loadState(slug);
    const criteria = loadCriteria(slug);
    const errs = lintCriteria(criteria, null);
    if (!Array.isArray(criteria) || criteria.length === 0) errs.push('criteria.json is empty: write what makes an idea relevant for this brief first');
    else if (!criteria.some((c) => c.kind === 'must')) errs.push('at least one criterion must be eliminatory (kind "must"), otherwise nothing can be off-brief');
    if (!nonEmpty(readJSON(p(slug, 'state.json')).title)) errs.push('run has no title');
    if (!nonEmpty(fs.existsSync(p(slug, 'brief.md')) ? fs.readFileSync(p(slug, 'brief.md'), 'utf8') : '')) errs.push('brief.md is empty: save the brief verbatim before deriving criteria');
    if (errs.length) throw new VFError(`Criteria not locked:\n  - ${errs.join('\n  - ')}`);
    if (state.criteria_locked) {
      if (criteriaHash(criteria) === state.criteria_locked.hash) return console.log('Criteria already locked and unchanged.');
      if (!nonEmpty(opt.relock)) throw new VFError('Criteria are already locked and criteria.json differs. Changing criteria after seeing ideas biases the funnel; if it is deliberate: criteria lock --relock "reason"');
    }
    state.criteria_locked = { at: now(), hash: criteriaHash(criteria), ...(nonEmpty(opt.relock) ? { relock_reason: opt.relock } : {}) };
    saveState(slug, state, nonEmpty(opt.relock) ? `criteria re-locked: ${opt.relock}` : `criteria locked (${criteria.length})`);
    console.log(`Criteria locked (${criteria.length}).`);
  },

  ideas({ pos, opt }) {
    if (pos[0] !== 'import' || !pos[1]) throw new VFError('Usage: ideas import <file.json>');
    const slug = resolveSlug(opt.run);
    const state = requireLocked(slug);
    const file = path.resolve(pos[1]);
    const items = readJSON(file);
    if (!Array.isArray(items)) throw new VFError('The file must contain a JSON array of {title, pitch, angle}.');
    const seen = new Map(loadIdeas(slug).map((i) => [i.title.toLowerCase().trim(), i.id]));
    const added = [];
    const skipped = [];
    for (const it of items) {
      if (!nonEmpty(it?.title) || !nonEmpty(it?.pitch) || it.pitch.trim().length < 30) { skipped.push(`${it?.title ?? '(no title)'}: needs a title and a pitch of >= 30 chars`); continue; }
      if ((state.schema ?? 2) >= 4 && !['customer', 'problem', 'product', 'vision'].every((k) => nonEmpty(it.card?.[k]))) { skipped.push(`${it.title}: needs a card with customer, problem, product and vision in plain words`); continue; }
      const key = it.title.toLowerCase().trim();
      if (seen.has(key)) { skipped.push(`${it.title}: same title as ${seen.get(key)}`); continue; }
      const idea = blankIdea(nextIdeaId(slug), it);
      saveIdea(slug, idea);
      seen.set(key, idea.id);
      added.push(idea.id);
    }
    saveState(slug, state, `imported ${added.length} ideas from ${path.basename(file)}`);
    console.log(`Imported ${added.length} ideas${added.length ? ` (${added[0]}..${added.at(-1)})` : ''}.`);
    for (const s of skipped) console.log(`  skipped — ${s}`);
  },

  advance({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const state = requireLocked(slug);
    if (!pos.length) throw new VFError('Usage: advance <id> [<id> ...]');
    const ctx = context(slug);
    const moved = [];
    let failed = false;
    for (const id of pos) {
      const idea = loadIdea(slug, id);
      const to = NEXT[idea.status];
      if (!to) { console.log(`${id}: cannot advance from "${idea.status}"`); failed = true; continue; }
      const errs = lintIdea(slug, { ...idea, status: to }, ctx);
      if (errs.length) { console.log(`${id}: NOT advanced to ${to}\n${errs.map((e) => `   - ${e}`).join('\n')}`); failed = true; continue; }
      const from = idea.status;
      idea.status = to;
      saveIdea(slug, idea, `${from} -> ${to}`);
      moved.push(`${id} -> ${to}`);
    }
    if (moved.length) { saveState(slug, state, `advanced: ${moved.join(', ')}`); console.log(`Advanced: ${moved.join(', ')}`); }
    if (failed) process.exitCode = 1;
  },

  kill({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const state = requireLocked(slug);
    const idea = loadIdea(slug, pos[0]);
    if (!LIVE.includes(idea.status)) throw new VFError(`${idea.id} is already ${idea.status}.`);
    if (!KILL_STAGES.includes(opt.stage)) throw new VFError(`--stage must be one of ${KILL_STAGES.join(', ')}`);
    const killed = { stage: opt.stage, reason: str(opt.reason, 'reason'), evidence: list(opt.evidence), from: idea.status, at: now() };
    if (opt['duplicate-of']) killed.duplicate_of = opt['duplicate-of'];
    const next = { ...idea, status: 'killed', killed, rank: null };
    const errs = lintIdea(slug, next, context(slug));
    if (errs.length) throw new VFError(`${idea.id} NOT killed — the kill is not justified in the register yet:\n${errs.map((e) => `   - ${e}`).join('\n')}`);
    saveIdea(slug, next, `killed at ${opt.stage}: ${killed.reason}`);
    saveState(slug, state, `${idea.id} killed at ${opt.stage}`);
    console.log(`${idea.id} killed at ${opt.stage}.`);
  },

  revive({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const state = loadState(slug);
    const idea = loadIdea(slug, pos[0]);
    if (idea.status !== 'killed') throw new VFError(`${idea.id} is not killed.`);
    const reason = str(opt.reason, 'reason');
    const was = idea.killed;
    idea.status = was.from || 'new';
    idea.killed = null;
    saveIdea(slug, idea, `revived (was killed at ${was.stage}: ${was.reason}) — ${reason}`);
    saveState(slug, state, `${idea.id} revived: ${reason}`);
    console.log(`${idea.id} revived to "${idea.status}". Fix the register entries that justified the kill, then lint.`);
  },

  rank({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const state = loadState(slug);
    const ids = list(pos[0]);
    if (!ids.length) throw new VFError('Usage: rank <id,id,...> (best first)');
    const finalists = loadIdeas(slug).filter((i) => i.status === 'finalist');
    const known = new Set(finalists.map((i) => i.id));
    for (const id of ids) if (!known.has(id)) throw new VFError(`${id} is not a finalist.`);
    if (new Set(ids).size !== ids.length) throw new VFError('An id appears twice.');
    for (const i of finalists) { i.rank = ids.includes(i.id) ? ids.indexOf(i.id) + 1 : null; saveIdea(slug, i, i.rank ? `ranked #${i.rank}` : 'unranked'); }
    saveState(slug, state, `ranked: ${ids.join(' > ')}`);
    console.log(`Ranking recorded: ${ids.join(' > ')}`);
  },

  test({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const state = loadState(slug);
    if (pos[0] === 'add') {
      const idea = loadIdea(slug, pos[1]);
      if (!['attacked', 'finalist'].includes(idea.status)) throw new VFError(`${idea.id} is "${idea.status}". Real tests are for ideas that survived the attack.`);
      if (!TEST_KINDS.includes(opt.kind)) throw new VFError(`--kind must be one of ${TEST_KINDS.join(', ')}`);
      const n = loadTests(slug).filter((t) => t.idea === idea.id).length + 1;
      const t = {
        id: `${idea.id}-T${n}`, idea: idea.id, kind: opt.kind,
        question: str(opt.question, 'question'), method: str(opt.method, 'method'), kill_criteria: str(opt.kill, 'kill'),
        registered_at: now(), status: 'planned', outcome: null, result: null, artifact: null,
      };
      writeJSON(p(slug, 'tests', t.id, 'test.json'), t);
      saveState(slug, state, `test ${t.id} registered`);
      return console.log(`Registered ${t.id}. Workspace: runs/${slug}/tests/${t.id}/ — the kill criterion is now fixed.`);
    }
    if (pos[0] === 'result') {
      const file = p(slug, 'tests', String(pos[1]), 'test.json');
      if (!pos[1] || !fs.existsSync(file)) throw new VFError(`Unknown test ${pos[1]}.`);
      const t = readJSON(file);
      if (t.status === 'done') throw new VFError(`${t.id} already has a result (${t.outcome}). Register a new test instead of rewriting one.`);
      if (!TEST_OUTCOMES.includes(opt.outcome)) throw new VFError(`--outcome must be one of ${TEST_OUTCOMES.join(', ')}`);
      const artifact = path.relative(runDir(slug), path.resolve(runDir(slug), str(opt.artifact, 'artifact'))).split(path.sep).join('/');
      if (artifact.startsWith('..')) throw new VFError('--artifact must be a path inside the run directory.');
      const done = { ...t, status: 'done', outcome: opt.outcome, result: str(opt.result, 'result'), artifact, done_at: now() };
      const errs = lintTest(slug, done, new Set(loadIdeas(slug).map((i) => i.id)));
      if (errs.length) throw new VFError(`Result NOT recorded:\n${errs.map((e) => `   - ${e}`).join('\n')}`);
      writeJSON(file, done);
      saveState(slug, state, `test ${t.id}: ${opt.outcome}`);
      return console.log(`${t.id}: ${opt.outcome} recorded.${opt.outcome === 'fail' ? ` The kill criterion was met: kill ${t.idea} (--stage test) unless you can say why not.` : ''}`);
    }
    throw new VFError('Usage: test add <idea> ... | test result <test-id> ...');
  },

  lint({ pos, opt }) {
    const slug = resolveSlug(pos[0] || opt.run);
    let n = 0;
    for (const [k, errs] of Object.entries(lintAll(slug))) {
      console.log(`${errs.length ? 'FAIL' : 'ok  '} ${k}`);
      for (const e of errs) { console.log(`     - ${e}`); n++; }
    }
    if (n) process.exitCode = 1;
  },

  report({ pos, opt }) {
    const slug = resolveSlug(pos[0] || opt.run);
    const n = Object.values(lintAll(slug)).reduce((a, l) => a + l.length, 0);
    if (n) throw new VFError(`Report not written: ${n} register problem(s). Run: vf lint`);
    const state = loadState(slug);
    fs.writeFileSync(p(slug, 'RESULTS.md'), buildReport(slug));
    saveState(slug, state, 'RESULTS.md written');
    console.log(`Wrote ${path.relative(ROOT, p(slug, 'RESULTS.md')).split(path.sep).join('/')}`);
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
