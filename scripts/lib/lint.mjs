// Structural rules of the funnel. They encode the honesty rules mechanically:
// an idea cannot move forward, or be killed, without the material that justifies it.
// They catch missing work, not bad work: the Venture Manager still has to read.
import fs from 'node:fs';
import {
  p, readText, hasHeading, nonEmpty, criteriaHash,
  STATUSES, KILL_STAGES, VERDICTS, SCREEN_CHECKS, EVIDENCE_TYPES, TEST_KINDS, TEST_OUTCOMES,
  loadState, loadCriteria, loadIdeas, loadTests,
} from './core.mjs';

const ORDER = { new: 0, screened: 1, attacked: 2, finalist: 3 };
// Runs created from schema 3 on also grade how much the problem hurts (tension) and whether
// the moment is right (market and technology signals). Older runs stay valid as they are.
const graded = (ctx) => (ctx.schema ?? 2) >= 3;
// From schema 4 an idea is a project, not a feature: it carries a startup card in plain words,
// a "venture" check (can this be a company or a project of its own?) and a potential grade.
const venture = (ctx) => (ctx.schema ?? 2) >= 4;
const checksOf = (ctx) => (venture(ctx) ? [...SCREEN_CHECKS, 'tension', 'venture'] : graded(ctx) ? [...SCREEN_CHECKS, 'tension'] : SCREEN_CHECKS);
const CARD_REQUIRED = ['customer', 'problem', 'product', 'payer', 'vision'];

// Potential: how big it is if it works. 0 a convenience · 1 useful to a niche ·
// 2 a real market or a strong effect on a defined population · 3 changes how a whole trade or sector works.
function ventureRules(idea) {
  const errs = [];
  for (const k of CARD_REQUIRED) {
    if (!nonEmpty(idea.card?.[k]) || idea.card[k].trim().length < 15) errs.push(`${idea.id} card.${k}: missing (say it in plain words; "unknown: <what was searched>" is allowed for payer)`);
  }
  const pt = idea.potential;
  if (!pt || ![0, 1, 2, 3].includes(pt.level)) errs.push(`${idea.id} potential: level must be 0, 1, 2 or 3`);
  else if (!nonEmpty(pt.note)) errs.push(`${idea.id} potential: note is empty (who is affected, how many, what changes for them if it works)`);
  return errs;
}
const ATTACK_HEADINGS = [
  [/strongest case against/i, 'Strongest case against'],
  [/contradict/i, 'Contradicting evidence'],
  [/kill criteria|proposed tests/i, 'Proposed tests'],
];
const ATTACK_HEADINGS_V3 = [[/technolog/i, 'Technology direction']];

// Tension: 0 nothing found · 1 reported by a third party · 2 a user says it in their own words
// (page read in full) · 3 users already pay for, or build, a workaround.
function tensionRules(idea, ids) {
  const errs = [];
  const t = idea.screen?.tension ?? {};
  const at = `${idea.id} screen.tension`;
  if (![0, 1, 2, 3].includes(t.level)) return [`${at}: level must be 0, 1, 2 or 3`];
  const ev = (t.evidence ?? []).filter((id) => ids.has(id));
  const map = new Map((idea.evidence ?? []).map((e) => [e.id, e]));
  if (t.level >= 1 && t.verdict !== 'pass') errs.push(`${at}: level ${t.level} means the verdict is "pass"`);
  if (t.level === 0 && t.verdict === 'pass') errs.push(`${at}: "pass" needs level >= 1`);
  if (t.level >= 1 && ev.length === 0) errs.push(`${at}: level ${t.level} needs evidence`);
  if (t.level >= 2 && !ev.some((id) => map.get(id).type === 'user-voice' && map.get(id).read === 'full')) {
    errs.push(`${at}: level >= 2 needs a user speaking in their own words (evidence of type user-voice, page read in full); an article about the problem is level 1`);
  }
  // An idea killed at the screen for another reason (off-brief, already exists) is not worth a tension search.
  const killedElsewhere = idea.killed?.stage === 'screen' && t.verdict !== 'fail';
  if (!killedElsewhere && t.verdict !== 'pass' && (t.queries ?? []).length < 2) errs.push(`${at}: without a "pass", list at least 2 queries run on first-hand sources (forums, reviews, issue trackers)`);
  return errs;
}

// Market and technology signal: 0 none found · 1 a general trend · 2 a dated, named signal
// (investor request for startups, comparable funding round, new regulation, new capability or price drop).
function marketRules(idea, ids, mustBeExamined) {
  const errs = [];
  const m = idea.market;
  const at = `${idea.id} market`;
  if (!m || ![0, 1, 2].includes(m.level)) return [`${at}: level must be 0, 1 or 2`];
  refs(m.evidence ?? [], ids, at, errs);
  if (m.level >= 1 && (m.evidence ?? []).length === 0) errs.push(`${at}: level ${m.level} needs evidence`);
  if (m.level === 2) {
    const map = new Map((idea.evidence ?? []).map((e) => [e.id, e]));
    if (!(m.evidence ?? []).some((id) => /^\d{4}-\d{2}/.test(String(map.get(id)?.date ?? '')))) {
      errs.push(`${at}: level 2 needs a dated signal (an evidence item with "date": "YYYY-MM" of the announcement)`);
    }
  }
  if (mustBeExamined && !nonEmpty(m.note)) errs.push(`${at}: note is empty (say what was searched and found, even if nothing)`);
  return errs;
}

export function lintCriteria(criteria, state) {
  const errs = [];
  if (!Array.isArray(criteria)) return ['criteria.json must be an array'];
  const ids = new Set();
  for (const c of criteria) {
    const at = `criterion ${c.id ?? '(no id)'}`;
    if (!/^C\d+$/.test(String(c.id))) errs.push(`${at}: id must look like C1`);
    else if (ids.has(c.id)) errs.push(`${at}: duplicate id`);
    ids.add(c.id);
    if (!nonEmpty(c.text)) errs.push(`${at}: missing text`);
    if (!['must', 'want'].includes(c.kind)) errs.push(`${at}: kind must be "must" (eliminatory) or "want" (preference)`);
    if (!nonEmpty(c.source)) errs.push(`${at}: missing source (quote of the brief, or "assumption")`);
  }
  if (state?.criteria_locked && criteriaHash(criteria) !== state.criteria_locked.hash) {
    errs.push('criteria.json changed after it was locked. Criteria are fixed before ideas exist; to change them deliberately run: vf criteria lock --relock "reason"');
  }
  return errs;
}

function lintEvidenceItems(slug, idea) {
  const errs = [];
  const ids = new Set();
  for (const e of idea.evidence ?? []) {
    const at = `${idea.id} evidence ${e.id ?? '(no id)'}`;
    if (!nonEmpty(e.id)) errs.push(`${at}: missing id`);
    else if (ids.has(e.id)) errs.push(`${at}: duplicate id`);
    ids.add(e.id);
    if (!nonEmpty(e.claim)) errs.push(`${at}: missing claim`);
    if (!EVIDENCE_TYPES.includes(e.type)) errs.push(`${at}: type must be one of ${EVIDENCE_TYPES.join(', ')}`);
    if (['source', 'user-voice'].includes(e.type)) {
      if (!/^https?:\/\//.test(String(e.url || ''))) errs.push(`${at}: ${e.type} needs a url`);
      if (!['full', 'snippet'].includes(e.read)) errs.push(`${at}: read must be "full" (page fetched) or "snippet" (search result only)`);
    }
    // A thread the human pasted (a site agents cannot read, such as Reddit) counts as read in full,
    // provided the copy is under human/ and exists.
    if (e.type === 'user-voice' && e.artifact != null) {
      if (!String(e.artifact).replace(/\\/g, '/').startsWith('human/')) errs.push(`${at}: a pasted thread must be under human/ (copied there by the human)`);
      else if (!fs.existsSync(p(slug, e.artifact))) errs.push(`${at}: artifact "${e.artifact}" does not exist`);
      else if (e.read !== 'full') errs.push(`${at}: a pasted thread was read in full: set read to "full"`);
    }
    if (e.type === 'human') {
      if (!nonEmpty(e.artifact) || !String(e.artifact).replace(/\\/g, '/').startsWith('human/')) errs.push(`${at}: human evidence needs an artifact under human/ supplied by the human`);
      else if (!fs.existsSync(p(slug, e.artifact))) errs.push(`${at}: artifact "${e.artifact}" does not exist`);
    }
  }
  return { errs, ids };
}

function refs(list, ids, at, errs) {
  if (!Array.isArray(list)) { errs.push(`${at}: evidence must be a list of evidence ids`); return []; }
  for (const id of list) if (!ids.has(id)) errs.push(`${at}: unknown evidence id ${id}`);
  return list;
}

// Requirements for having PASSED the screen (status screened or beyond).
function screenPassed(idea, ids, criteriaIds, ctx) {
  const errs = [];
  const s = idea.screen ?? {};
  if (graded(ctx)) errs.push(...marketRules(idea, ids, true));
  if (venture(ctx)) errs.push(...ventureRules(idea));
  for (const k of checksOf(ctx)) {
    const c = s[k] ?? {};
    const at = `${idea.id} screen.${k}`;
    if (!nonEmpty(c.note)) errs.push(`${at}: note is empty (say what was found)`);
    if (c.verdict === 'fail') errs.push(`${at}: verdict is "fail" — the idea must be killed at screen, not advanced`);
  }
  if ((s.exists?.queries ?? []).length < 2) errs.push(`${idea.id} screen.exists: list at least 2 search queries actually run (absence of results is only as good as the search)`);
  if (s.user?.verdict === 'pass' && refs(s.user.evidence ?? [], ids, `${idea.id} screen.user`, []).length === 0) {
    errs.push(`${idea.id} screen.user: "pass" needs at least one evidence item showing a real user with this problem; otherwise use "unknown"`);
  }
  if (s.fit?.verdict === 'pass') {
    const cited = s.fit.criteria ?? [];
    if (cited.length === 0) errs.push(`${idea.id} screen.fit: "pass" must cite the criteria ids it was checked against`);
    for (const c of cited) if (!criteriaIds.has(c)) errs.push(`${idea.id} screen.fit: unknown criterion ${c}`);
  }
  return errs;
}

function attackDone(slug, idea, ctx) {
  const errs = [];
  const a = idea.attack;
  if (!a || !nonEmpty(a.strongest_against) || a.strongest_against.trim().length < 40) {
    errs.push(`${idea.id} attack: strongest_against must state the single most likely way this fails (>= 40 chars)`);
  }
  const report = readText(p(slug, 'attack', `${idea.id}.md`));
  if (!report) errs.push(`${idea.id} attack: attack/${idea.id}.md is missing`);
  else for (const [re, name] of [...ATTACK_HEADINGS, ...(graded(ctx) ? ATTACK_HEADINGS_V3 : [])]) if (!hasHeading(report, re)) errs.push(`${idea.id} attack: report lacks a "${name}" section`);
  return errs;
}

export function lintIdea(slug, idea, ctx) {
  const { criteriaIds, ideaIds, tests } = ctx;
  const { errs, ids } = lintEvidenceItems(slug, idea);
  const at = idea.id ?? '(no id)';
  if (!/^I\d+$/.test(String(idea.id))) errs.push(`${at}: id must look like I1`);
  if (!nonEmpty(idea.title)) errs.push(`${at}: missing title`);
  if (!nonEmpty(idea.pitch) || idea.pitch.trim().length < 30) errs.push(`${at}: pitch must say who has what problem and what the idea does (>= 30 chars)`);
  if (!STATUSES.includes(idea.status)) { errs.push(`${at}: status must be one of ${STATUSES.join(', ')}`); return errs; }

  for (const k of checksOf(ctx)) {
    const c = idea.screen?.[k];
    if (!c || !VERDICTS.includes(c.verdict)) errs.push(`${at} screen.${k}: verdict must be ${VERDICTS.join('|')}`);
    else if (k !== 'fit') refs(c.evidence ?? [], ids, `${at} screen.${k}`, errs);
  }
  // Graded once the idea has been looked at; a brand-new idea has nothing to grade yet.
  // An idea set aside by comparison after the first screening pass (still "new") was never graded on
  // tension or market: that is the point of the two-pass screen. It must at least carry its potential.
  const setAside = idea.killed?.stage === 'selection' && idea.killed?.from === 'new';
  if (setAside && venture(ctx) && !nonEmpty(idea.potential?.note)) {
    errs.push(`${at}: set aside before the full screen, but potential has no note (the comparison must rest on a graded potential)`);
  }
  if (graded(ctx) && idea.status !== 'new' && idea.killed?.stage !== 'dedupe' && !setAside) {
    errs.push(...tensionRules(idea, ids));
    if (idea.killed?.stage === 'screen') errs.push(...marketRules(idea, ids, false));
  }

  // What the idea had reached: its status, or for a killed idea the status it was killed from.
  // A screen kill can come from a re-screen of an idea that had first been advanced: the failed
  // check is then the point, so the "passed the screen" requirements do not apply.
  const reached = idea.status === 'killed' ? idea.killed?.from : idea.status;
  const level = idea.status === 'killed' && idea.killed?.stage === 'screen' ? 0 : ORDER[reached] ?? 0;
  if (level >= 1) errs.push(...screenPassed(idea, ids, criteriaIds, ctx));
  if (level >= 2) errs.push(...attackDone(slug, idea, ctx));

  if (idea.status === 'killed') {
    const k = idea.killed ?? {};
    if (!KILL_STAGES.includes(k.stage)) errs.push(`${at}: killed.stage must be one of ${KILL_STAGES.join(', ')}`);
    if (!nonEmpty(k.reason) || k.reason.trim().length < 20) errs.push(`${at}: killed.reason must be a specific sentence (>= 20 chars)`);
    const ev = refs(k.evidence ?? [], ids, `${at} killed`, errs);
    if (k.stage === 'dedupe') {
      if (!ideaIds.has(k.duplicate_of) || k.duplicate_of === idea.id) errs.push(`${at}: a dedupe kill needs duplicate_of naming another idea`);
    }
    if (k.stage === 'screen') {
      const failed = checksOf(ctx).filter((c) => idea.screen?.[c]?.verdict === 'fail');
      if (failed.length === 0) errs.push(`${at}: killed at screen but no screen check has verdict "fail"`);
      for (const c of failed) if (!nonEmpty(idea.screen[c].note)) errs.push(`${at} screen.${c}: a failed check needs a note`);
      if (failed.includes('exists') && (idea.screen.exists.evidence ?? []).length === 0) {
        errs.push(`${at}: "already exists" must point to the existing solution (evidence with a url on screen.exists)`);
      }
      // A project nobody uses does not close a market: the kill must show the targeted customer is really served.
      if (venture(ctx) && failed.includes('exists') && (!nonEmpty(idea.screen.exists.adoption) || idea.screen.exists.adoption.trim().length < 20)) {
        errs.push(`${at} screen.exists: "fail" needs "adoption": the sign that the targeted customer already uses the existing solution (customers named, funding, downloads, stars). An unadopted project is competition to note, not a kill`);
      }
      if (failed.includes('fit')) {
        const cited = idea.screen.fit.criteria ?? [];
        if (cited.length === 0) errs.push(`${at}: an off-brief kill must cite the criterion it fails (screen.fit.criteria)`);
        for (const c of cited) if (!criteriaIds.has(c)) errs.push(`${at} screen.fit: unknown criterion ${c}`);
      }
    }
    if (k.stage === 'attack') {
      errs.push(...attackDone(slug, idea, ctx));
      if (ev.length === 0) errs.push(`${at}: an attack kill must cite the evidence that kills it (killed.evidence)`);
    }
    if (k.stage === 'test' && !tests.some((t) => t.idea === idea.id && t.status === 'done' && t.outcome === 'fail')) {
      errs.push(`${at}: killed at test but no test of this idea has outcome "fail"`);
    }
  } else if (idea.killed) errs.push(`${at}: has a killed record but status is "${idea.status}"`);

  if (idea.rank != null && (idea.status !== 'finalist' || !Number.isInteger(idea.rank) || idea.rank < 1)) {
    errs.push(`${at}: only finalists carry a rank (positive integer)`);
  }
  return errs;
}

// From schema 5 a kill criterion says what counts and what does not, and a result that departs from
// the method says so (deviation); a pass or fail despite a deviation must say why it still answers.
export function lintTest(slug, t, ideaIds, schema = 2) {
  const errs = [];
  const at = `test ${t.id ?? '(no id)'}`;
  if (schema >= 5) for (const k of ['counts', 'excludes']) if (!nonEmpty(t[k])) errs.push(`${at}: missing ${k} (what ${k === 'counts' ? 'counts' : 'does not count'} towards the kill criterion)`);
  if (t.status === 'done' && nonEmpty(t.deviation) && t.outcome !== 'inconclusive' && (!nonEmpty(t.deviation_ok) || t.deviation_ok.trim().length < 20)) {
    errs.push(`${at}: the method was not followed (deviation). Record "inconclusive", or give --deviation-ok: why the deviation does not change the answer`);
  }
  if (!ideaIds.has(t.idea)) errs.push(`${at}: unknown idea ${t.idea}`);
  if (!TEST_KINDS.includes(t.kind)) errs.push(`${at}: kind must be one of ${TEST_KINDS.join(', ')}`);
  for (const k of ['question', 'method', 'kill_criteria', 'registered_at']) if (!nonEmpty(t[k])) errs.push(`${at}: missing ${k}`);
  if (!['planned', 'done'].includes(t.status)) errs.push(`${at}: status must be planned|done`);
  if (t.status === 'done') {
    if (!TEST_OUTCOMES.includes(t.outcome)) errs.push(`${at}: outcome must be ${TEST_OUTCOMES.join('|')}`);
    if (!nonEmpty(t.result)) errs.push(`${at}: done tests need a result (what was measured)`);
    if (!nonEmpty(t.artifact) || !fs.existsSync(p(slug, t.artifact))) errs.push(`${at}: done tests need an existing artifact (raw output of the test)`);
    else if (t.kind === 'demand' && !String(t.artifact).replace(/\\/g, '/').startsWith('human/')) {
      errs.push(`${at}: a demand test can only be closed with material supplied by the human (artifact under human/). Agents cannot test whether people would pay.`);
    }
  }
  return errs;
}

export function lintAll(slug) {
  const state = loadState(slug);
  const criteria = loadCriteria(slug);
  const ideas = loadIdeas(slug);
  const tests = loadTests(slug);
  const ctx = {
    criteriaIds: new Set((Array.isArray(criteria) ? criteria : []).map((c) => c.id)),
    ideaIds: new Set(ideas.map((i) => i.id)),
    tests,
    schema: state.schema,
  };
  const ranks = ideas.filter((i) => i.rank != null).map((i) => i.rank);
  const ideaErrs = ideas.flatMap((i) => lintIdea(slug, i, ctx));
  if (new Set(ranks).size !== ranks.length) ideaErrs.push('two finalists share the same rank');
  return {
    criteria: lintCriteria(criteria, state),
    ideas: ideaErrs,
    tests: tests.flatMap((t) => lintTest(slug, t, ctx.ideaIds, state.schema)),
  };
}

export function context(slug) {
  const criteria = loadCriteria(slug);
  const ideas = loadIdeas(slug);
  return {
    criteriaIds: new Set((Array.isArray(criteria) ? criteria : []).map((c) => c.id)),
    ideaIds: new Set(ideas.map((i) => i.id)),
    tests: loadTests(slug),
    schema: loadState(slug).schema,
  };
}
