// The funnel: criteria first, ideas move forward or die only with the material that justifies it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { sandbox, seeded, passScreen, passAttack, SRC, CRITERIA, IDEAS, PROBLEMS, MOAT, ATTACK_MD } from './helpers.mjs';

test('ideas cannot be imported before criteria are locked, and criteria cannot drift', () => {
  const s = sandbox();
  try {
    assert.equal(s.vf('init', 'civic', '--title', 'Civic').code, 0);
    const inbox = path.join(s.root, 'runs/civic/inbox/a.json');
    s.file('runs/civic/inbox/a.json', IDEAS);
    const early = s.vf('ideas', 'import', inbox);
    assert.equal(early.code, 1);
    assert.match(early.out, /Criteria are not locked/);
    assert.match(s.vf('criteria', 'lock').out, /criteria\.json is empty/);
    s.file('runs/civic/criteria.json', CRITERIA);
    assert.match(s.vf('criteria', 'lock').out, /brief\.md is empty/);
    s.file('runs/civic/brief.md', 'the brief');
    s.file('runs/civic/criteria.json', [CRITERIA[1]]);
    assert.match(s.vf('criteria', 'lock').out, /at least one criterion must be eliminatory/);
    s.file('runs/civic/criteria.json', CRITERIA);
    assert.equal(s.vf('criteria', 'lock').code, 0);
    // ideas start from proven problems, not the other way round
    assert.match(s.vf('ideas', 'import', inbox).out, /No proven problem yet/);
    s.file('runs/civic/inbox/p.json', PROBLEMS);
    assert.match(s.vf('problems', 'import', path.join(s.root, 'runs/civic/inbox/p.json')).out, /Imported 2 problems/);
    assert.match(s.vf('ideas', 'import', inbox).out, /Imported 4 ideas \(I1\.\.I4\)/);
    assert.match(s.vf('ideas', 'import', inbox).out, /Imported 0 ideas/);
    // criteria edited after the lock: lint fails and nothing can advance until it is resolved
    s.file('runs/civic/criteria.json', [...CRITERIA, { id: 'C3', text: 'new', kind: 'want', source: 'assumption' }]);
    assert.match(s.vf('lint').out, /changed after it was locked/);
    assert.equal(s.vf('advance', 'I1').code, 1);
    assert.equal(s.vf('criteria', 'lock').code, 1);
    assert.equal(s.vf('criteria', 'lock', '--relock', 'organisers published weights').code, 0);
    assert.equal(s.vf('lint').code, 0);
  } finally { s.cleanup(); }
});

test('screen: advancing needs the three checks; killing needs a failed check and its proof (schema 5 run)', () => {
  const s = seeded(5);
  try {
    const blocked = s.vf('advance', 'I1');
    assert.equal(blocked.code, 1);
    assert.match(blocked.out, /at least 2 search queries/);
    passScreen(s, 'I1');
    assert.match(s.vf('advance', 'I1').out, /I1 -> screened/);

    // "user: pass" without evidence is refused
    s.edit('runs/civic/ideas/I2.json', (i) => {
      i.screen.exists = { verdict: 'pass', note: 'n', queries: ['a', 'b'], evidence: [] };
      i.screen.user = { verdict: 'pass', note: 'surely', evidence: [] };
      i.screen.fit = { verdict: 'pass', note: 'n', criteria: ['C1'] };
    });
    const adv = s.vf('advance', 'I2').out;
    assert.match(adv, /"pass" needs at least one evidence item/);
    // tension and market must have been looked at: not found is allowed, not searched is not
    assert.match(adv, /screen\.tension: without a "pass", list at least 2 queries/);
    assert.match(adv, /market: note is empty/);
    // a project, not a feature: the card must say who pays, and the potential must be graded
    assert.match(adv, /card\.payer: missing/);
    assert.match(adv, /potential: note is empty/);
    s.edit('runs/civic/ideas/I2.json', (i) => { i.screen.tension.queries = ['forum form help', 'reddit town hall form']; });

    // a kill without a failed check is refused
    const noFail = s.vf('kill', 'I2', '--stage', 'screen', '--reason', 'I do not like this idea much');
    assert.equal(noFail.code, 1);
    assert.match(noFail.out, /no screen check has verdict "fail"/);
    // "already exists" needs the existing solution's url
    s.edit('runs/civic/ideas/I2.json', (i) => { i.screen.exists.verdict = 'fail'; i.screen.user.verdict = 'unknown'; });
    assert.match(s.vf('kill', 'I2', '--stage', 'screen', '--reason', 'Three tools already explain forms').out, /must point to the existing solution/);
    s.edit('runs/civic/ideas/I2.json', (i) => { i.evidence.push(SRC('E1')); i.screen.exists.evidence = ['E1']; });
    // an existing project nobody uses does not kill: the kill must show the customer is really served
    assert.match(s.vf('kill', 'I2', '--stage', 'screen', '--reason', 'Three tools already explain forms').out, /needs "adoption"/);
    s.edit('runs/civic/ideas/I2.json', (i) => { i.screen.exists.adoption = 'Used by 300 town halls according to its customer page'; });
    assert.equal(s.vf('kill', 'I2', '--stage', 'screen', '--reason', 'Three tools already explain forms').code, 0);
    assert.equal(s.vf('advance', 'I2').code, 1);

    // an off-brief kill must cite the criterion
    s.edit('runs/civic/ideas/I3.json', (i) => { i.screen.fit = { verdict: 'fail', note: 'nothing to do with administration', criteria: [] }; i.screen.tension.queries = ['a', 'b']; });
    assert.match(s.vf('kill', 'I3', '--stage', 'screen', '--reason', 'Unrelated to the brief entirely').out, /must cite the criterion/);
    s.edit('runs/civic/ideas/I3.json', (i) => { i.screen.fit.criteria = ['C1']; });
    assert.equal(s.vf('kill', 'I3', '--stage', 'screen', '--reason', 'Unrelated to the brief entirely').code, 0);

    // dedupe needs the other idea
    assert.equal(s.vf('kill', 'I4', '--stage', 'dedupe', '--reason', 'Same as the permit tracker').code, 1);
    assert.equal(s.vf('kill', 'I4', '--stage', 'dedupe', '--reason', 'Same as the permit tracker', '--duplicate-of', 'I1').code, 0);

    // a re-screen can kill an idea that had first been advanced, and it then no longer counts as having passed
    s.edit('runs/civic/ideas/I1.json', (i) => { i.evidence.push(SRC('E2')); i.screen.exists = { verdict: 'fail', note: 'found on second look', queries: ['a', 'b'], evidence: ['E2'], adoption: 'Deployed in 40 cities per its case studies' }; });
    assert.equal(s.vf('kill', 'I1', '--stage', 'screen', '--reason', 'A closer look found the same product').code, 0);
    assert.equal(JSON.parse(s.vf('status', '--json').out).funnel.screened, 0);

    // tension levels: an article is level 1; level 2 needs a user's own words read in full; level 2 market needs a dated signal
    s.edit('runs/civic/ideas/I3.json', (i) => {
      i.evidence.push(SRC('E1'), SRC('E2', { type: 'user-voice', read: 'snippet' }));
      i.screen.tension = { verdict: 'pass', level: 2, note: 'people complain', queries: [], evidence: ['E1', 'E2'] };
      i.market = { level: 2, note: 'investor request', evidence: ['E1'] };
    });
    const lv = s.vf('lint').out;
    assert.match(lv, /I3 screen\.tension: level >= 2 needs a user speaking in their own words/);
    assert.match(lv, /I3 market: level 2 needs a dated signal/);
    s.edit('runs/civic/ideas/I3.json', (i) => { i.evidence[1].read = 'full'; i.evidence[0].date = '2026-09'; });
    assert.equal(s.vf('lint').code, 0, s.vf('lint').out);

    // revive restores the previous status
    assert.match(s.vf('revive', 'I3', '--reason', 'criterion misread').out, /revived to "new"/);
    assert.equal(s.json('runs/civic/ideas/I3.json').killed, null);
  } finally { s.cleanup(); }
});

test('two-pass screen: an idea can be set aside after the first pass, but only with a graded potential (schema 5 run)', () => {
  const s = seeded(5);
  try {
    // not graded at all: the comparison rests on nothing
    const refused = s.vf('kill', 'I2', '--stage', 'selection', '--reason', 'Weaker than I1 on potential: one town only');
    assert.equal(refused.code, 1);
    assert.match(refused.out, /set aside before the full screen, but potential has no note/);
    s.edit('runs/civic/ideas/I2.json', (i) => { i.potential = { level: 1, note: 'One town hall, a few hundred residents a year' }; });
    // tension and market were never searched, and that is accepted for an idea set aside
    assert.match(s.vf('kill', 'I2', '--stage', 'selection', '--reason', 'Weaker than I1 on potential: one town only').out, /I2 killed at selection/);
    assert.equal(s.vf('lint').code, 0);
  } finally { s.cleanup(); }
});

test('attack, tests and ranking: pre-registered kill criteria, artifacts, demand needs the human', () => {
  const s = seeded();
  try {
    passScreen(s, 'I1');
    s.vf('advance', 'I1');
    assert.match(s.vf('advance', 'I1').out, /attack\/I1\.md is missing/);
    assert.match(s.vf('test', 'add', 'I1', '--kind', 'data', '--question', 'q', '--method', 'm', '--kill', 'k').out, /survived the attack/);
    // an attack kill needs a real attack record and the evidence that kills
    s.file('runs/civic/attack/I1.md', ATTACK_MD);
    s.edit('runs/civic/ideas/I1.json', (i) => { i.attack = { strongest_against: 'short' }; });
    assert.equal(s.vf('kill', 'I1', '--stage', 'attack', '--reason', 'An incumbent ships exactly this').code, 1);
    passAttack(s, 'I1');
    assert.match(s.vf('kill', 'I1', '--stage', 'attack', '--reason', 'An incumbent ships exactly this').out, /must cite the evidence that kills it/);
    assert.match(s.vf('advance', 'I1').out, /I1 -> attacked/);

    const add = s.vf('test', 'add', 'I1', '--kind', 'data', '--question', 'Is permit status exposed as open data?', '--method', 'Query 5 municipal portals', '--kill', 'Fewer than 2 of 5 portals expose a status field', '--counts', 'a portal page showing a status field', '--excludes', 'PDF archives without a status');
    assert.match(add.out, /Registered I1-T1/);
    assert.equal(s.json('runs/civic/tests/I1-T1/test.json').kill_criteria, 'Fewer than 2 of 5 portals expose a status field');
    // a result needs an existing artifact inside the run
    assert.equal(s.vf('test', 'result', 'I1-T1', '--outcome', 'pass', '--result', '3 of 5', '--artifact', 'tests/I1-T1/out.csv').code, 1);
    assert.equal(s.vf('test', 'result', 'I1-T1', '--outcome', 'pass', '--result', '3 of 5', '--artifact', '../../x').code, 1);
    s.file('runs/civic/tests/I1-T1/out.csv', 'portal,status\n');
    assert.equal(s.vf('test', 'result', 'I1-T1', '--outcome', 'pass', '--result', '3 of 5 portals expose it', '--artifact', 'tests/I1-T1/out.csv').code, 0);
    assert.match(s.vf('test', 'result', 'I1-T1', '--outcome', 'fail', '--result', 'x', '--artifact', 'tests/I1-T1/out.csv').out, /already has a result/);

    // demand can only be closed with human-supplied material
    s.vf('test', 'add', 'I1', '--kind', 'demand', '--question', 'Would a town hall pay?', '--method', '5 calls', '--kill', '0 of 5 agree to a pilot', '--counts', 'a portal page showing a status field', '--excludes', 'PDF archives without a status');
    assert.match(s.vf('test', 'result', 'I1-T2', '--outcome', 'pass', '--result', 'they would', '--artifact', 'tests/I1-T1/out.csv').out, /supplied by the human/);
    s.file('runs/civic/human/calls.md', 'raw notes');
    assert.equal(s.vf('test', 'result', 'I1-T2', '--outcome', 'pass', '--result', '2 of 5 agreed', '--artifact', 'human/calls.md').code, 0);

    // killed at test needs a failed test
    assert.match(s.vf('kill', 'I1', '--stage', 'test', '--reason', 'The data test failed badly').out, /no test of this idea has outcome "fail"/);

    assert.match(s.vf('rank', 'I1').out, /not a finalist/);
    s.vf('advance', 'I1');
    assert.equal(s.vf('rank', 'I1').code, 0);
    assert.equal(s.json('runs/civic/ideas/I1.json').rank, 1);
    assert.equal(s.vf('lint').code, 0);
  } finally { s.cleanup(); }
});

test('report lists every idea with where and why it died, and what was not tested (schema 5 run)', () => {
  const s = seeded(5);
  try {
    passScreen(s, 'I1'); s.vf('advance', 'I1');
    passAttack(s, 'I1'); s.vf('advance', 'I1'); s.vf('advance', 'I1');
    s.vf('test', 'add', 'I1', '--kind', 'technical', '--question', 'Can it parse | a status page?', '--method', 'm', '--kill', 'under 80% parsed', '--counts', 'a portal page showing a status field', '--excludes', 'PDF archives without a status');
    s.file('runs/civic/tests/I1-T1/log.txt', 'ok');
    s.vf('test', 'result', 'I1-T1', '--outcome', 'pass', '--result', '9 of 10 parsed', '--artifact', 'tests/I1-T1/log.txt');
    s.edit('runs/civic/ideas/I2.json', (i) => { i.evidence.push(SRC('E1', { read: 'snippet' })); i.screen.exists = { verdict: 'fail', note: 'exists', queries: [], evidence: ['E1'], adoption: 'Used by 300 town halls according to its customer page' }; });
    s.vf('kill', 'I2', '--stage', 'screen', '--reason', 'Three tools already explain forms');
    s.vf('kill', 'I4', '--stage', 'dedupe', '--reason', 'Same as the permit tracker', '--duplicate-of', 'I1');
    s.vf('rank', 'I1');
    const rep = s.vf('report');
    assert.equal(rep.code, 0, rep.out);
    const md = s.read('runs/civic/RESULTS.md');
    assert.match(md, /\*\*4\*\* idées générées → \*\*3\*\* après dédoublonnage → \*\*1\*\* ont passé le test rapide/);
    assert.match(md, /### 1\. Permit tracker \(I1\)/);
    assert.match(md, /\*\*réussi\*\* \| 9 of 10 parsed/);
    assert.match(md, /Can it parse \\\| a status page\?/);
    assert.match(md, /\*\*Non testé\*\* : données · bat la solution évidente · la demande/);
    assert.match(md, /\*\*Tension du problème\*\* : 2\/3 — plainte directe d'utilisateurs\. Residents describe months of waiting/);
    assert.match(md, /\*\*Signal marché et technologie\*\* : 0\/2 — aucun signal trouvé/);
    assert.match(md, /\*\*En clair\*\* : They cannot see where their file is stuck/);
    assert.match(md, /- \*\*Qui paie\*\* : The town hall, on its digital services budget/);
    assert.match(md, /\*\*Potentiel\*\* : 2\/3 — vrai marché/);
    assert.match(md, /\| I1 \|.*\| 2\/3 · 2\/3 · 0\/2 \| finaliste \|/);
    assert.match(md, /\| I2 \|.*\| 0\/3 · 0\/3 · 0\/2 \| éliminée \| test rapide \| Three tools already explain forms \| \[E1\]\(https:\/\/example\.com\/E1\) \(extrait de recherche seulement\) \|/);
    assert.match(md, /\| I4 \|.*doublon \| Same as the permit tracker \(= I1\)/);
    assert.match(md, /\| I3 \|.*\| non examinée \|/);
    const st = JSON.parse(s.vf('status', '--json').out);
    assert.deepEqual(st.funnel, { generated: 4, unique: 3, unexamined: 1, screened: 1, attacked: 1, finalists: 1, standing: 1 });
    // a broken register blocks the report
    s.edit('runs/civic/ideas/I3.json', (i) => { i.status = 'finalist'; });
    assert.equal(s.vf('report').code, 1);
  } finally { s.cleanup(); }
});

test('kill criteria cannot be read two ways; a test that left its method says so', () => {
  const s = seeded();
  try {
    passScreen(s, 'I1'); s.vf('advance', 'I1'); passAttack(s, 'I1'); s.vf('advance', 'I1');
    const base = ['test', 'add', 'I1', '--kind', 'data', '--question', 'Is permit status exposed?', '--method', 'Query 5 portals'];
    const C = ['--counts', 'a portal page showing a status field', '--excludes', 'PDF archives without a status'];
    assert.match(s.vf(...base, '--kill', 'Results are disappointing', ...C).out, /needs a number/);
    assert.match(s.vf(...base, '--kill', 'Fewer than 2 of 5 portals expose it', '--counts', 'x').out, /--counts "\.\.\." is required/);
    // two conditions joined by "and": the test would pass as soon as one fails
    assert.match(s.vf(...base, '--kill', 'Fewer than 2 of 5 portals expose it and no API exists for 3 of them', ...C).out, /one test per condition/);
    assert.match(s.vf(...base, '--kill', 'Fewer than 2 of 5 portals expose status and date together', ...C, '--one-condition').out, /Registered I1-T1/);
    assert.equal(s.json('runs/civic/tests/I1-T1/test.json').excludes, 'PDF archives without a status');
    // a deviation from the method: inconclusive, or a pass with the reason it still answers
    s.file('runs/civic/tests/I1-T1/out.csv', 'portal,status\n');
    const r = ['test', 'result', 'I1-T1', '--result', '3 of 5', '--artifact', 'tests/I1-T1/out.csv', '--deviation', 'Only 4 portals reachable; the fifth replaced by a neighbour town'];
    assert.match(s.vf(...r, '--outcome', 'pass').out, /Record "inconclusive", or give --deviation-ok/);
    assert.equal(s.vf(...r, '--outcome', 'pass', '--deviation-ok', 'The neighbour town uses the same portal software').code, 0);
    assert.equal(s.json('runs/civic/tests/I1-T1/test.json').deviation_ok, 'The neighbour town uses the same portal software');
    s.vf('advance', 'I1');
    s.vf('rank', 'I1');
    s.vf('report');
    assert.match(s.read('runs/civic/RESULTS.md'), /écart à la méthode : Only 4 portals/);
  } finally { s.cleanup(); }
});

test('demand kit: written for demand tests only, never in human/', () => {
  const s = seeded();
  try {
    passScreen(s, 'I1'); s.vf('advance', 'I1'); passAttack(s, 'I1'); s.vf('advance', 'I1');
    const C = ['--counts', 'a town hall agreeing to a dated pilot', '--excludes', 'praise, "interesting", a request for documentation'];
    s.vf('test', 'add', 'I1', '--kind', 'data', '--question', 'q?', '--method', 'm', '--kill', 'Fewer than 2 of 5', ...C);
    s.vf('test', 'add', 'I1', '--kind', 'demand', '--question', 'Would a town hall pay?', '--method', '5 calls', '--kill', '0 of 5 agree to a pilot', ...C);
    assert.match(s.vf('kit', 'I1-T1').out, /A kit is for demand tests/);
    assert.match(s.vf('kit', 'I1-T2').out, /Wrote runs\/civic\/tests\/I1-T2\/kit\.md/);
    const kit = s.read('runs/civic/tests/I1-T2/kit.md');
    assert.match(kit, /0 of 5 agree to a pilot/);
    assert.match(kit, /Ne compte pas : praise/);
    assert.match(kit, /human\/I1-T2\.md/);
    assert.match(s.vf('kit', 'I1-T2').out, /already exists/);
    // the kit itself cannot close the test: it is not under human/
    assert.match(s.vf('test', 'result', 'I1-T2', '--outcome', 'pass', '--result', 'kit ready', '--artifact', 'tests/I1-T2/kit.md').out, /supplied by the human/);
  } finally { s.cleanup(); }
});

test('known products: shared registry with proof of adoption, searched by words, stale after 90 days', () => {
  const s = seeded();
  try {
    const add = (...a) => s.vf('known', 'add', ...a);
    assert.match(add('--name', 'Permitly', '--url', 'permitly.example.com', '--does', 'x', '--adoption', 'Used by 300 town halls').out, /--url must be/);
    assert.match(add('--name', 'Permitly', '--url', 'https://permitly.example.com', '--does', 'x', '--adoption', 'popular').out, /--adoption must say/);
    assert.match(add('--name', 'Permitly', '--url', 'https://permitly.example.com', '--does', 'Tracks building permit status for residents', '--adoption', 'Used by 300 town halls per its customer page', '--idea', 'I2').out, /Added known\/permitly\.json/);
    const k = s.json('known/permitly.json');
    assert.equal(k.run, 'civic');
    assert.match(s.vf('known', 'search', 'permits', 'résidents').out, /Permitly/);
    assert.match(s.vf('known', 'search', 'insurance').out, /No known product matches/);
    s.edit('known/permitly.json', (x) => { x.checked = '2020-01-01'; });
    assert.match(s.vf('known', 'search', 'permit').out, /STALE/);
    // re-adding refreshes the check and keeps the previous date
    add('--name', 'Permitly', '--url', 'https://permitly.example.com', '--does', 'Tracks building permit status', '--adoption', 'Used by 320 town halls per its customer page');
    assert.equal(s.json('known/permitly.json').previously_checked, '2020-01-01');
  } finally { s.cleanup(); }
});

test('a thread pasted by the human counts as a user read in full; costs are recorded and reported', () => {
  const s = seeded();
  try {
    passScreen(s, 'I1');
    s.edit('runs/civic/ideas/I1.json', (i) => { i.evidence[0] = { ...i.evidence[0], artifact: 'human/voices/thread.md' }; });
    assert.match(s.vf('advance', 'I1').out, /artifact "human\/voices\/thread\.md" does not exist/);
    s.edit('runs/civic/ideas/I1.json', (i) => { i.evidence[0].artifact = 'tests/x.md'; });
    assert.match(s.vf('advance', 'I1').out, /a pasted thread must be under human\//);
    s.file('runs/civic/human/voices/thread.md', 'https://example.com/thread\nresident: I waited 7 months');
    s.edit('runs/civic/ideas/I1.json', (i) => { i.evidence[0].artifact = 'human/voices/thread.md'; });
    assert.match(s.vf('advance', 'I1').out, /I1 -> screened/);

    assert.match(s.vf('cost', 'add', '--stage', 'screen', '--agent', 'a1', '--tokens', 'lots').out, /positive whole number/);
    s.vf('cost', 'add', '--stage', 'screen', '--agent', 'a1', '--tokens', '80000', '--model', 'sonnet');
    s.vf('cost', 'add', '--stage', 'attack', '--agent', 'a2', '--tokens', '60000', '--model', 'opus');
    assert.match(s.vf('cost').out, /total\s+2 agents\s+140,000 tokens/);
    passAttack(s, 'I1'); s.vf('advance', 'I1'); s.vf('advance', 'I1'); s.vf('rank', 'I1');
    s.vf('report');
    assert.match(s.read('runs/civic/RESULTS.md'), /## Coût[\s\S]*screen \| sonnet \| 1 \|/);
  } finally { s.cleanup(); }
});

test('problems: only a need voiced by users or already paid for starts an idea, and the idea inherits its proof', () => {
  const s = seeded();
  try {
    const imp = (list) => { s.file('runs/civic/inbox/q.json', list); return s.vf('problems', 'import', path.join(s.root, 'runs/civic/inbox/q.json')).out; };
    const base = { who: 'Residents of small towns', problem: 'They queue for hours at the counter' };
    assert.match(imp([{ ...base, title: 'A', level: 1, evidence: [SRC('E1')] }]), /level must be 2 or 3/);
    assert.match(imp([{ ...base, title: 'B', level: 2, evidence: [SRC('E1')] }]), /level 2 needs a user speaking/);
    assert.match(imp([{ ...base, title: 'C', level: 3, evidence: [SRC('E1', { type: 'spend' })] }]), /level 3 needs "workaround"/);
    assert.match(imp([{ ...base, title: 'D', level: 3, workaround: 'They pay a queue sitter 15 euros', evidence: [SRC('E1', { type: 'spend', read: 'snippet' })] }]), /level 3 needs proof of the spend/);
    assert.match(imp([PROBLEMS[0]]), /same title as a recorded problem/);
    assert.match(s.vf('problems').out, /^P2 need 3\/3[\s\S]*P1 need 2\/3/);
    s.file('runs/civic/inbox/i.json', [{ ...IDEAS[0], title: 'Orphan', problem_id: 'P9' }, { ...IDEAS[0], title: 'File desk', problem_id: 'P2' }]);
    const out = s.vf('ideas', 'import', path.join(s.root, 'runs/civic/inbox/i.json')).out;
    assert.match(out, /Orphan: problem_id P9 is not in problems\.json/);
    // software only: a service is refused, and so is software nobody can start coding
    s.file('runs/civic/inbox/h.json', [{ ...IDEAS[0], title: 'Counter staff', problem_id: 'P1', card: { ...IDEAS[0].card, form: 'service' } }, { ...IDEAS[0], title: 'Vague app', problem_id: 'P1', card: { ...IDEAS[0].card, first_version: '' } }]);
    const soft = s.vf('ideas', 'import', path.join(s.root, 'runs/civic/inbox/h.json')).out;
    assert.match(soft, /Imported 0 ideas/);
    assert.match(soft, /Counter staff: card\.form must be one of saas, api, app, extension, devtool/);
    assert.match(soft, /Vague app: card\.first_version must say/);
    const i5 = s.json('runs/civic/ideas/I5.json');
    assert.equal(i5.screen.tension.level, 3);
    assert.equal(i5.evidence[0].type, 'spend');
    // a need cannot be raised without its proof
    s.edit('runs/civic/ideas/I5.json', (i) => { i.problem_id = 'P7'; });
    assert.match(s.vf('lint').out, /I5: problem_id must name a problem/);
  } finally { s.cleanup(); }
});

test('moat: level 2 needs an asset the project builds itself; no moat kills at the screen', () => {
  const s = seeded();
  try {
    const adv = (m) => { s.edit('runs/civic/ideas/I1.json', (i) => { i.screen.moat = { ...MOAT, ...m }; }); return s.vf('advance', 'I1').out; };
    passScreen(s, 'I1');
    assert.match(adv({ access: 'open' }), /available to every competitor: level 1 at most/);
    assert.match(adv({ access: 'blocked' }), /"blocked" means level 0/);
    assert.match(adv({ access: 'negotiated' }), /until the human supplies the holder's agreement/);
    assert.match(adv({ owner: '' }), /moat\.owner: missing/);
    assert.match(adv({ kind: 'none' }), /kind must be one of/);
    assert.match(adv({ evidence: [] }), /level 2 needs evidence/);
    assert.match(adv({ level: 3 }), /level 3 needs a page read in full/);
    assert.match(adv({ level: 0 }), /level 0 means the verdict is "fail"/);
    assert.match(adv({ level: 0, verdict: 'fail' }), /must be killed at screen/);
    assert.match(s.vf('kill', 'I1', '--stage', 'screen', '--reason', 'The operators own the data and sell it themselves').out, /I1 killed at screen/);
    assert.equal(s.vf('lint').code, 0, s.vf('lint').out);
    // set aside after the first pass: the moat must have been graded
    s.edit('runs/civic/ideas/I2.json', (i) => { i.potential = { level: 1, note: 'One town hall' }; });
    assert.match(s.vf('kill', 'I2', '--stage', 'selection', '--reason', 'Weaker than I3 on moat: copyable').out, /moat: note is empty/);
    // the attack finds the asset belongs to someone else: the kill at attack is accepted
    passScreen(s, 'I3'); s.vf('advance', 'I3'); passAttack(s, 'I3');
    s.edit('runs/civic/ideas/I3.json', (i) => { i.screen.moat = { ...i.screen.moat, level: 0, verdict: 'fail', access: 'blocked' }; });
    assert.match(s.vf('kill', 'I3', '--stage', 'attack', '--reason', 'The portal editor holds every timing', '--evidence', 'E9').out, /I3 killed at attack/);
    assert.equal(s.vf('lint').code, 0, s.vf('lint').out);
  } finally { s.cleanup(); }
});

test('selection: need, then moat, then potential; a big potential cannot jump the queue silently', () => {
  const s = seeded();
  try {
    s.file('runs/civic/inbox/i.json', [{ ...IDEAS[0], title: 'File desk', problem_id: 'P2' }]);
    s.vf('ideas', 'import', path.join(s.root, 'runs/civic/inbox/i.json'));
    for (const id of ['I1', 'I2', 'I5']) { passScreen(s, id); if (id !== 'I5') s.edit(`runs/civic/ideas/${id}.json`, (i) => { i.potential.level = 3; }); else s.edit('runs/civic/ideas/I5.json', (i) => { i.screen.tension = { ...i.screen.tension, level: 3, workaround: 'They pay a freelancer 300 euros per file' }; }); }
    s.edit('runs/civic/ideas/I2.json', (i) => { i.screen.moat = { ...MOAT, level: 1, verdict: 'unknown' }; });
    for (const id of ['I1', 'I2', 'I5']) { s.vf('advance', id); passAttack(s, id); s.vf('advance', id); }
    assert.match(s.vf('shortlist').out, /3\/3 · 2\/3 · 2\/3 {2}I5[\s\S]*2\/3 · 2\/3 · 3\/3 {2}I1[\s\S]*I2 .*cannot be a finalist/);
    assert.match(s.vf('advance', 'I2').out, /a finalist needs a proven need .* and a reachable moat .*here 1/);
    assert.match(s.vf('advance', 'I1').out, /I5 comes first on need/);
    // setting the better idea aside does not hide it
    s.vf('kill', 'I5', '--stage', 'selection', '--reason', 'Weaker than I1 on potential: 2 against 3');
    assert.match(s.vf('advance', 'I1').out, /I5 comes first on need/);
    s.vf('revive', 'I5', '--reason', 'need comes before potential');
    assert.match(s.vf('advance', 'I5', 'I1').out, /I5 -> finalist, I1 -> finalist/);
    assert.match(s.vf('rank', 'I1,I5').out, /I5 comes before I1 on need/);
    assert.equal(s.vf('rank', 'I1,I5', '--why', 'the data test of I5 was inconclusive').code, 0);
    assert.equal(s.vf('report').code, 0, s.vf('report').out);
    let md = s.read('runs/civic/RESULTS.md');
    assert.match(md, /\*\*Classement différent de l'ordre besoin, moat, potentiel\*\* : the data test/);
    assert.match(md, /\*\*Moat\*\* : 2\/3 — un atout rare s'accumule/);
    assert.match(md, /- \*\*Forme\*\* : saas/);
    assert.match(md, /- \*\*Ce qu'ils font ou paient aujourd'hui\*\* : They pay a freelancer/);
    assert.match(md, /## Problèmes prouvés de départ[\s\S]*\| P2 \| \*\*Permit files redone/);
    assert.match(md, /\| I5 \|.*\| 3\/3 · 2\/3 · 2\/3 · 0\/2 \| finaliste/);
    assert.equal(s.vf('rank', 'I5,I1').code, 0);
    s.vf('report');
    assert.doesNotMatch(s.read('runs/civic/RESULTS.md'), /Classement différent/);
  } finally { s.cleanup(); }
});

test('demo video: finalists only, sources required, and the closing card comes from the registers', () => {
  const s = seeded();
  try {
    assert.match(s.vf('demo', 'new', 'I1').out, /for standing finalists/);
    passScreen(s, 'I1'); s.vf('advance', 'I1'); passAttack(s, 'I1'); s.vf('advance', 'I1'); s.vf('advance', 'I1');
    assert.match(s.vf('demo', 'new', 'I1').out, /Created runs\/civic\/demo\/I1/);
    assert.match(s.vf('demo', 'new', 'I1').out, /already exists/);
    assert.match(s.vf('demo', 'render', 'I1').out, /scenes\.html is missing or empty/);
    s.file('runs/civic/demo/I1/scenes.html', '<section class="scene" data-from="0" data-to="37"><h1>Permits $& {{title}}</h1></section>');
    assert.match(s.vf('demo', 'render', 'I1').out, /list in "sources"/);
    s.file('runs/civic/demo/I1/demo.json', { objection: 'Towns <do not> expose the data', sources: ['ideas/I1.json E1'] });
    assert.match(s.vf('demo', 'stills', 'I1', '--at', '99').out, /between 0 and 45/);
    const page = s.read('runs/civic/demo/I1/demo.html');
    assert.match(page, /Permits \$& Permit tracker/);
    assert.match(page, /Démo simulée : le produit n'existe pas encore/);
    assert.match(page, /Towns &lt;do not&gt; expose the data/);
    assert.match(page, /Un atout rare s'accumule/);
    assert.match(page, /que quelqu'un paierait/);
    assert.ok(!fs.existsSync(path.join(s.root, 'runs/civic/demo/I1/demo.mp4')));
    s.file('runs/civic/demo/I1/demo.mp4', 'x');
    s.vf('rank', 'I1');
    assert.equal(s.vf('report').code, 0);
    assert.match(s.read('runs/civic/RESULTS.md'), /Vidéo de démo \(simulée\)\*\* : \[demo\/I1\/demo\.mp4\]/);
  } finally { s.cleanup(); }
});
