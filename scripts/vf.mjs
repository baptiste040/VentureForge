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
  COST_STAGES, loadCost, loadProblems, softwareGap,
  KNOWN_DIR, KNOWN_STALE_DAYS, knownSlug, plainWords, loadKnown, knownAge,
} from './lib/core.mjs';
import { lintAll, lintCriteria, lintIdea, lintTest, lintProblem, context, moated, eligible, grades, compareIdeas } from './lib/lint.mjs';
import { buildReport, funnel } from './lib/report.mjs';
import { DEMO_SECONDS, demoDir, buildPage, renderDemo } from './lib/demo.mjs';

const HELP = `VentureForge funnel CLI — node scripts/vf.mjs <command>   (every command accepts --run <slug>)

Runs
  init <slug> --title "..." [--lang fr|en]   create runs/<slug>/ and make it the active run
  list | use <slug> | status [--json]

Criteria (fixed before any idea exists)
  criteria lock [--relock "reason"]          validate criteria.json and freeze it

Problems (proven before any idea exists)
  problems import <file.json>                add problems from a JSON array of {title, who, problem, workaround, level, evidence};
                                             level 2 = users say it themselves, 3 = they already pay for or build a workaround
  problems                                   list them, strongest need first

Ideas
  ideas import <file.json>                   add ideas from a JSON array of {problem_id, title, pitch, angle, seed, card, moat}
  shortlist                                  live ideas in selection order: need, then moat, then potential
  advance <id> [<id> ...] [--why "reason"]    new -> screened -> attacked -> finalist (checks the work exists;
                                             a finalist needs need >= 2 and moat >= 2)
  kill <id> --stage ${KILL_STAGES.join('|')} --reason "..." [--evidence E1,E2] [--duplicate-of I3]
  revive <id> --reason "..."                 undo a kill
  rank <id,id,...> [--why "reason"]          order the finalists, best first; --why when the order departs from shortlist

Tests (kill criteria are written before the test runs and cannot be edited afterwards)
  test add <idea> --kind ${TEST_KINDS.join('|')} --question "..." --method "..." --kill "<one condition, with a number>"
           --counts "what counts towards it" --excludes "what does not count" [--one-condition]
  test result <test-id> --outcome ${TEST_OUTCOMES.join('|')} --result "..." --artifact <path in the run>
           [--deviation "how the method was not followed" [--deviation-ok "why it still answers"]]
  kit <test-id>                              write the conversation kit of a demand test (tests/<id>/kit.md)

Demo videos (one per finalist, to help choose; the product is simulated and the video says so)
  demo new <id>                              prepare runs/<slug>/demo/<id>/ (scenes.html, style.css, script.js, demo.json)
  demo stills <id> --at 3,12,40              film a few instants to check the page
  demo render <id> [--browser-encode]        film it: demo.mp4 (needs Chrome or Edge; uses ffmpeg when installed)

Cost (tokens reported by each agent when it finishes)
  cost add --stage ${COST_STAGES.join('|')} --agent <name> --tokens <n> [--model <name>] [--note "..."]
  cost                                       totals per stage and model

Known products (shared by all runs, in known/)
  known search <words...>                    existing products matching the words (best first), with the age of the check
  known add --name "..." --url <url> --does "..." --adoption "..." [--customers "..."] [--idea I3]
  known candidates <run-slug>                list the sources behind a run's "already exists" kills, to add by hand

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
      schema: 6, slug, title: typeof opt.title === 'string' ? opt.title : slug, lang,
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
      ...(moated(state) ? { problems: loadProblems(slug).length } : {}),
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
    if (moated(state)) console.log(`  problems: ${summary.problems} proven`);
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
    const problems = moated(state) ? loadProblems(slug) : [];
    if (moated(state) && !problems.length) throw new VFError('No proven problem yet. Ideas start from problems people voice or already pay for: vf problems import <file.json> first.');
    const seen = new Map(loadIdeas(slug).map((i) => [i.title.toLowerCase().trim(), i.id]));
    const added = [];
    const skipped = [];
    for (const it of items) {
      if (!nonEmpty(it?.title) || !nonEmpty(it?.pitch) || it.pitch.trim().length < 30) { skipped.push(`${it?.title ?? '(no title)'}: needs a title and a pitch of >= 30 chars`); continue; }
      if ((state.schema ?? 2) >= 4 && !['customer', 'problem', 'product', 'vision'].every((k) => nonEmpty(it.card?.[k]))) { skipped.push(`${it.title}: needs a card with customer, problem, product and vision in plain words`); continue; }
      const problem = moated(state) ? problems.find((x) => x.id === it.problem_id) : null;
      if (moated(state) && !problem) { skipped.push(`${it.title}: problem_id ${it.problem_id ?? '(missing)'} is not in problems.json`); continue; }
      const gap = moated(state) ? softwareGap(it.card) : null;
      if (gap) { skipped.push(`${it.title}: ${gap}`); continue; }
      const key = it.title.toLowerCase().trim();
      if (seen.has(key)) { skipped.push(`${it.title}: same title as ${seen.get(key)}`); continue; }
      const idea = blankIdea(nextIdeaId(slug), it, problem);
      saveIdea(slug, idea);
      seen.set(key, idea.id);
      added.push(idea.id);
    }
    saveState(slug, state, `imported ${added.length} ideas from ${path.basename(file)}`);
    console.log(`Imported ${added.length} ideas${added.length ? ` (${added[0]}..${added.at(-1)})` : ''}.`);
    for (const s of skipped) console.log(`  skipped — ${s}`);
  },

  problems({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const state = requireLocked(slug);
    if (!moated(state)) throw new VFError('This run was created before problems were collected first; it keeps its own rules.');
    const all = loadProblems(slug);
    if (!pos.length) {
      if (!all.length) return console.log('No problem recorded.');
      for (const x of [...all].sort((a, b) => b.level - a.level)) console.log(`${x.id} need ${x.level}/3 — ${x.title} (${x.who})${x.workaround ? `\n   today: ${x.workaround}` : ''}`);
      return;
    }
    if (pos[0] !== 'import' || !pos[1]) throw new VFError('Usage: problems [import <file.json>]');
    const items = readJSON(path.resolve(pos[1]));
    if (!Array.isArray(items)) throw new VFError('The file must contain a JSON array of {title, who, problem, workaround, level, evidence}.');
    const skipped = [];
    let added = 0;
    for (const it of items) {
      const id = `P${Math.max(0, ...all.map((x) => Number(x.id.slice(1)))) + 1}`;
      const pb = { id, title: it?.title, who: it?.who, problem: it?.problem, workaround: it?.workaround ?? '', level: it?.level, evidence: Array.isArray(it?.evidence) ? it.evidence : [] };
      const errs = lintProblem(slug, pb);
      if (nonEmpty(pb.title) && all.some((x) => x.title.toLowerCase().trim() === pb.title.toLowerCase().trim())) errs.push('same title as a recorded problem');
      if (errs.length) { skipped.push(`${pb.title ?? '(no title)'}: ${errs.join('; ')}`); continue; }
      all.push(pb);
      added++;
    }
    writeJSON(p(slug, 'problems.json'), all);
    saveState(slug, state, `imported ${added} problems from ${path.basename(pos[1])}`);
    console.log(`Imported ${added} problems (${all.length} in total).`);
    for (const x of skipped) console.log(`  skipped — ${x}`);
  },

  shortlist({ opt }) {
    const slug = resolveSlug(opt.run);
    if (!moated(loadState(slug))) throw new VFError('This run has no moat grade; it keeps its own rules.');
    const live = loadIdeas(slug).filter((i) => i.status !== 'killed').sort(compareIdeas);
    if (!live.length) return console.log('No live idea.');
    console.log('need · moat · potential (selection order)');
    for (const i of live) { const [n, m, q] = grades(i); console.log(`${n}/3 · ${m}/3 · ${q}/3  ${i.id} ${i.title} [${i.status}]${eligible(i) ? '' : '  cannot be a finalist'}`); }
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
      // The most common way a proven need was lost: a bigger-looking idea was preferred to it.
      const passed = moated(state) && to === 'finalist' && !nonEmpty(opt.why)
        ? loadIdeas(slug).filter((o) => o.id !== id && !pos.includes(o.id) && eligible(o) && compareIdeas(o, idea) < 0
          && (o.status === 'attacked' || (o.killed?.stage === 'selection' && o.killed.from === 'attacked'))) : [];
      if (passed.length) { console.log(`${id}: NOT advanced to finalist\n   - ${passed.map((o) => o.id).join(', ')} comes first on need, then moat, then potential. Advance it first, or say why not: --why "..."`); failed = true; continue; }
      const from = idea.status;
      idea.status = to;
      saveIdea(slug, idea, `${from} -> ${to}${to === 'finalist' && nonEmpty(opt.why) ? ` (out of order: ${opt.why})` : ''}`);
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
    if (moated(state)) {
      const order = ids.map((id) => finalists.find((i) => i.id === id));
      const bad = order.findIndex((i, k) => k > 0 && compareIdeas(i, order[k - 1]) < 0);
      if (bad > 0 && !nonEmpty(opt.why)) throw new VFError(`${ids[bad]} comes before ${ids[bad - 1]} on need, then moat, then potential. Rank it higher, or say why not (for example a test result): --why "..."`);
      if (bad > 0) state.rank_reason = opt.why.trim(); else delete state.rank_reason;
    }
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
      const kill = str(opt.kill, 'kill');
      const strict = (state.schema ?? 2) >= 5;
      if (strict) {
        if (!/\d/.test(kill)) throw new VFError('--kill needs a number or a count decided in advance ("fewer than 4 of 20 ..."). "Results are disappointing" is not a criterion.');
        if (/\s(et|and)\s/i.test(kill) && !opt['one-condition']) {
          throw new VFError('--kill joins conditions with "et"/"and": the test then passes as soon as ONE of them fails, and the question stays open. Register one test per condition. If the "and" is inside a single condition, add --one-condition.');
        }
        for (const k of ['counts', 'excludes']) if (!nonEmpty(opt[k]) || opt[k].trim().length < 10) throw new VFError(`--${k} "..." is required: say what ${k === 'counts' ? 'counts' : 'does not count'} towards the kill criterion, so the result cannot be read two ways.`);
      }
      const n = loadTests(slug).filter((t) => t.idea === idea.id).length + 1;
      const t = {
        id: `${idea.id}-T${n}`, idea: idea.id, kind: opt.kind,
        question: str(opt.question, 'question'), method: str(opt.method, 'method'), kill_criteria: kill,
        ...(strict ? { counts: opt.counts.trim(), excludes: opt.excludes.trim() } : {}),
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
      if (nonEmpty(opt.deviation)) done.deviation = opt.deviation.trim();
      if (nonEmpty(opt['deviation-ok'])) done.deviation_ok = opt['deviation-ok'].trim();
      const errs = lintTest(slug, done, new Set(loadIdeas(slug).map((i) => i.id)), state.schema);
      if (errs.length) throw new VFError(`Result NOT recorded:\n${errs.map((e) => `   - ${e}`).join('\n')}`);
      writeJSON(file, done);
      saveState(slug, state, `test ${t.id}: ${opt.outcome}`);
      return console.log(`${t.id}: ${opt.outcome} recorded.${opt.outcome === 'fail' ? ` The kill criterion was met: kill ${t.idea} (--stage test) unless you can say why not.` : ''}`);
    }
    throw new VFError('Usage: test add <idea> ... | test result <test-id> ...');
  },

  kit({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const file = p(slug, 'tests', String(pos[0]), 'test.json');
    if (!pos[0] || !fs.existsSync(file)) throw new VFError(`Unknown test ${pos[0]}.`);
    const t = readJSON(file);
    if (t.kind !== 'demand') throw new VFError(`${t.id} is a "${t.kind}" test. A kit is for demand tests, which only the human can run.`);
    const out = p(slug, 'tests', t.id, 'kit.md');
    if (fs.existsSync(out)) throw new VFError(`tests/${t.id}/kit.md already exists. Edit it instead.`);
    const idea = loadIdea(slug, t.idea);
    const fr = loadState(slug).lang !== 'en';
    fs.writeFileSync(out, fr ? kitFr(t, idea, slug) : kitEn(t, idea, slug));
    console.log(`Wrote runs/${slug}/tests/${t.id}/kit.md. Fill its "who to contact" and "questions" sections from the card and the attack, then hand it to the human. Their notes go to runs/${slug}/human/${t.id}.md.`);
  },

  async demo({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const [sub, id] = pos;
    if (!['new', 'stills', 'render'].includes(sub) || !id) throw new VFError('Usage: demo new|stills|render <id>');
    const idea = loadIdea(slug, id);
    if (idea.status !== 'finalist') throw new VFError(`${id} is "${idea.status}". Demo videos are for standing finalists.`);
    const dir = demoDir(slug, id);
    const rel = `runs/${slug}/demo/${id}`;
    if (sub === 'new') {
      if (fs.existsSync(dir)) throw new VFError(`${rel}/ already exists. Edit its files, then: vf demo render ${id}`);
      fs.mkdirSync(dir, { recursive: true });
      writeJSON(path.join(dir, 'demo.json'), { objection: '', sources: [] });
      for (const f of ['scenes.html', 'style.css', 'script.js']) fs.writeFileSync(path.join(dir, f), '');
      return console.log(`Created ${rel}/. Write scenes.html, style.css and script.js (${DEMO_SECONDS} s, the closing card is added from the registers), then: vf demo stills ${id} --at 3,12,25,40`);
    }
    if (!fs.existsSync(path.join(dir, 'scenes.html')) || !nonEmpty(fs.readFileSync(path.join(dir, 'scenes.html'), 'utf8'))) throw new VFError(`${rel}/scenes.html is missing or empty. Start with: vf demo new ${id}`);
    if (!readJSON(path.join(dir, 'demo.json'), {}).sources?.length) throw new VFError(`${rel}/demo.json: list in "sources" the run files or links behind every fact shown.`);
    buildPage(slug, idea);
    const at = sub === 'stills' ? list(opt.at).map(Number) : null;
    if (at && (!at.length || at.some((x) => !(x >= 0 && x <= DEMO_SECONDS)))) throw new VFError(`--at takes instants between 0 and ${DEMO_SECONDS}, for example --at 3,12,40`);
    const files = await renderDemo(slug, id, { stills: at, ffmpeg: !opt['browser-encode'] });
    if (!at) saveState(slug, loadState(slug), `demo video of ${id} filmed`);
    for (const x of files) console.log(`Wrote ${path.relative(ROOT, x).split(path.sep).join('/')}`);
  },

  cost({ pos, opt }) {
    const slug = resolveSlug(opt.run);
    const rows = loadCost(slug);
    if (pos[0] === 'add') {
      if (!COST_STAGES.includes(opt.stage)) throw new VFError(`--stage must be one of ${COST_STAGES.join(', ')}`);
      const tokens = Number(opt.tokens);
      if (!Number.isInteger(tokens) || tokens <= 0) throw new VFError('--tokens must be a positive whole number (the agent\'s reported token count).');
      rows.push({ at: now(), stage: opt.stage, agent: str(opt.agent, 'agent'), model: nonEmpty(opt.model) ? opt.model : 'unknown', tokens, ...(nonEmpty(opt.note) ? { note: opt.note } : {}) });
      writeJSON(p(slug, 'cost.json'), rows);
      return console.log(`Recorded ${tokens} tokens (${opt.stage}, ${opt.agent}).`);
    }
    if (!rows.length) return console.log('No cost recorded. After each agent finishes: vf cost add --stage ... --agent ... --tokens <n>');
    const by = {};
    for (const r of rows) { const k = `${r.stage} · ${r.model}`; by[k] = by[k] ?? { n: 0, tokens: 0 }; by[k].n++; by[k].tokens += r.tokens; }
    for (const [k, v] of Object.entries(by)) console.log(`${k.padEnd(28)} ${String(v.n).padStart(3)} agents  ${v.tokens.toLocaleString('en-US').padStart(12)} tokens`);
    console.log(`${'total'.padEnd(28)} ${String(rows.length).padStart(3)} agents  ${rows.reduce((a, r) => a + r.tokens, 0).toLocaleString('en-US').padStart(12)} tokens (agents only, not the orchestrating session)`);
  },

  known({ pos, opt }) {
    const sub = pos[0];
    if (sub === 'search') {
      const words = pos.slice(1).flatMap((w) => plainWords(w).split('-')).filter((w) => w.length > 2);
      if (!words.length) throw new VFError('Usage: known search <words...>');
      // Ranked by how many of the words appear (prefix match, so "assure" finds "assurance").
      const stem = (w) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 3)) : w);
      const hits = loadKnown()
        .map((k) => { const hay = plainWords([k.name, k.does, k.customers, k.url].join(' ')); return { k, n: words.filter((w) => hay.includes(stem(w))).length }; })
        .filter((h) => h.n > 0).sort((x, y) => y.n - x.n).slice(0, 10).map((h) => h.k);
      if (!hits.length) return console.log('No known product matches. Search the web, then add what you find: vf known add ...');
      for (const k of hits) {
        const age = knownAge(k);
        console.log(`${k.name} — ${k.url}\n   does: ${k.does}\n   adoption: ${k.adoption}${k.customers ? `\n   customers: ${k.customers}` : ''}\n   checked ${k.checked} (${age} days ago${age > KNOWN_STALE_DAYS ? ', STALE: check again before relying on it' : ''})${k.run ? `, run ${k.run}${k.idea ? ` ${k.idea}` : ''}` : ''}`);
      }
      return;
    }
    if (sub === 'add') {
      const name = str(opt.name, 'name');
      const url = str(opt.url, 'url');
      if (!/^https?:\/\//.test(url)) throw new VFError('--url must be the product page (http or https).');
      const adoption = str(opt.adoption, 'adoption');
      if (adoption.length < 20) throw new VFError('--adoption must say what shows it is used: named customers, funding, downloads, stars (>= 20 chars).');
      const slugName = knownSlug(name);
      if (!slugName) throw new VFError('--name is empty once normalised.');
      const f = path.join(KNOWN_DIR, `${slugName}.json`);
      const prev = readJSON(f, null);
      const entry = {
        name, url, does: str(opt.does, 'does'), adoption,
        customers: nonEmpty(opt.customers) ? opt.customers.trim() : (prev?.customers ?? ''),
        checked: now().slice(0, 10), run: getActive() ?? prev?.run ?? null, idea: nonEmpty(opt.idea) ? opt.idea : (prev?.idea ?? null),
        ...(prev ? { previously_checked: prev.checked } : {}),
      };
      writeJSON(f, entry);
      return console.log(`${prev ? 'Updated' : 'Added'} known/${slugName}.json`);
    }
    if (sub === 'candidates') {
      // Lists what a run's "already exists" kills rest on. The product's name is not in the files
      // (an evidence source is often a newspaper), so the manager reads this and runs "known add".
      const slug = resolveSlug(pos[1] || opt.run);
      for (const i of loadIdeas(slug)) {
        const ex = i.screen?.exists;
        if (!(i.status === 'killed' && ex?.verdict === 'fail' && nonEmpty(ex.adoption))) continue;
        console.log(`${i.id} ${i.title}\n   adoption: ${ex.adoption}`);
        for (const id of ex.evidence ?? []) { const e = (i.evidence ?? []).find((x) => x.id === id); if (e?.url) console.log(`   ${id} ${e.url}\n      ${String(e.claim).slice(0, 220)}`); }
      }
      return;
    }
    throw new VFError('Usage: known search <words...> | known add ... | known candidates <run-slug>');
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
  await fn(parseArgs(rest));
} catch (e) {
  if (e instanceof VFError) { console.error(`vf: ${e.message}`); process.exitCode = process.exitCode || 1; }
  else throw e;
}

function kitFr(t, idea, slug) {
  return `# Kit de test de demande — ${t.id} (${idea.title})

À mener par toi : l'agent ne contacte personne. Tes notes brutes vont dans \`runs/${slug}/human/${t.id}.md\` ; c'est le seul document qui peut fermer ce test.

## Ce qu'on cherche à savoir
${t.question}

**Critère d'échec (écrit avant, non modifiable) :** ${t.kill_criteria}
${t.counts ? `\n- Compte : ${t.counts}\n- Ne compte pas : ${t.excludes}\n` : ''}
**Méthode prévue :** ${t.method}

## Qui contacter
<!-- À remplir par le manager à partir de la fiche (client, qui paie, premiers clients) : des profils, pas des noms inventés. -->
- Profil 1 :
- Profil 2 :
- Où les trouver (sans démarchage de masse) :

## Questions
<!-- 5 questions sur ce qu'ils ont déjà fait et payé, pas sur ce qu'ils feraient. Jamais « aimeriez-vous ». -->
1. La dernière fois que [le problème] est arrivé, que s'est-il passé ?
2. Qu'avez-vous fait pour le régler ? Qu'est-ce que ça vous a coûté (temps, argent) ?
3. Payez-vous déjà quelque chose pour ça ? Combien, sur quel budget ?
4. Qui décide d'un achat de ce type ?
5. (Engagement) Accepteriez-vous [un essai / un rendez-vous avec le décideur / une lettre d'intention] ?

## Règles
- Un compliment n'est pas un achat. « C'est génial » ne compte pas.
- Ne présente pas l'idée avant la question 4 : écoute d'abord ce qu'ils font déjà.
- Note les mots exacts, pas ton interprétation.

## Grille (à recopier dans human/${t.id}.md)

| # | Date | Rôle | A déjà eu le problème (fait daté) | Dépense actuelle | Engagement demandé | Réponse |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
`;
}

function kitEn(t, idea, slug) {
  return `# Demand test kit — ${t.id} (${idea.title})

You run this: the agent contacts nobody. Your raw notes go to \`runs/${slug}/human/${t.id}.md\`; only that file can close this test.

## What we want to know
${t.question}

**Kill criterion (written before, cannot change):** ${t.kill_criteria}
${t.counts ? `\n- Counts: ${t.counts}\n- Does not count: ${t.excludes}\n` : ''}
**Planned method:** ${t.method}

## Who to contact
<!-- Filled by the manager from the card (customer, payer, first customers): profiles, no invented names. -->
- Profile 1:
- Profile 2:
- Where to find them (no mass outreach):

## Questions
<!-- 5 questions about what they already did and paid, not what they would do. Never "would you like". -->
1. The last time [the problem] happened, what happened?
2. What did you do about it? What did it cost (time, money)?
3. Do you already pay for something for this? How much, from which budget?
4. Who decides on a purchase like this?
5. (Commitment) Would you agree to [a trial / a meeting with the decision maker / a letter of intent]?

## Rules
- Praise is not a purchase. "Great idea" does not count.
- Do not pitch before question 4: first listen to what they already do.
- Write down their exact words, not your interpretation.

## Grid (copy into human/${t.id}.md)

| # | Date | Role | Had the problem (dated fact) | Current spend | Commitment asked | Answer |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
`;
}
