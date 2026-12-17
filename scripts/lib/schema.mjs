// Structural validation of the machine-readable project registers.
// These checks encode the harness's honesty rules: typed evidence, no "validated"
// without real-world evidence, no demonstrated moat without real traction, every score explained.
import fs from 'node:fs';
import { p, readJSON } from './core.mjs';

// Evidence types and the validation level they can support (methodology/evidence-protocol.md).
export const EVIDENCE_TYPES = {
  'ai-hypothesis': 0,
  'founder-assumption': 0,
  'market-research': 1,
  'public-feedback': 1,
  'verified-customer': 2,
  'commercial-signal': 3,
  'product-metric': 4,
};
const EXTERNAL = ['market-research', 'public-feedback'];
const REAL = ['verified-customer', 'commercial-signal', 'product-metric'];
const CONFIDENCE = ['low', 'medium', 'high'];
const RATINGS = ['very-low', 'low', 'medium', 'high', 'very-high', 'unknown', 'not-applicable'];
export const SCORE_KEYS = ['business', 'fundraising', 'hackathon', 'execution', 'defensibility'];
const HYP_STATUS = ['open', 'supported', 'weakened', 'contradicted', 'validated', 'invalidated'];
const RISK_STATUS = ['open', 'mitigated', 'resolved', 'accepted'];
const EXP_STATUS = ['planned', 'running', 'done', 'cancelled'];

const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

export function loadRegisters(slug) {
  return {
    evidence: readJSON(p(slug, 'evidence', 'evidence.json'), []),
    hypotheses: readJSON(p(slug, 'strategy', 'hypotheses.json'), []),
    scorecard: readJSON(p(slug, 'opportunities', 'scorecard.json'), { opportunities: [] }),
    experiments: readJSON(p(slug, 'validation', 'experiments.json'), []),
  };
}

export function lintEvidence(slug, evidence) {
  const errs = [];
  if (!Array.isArray(evidence)) return ['evidence/evidence.json must be an array'];
  const ids = new Set();
  for (const e of evidence) {
    const at = `evidence ${e.id ?? '(no id)'}`;
    if (!nonEmpty(e.id)) errs.push(`${at}: missing id`);
    else if (ids.has(e.id)) errs.push(`${at}: duplicate id`);
    ids.add(e.id);
    if (!nonEmpty(e.claim)) errs.push(`${at}: missing claim`);
    if (!(e.type in EVIDENCE_TYPES)) errs.push(`${at}: type must be one of ${Object.keys(EVIDENCE_TYPES).join(', ')}`);
    if (!CONFIDENCE.includes(e.confidence)) errs.push(`${at}: confidence must be low|medium|high`);
    if (EXTERNAL.includes(e.type) && !nonEmpty(e.url) && !nonEmpty(e.artifact)) {
      errs.push(`${at}: ${e.type} needs a url or an artifact path`);
    }
    if (REAL.includes(e.type)) {
      if (!nonEmpty(e.artifact)) {
        errs.push(`${at}: ${e.type} needs an artifact (raw notes, export, screenshot) supplied by the human`);
      } else if (!fs.existsSync(p(slug, e.artifact))) {
        errs.push(`${at}: artifact "${e.artifact}" does not exist in the project`);
      }
    }
  }
  return errs;
}

function maxLevel(evIds, evMap) {
  return Math.max(0, ...evIds.map((id) => (evMap.has(id) ? EVIDENCE_TYPES[evMap.get(id).type] ?? 0 : 0)));
}

export function lintHypotheses(hypotheses, evidence) {
  const errs = [];
  if (!Array.isArray(hypotheses)) return ['strategy/hypotheses.json must be an array'];
  const evMap = new Map(evidence.map((e) => [e.id, e]));
  for (const h of hypotheses) {
    const at = `hypothesis ${h.id ?? '(no id)'}`;
    if (!nonEmpty(h.id)) errs.push(`${at}: missing id`);
    if (!nonEmpty(h.statement)) errs.push(`${at}: missing statement`);
    if (typeof h.critical !== 'boolean') errs.push(`${at}: critical must be true/false`);
    if (!HYP_STATUS.includes(h.status)) errs.push(`${at}: status must be one of ${HYP_STATUS.join(', ')}`);
    const ev = Array.isArray(h.evidence) ? h.evidence : [];
    for (const id of ev) if (!evMap.has(id)) errs.push(`${at}: unknown evidence id ${id}`);
    const lvl = maxLevel(ev, evMap);
    if (typeof h.validation_level !== 'number' || h.validation_level < 0 || h.validation_level > 4) {
      errs.push(`${at}: validation_level must be 0-4`);
    } else if (h.validation_level > lvl) {
      errs.push(`${at}: validation_level ${h.validation_level} exceeds what its evidence supports (${lvl})`);
    }
    if (['supported', 'weakened', 'contradicted'].includes(h.status) && ev.length === 0) {
      errs.push(`${at}: status "${h.status}" requires linked evidence`);
    }
    if (h.status === 'validated' && lvl < 2) {
      errs.push(`${at}: "validated" requires real-world evidence (verified-customer, commercial-signal or product-metric). Desk research and agent agreement are not validation.`);
    }
  }
  return errs;
}

export function lintScorecard(scorecard, evidence) {
  const errs = [];
  const opps = scorecard?.opportunities;
  if (!Array.isArray(opps)) return ['opportunities/scorecard.json must contain an "opportunities" array'];
  const evMap = new Map(evidence.map((e) => [e.id, e]));
  for (const o of opps) {
    const at = `opportunity ${o.id ?? '(no id)'}`;
    if (!nonEmpty(o.id) || !nonEmpty(o.name)) errs.push(`${at}: needs id and name`);
    for (const k of SCORE_KEYS) {
      const s = o.scores?.[k];
      if (!s) { errs.push(`${at}: missing score "${k}" (use rating "not-applicable" if irrelevant)`); continue; }
      if (!RATINGS.includes(s.rating)) errs.push(`${at}.${k}: rating must be one of ${RATINGS.join(', ')}`);
      if (s.rating === 'not-applicable') continue;
      if (!nonEmpty(s.explanation)) errs.push(`${at}.${k}: missing explanation`);
      if (!Array.isArray(s.evidence)) errs.push(`${at}.${k}: evidence must be a list of evidence ids (may be empty)`);
      else for (const id of s.evidence) if (!evMap.has(id)) errs.push(`${at}.${k}: unknown evidence id ${id}`);
      if (!Array.isArray(s.assumptions)) errs.push(`${at}.${k}: assumptions must be a list`);
      if (!CONFIDENCE.includes(s.confidence)) errs.push(`${at}.${k}: confidence must be low|medium|high`);
      if (!Array.isArray(s.missing)) errs.push(`${at}.${k}: missing must be a list of missing information`);
      if (['high', 'very-high'].includes(s.rating) && (s.evidence ?? []).length === 0) {
        errs.push(`${at}.${k}: a ${s.rating} rating with zero linked evidence is not allowed`);
      }
    }
    if (!Array.isArray(o.critical_risks)) errs.push(`${at}: critical_risks must be a list`);
    else for (const r of o.critical_risks) {
      if (!nonEmpty(r.risk) || !RISK_STATUS.includes(r.status)) errs.push(`${at}: each critical risk needs risk text and status ${RISK_STATUS.join('|')}`);
    }
    const dm = o.moat?.demonstrated_moat;
    if (!o.moat || !nonEmpty(o.moat.initial_differentiation) || !nonEmpty(o.moat.defensibility_potential) || dm === undefined) {
      errs.push(`${at}: moat needs initial_differentiation, defensibility_potential, demonstrated_moat`);
    } else if (dm !== 'none') {
      const ev = Array.isArray(dm.evidence) ? dm.evidence : [];
      if (maxLevel(ev, evMap) < 3) errs.push(`${at}: demonstrated_moat must be "none" unless backed by commercial-signal or product-metric evidence`);
    }
    for (const t of ['copycat', 'incumbent', 'distribution', 'compounding']) {
      if (!nonEmpty(o.adversarial_tests?.[t])) errs.push(`${at}: adversarial_tests.${t} missing (see methodology/adversarial-tests.md)`);
    }
  }
  return errs;
}

export function lintExperiments(experiments) {
  const errs = [];
  if (!Array.isArray(experiments)) return ['validation/experiments.json must be an array'];
  const req = ['id', 'hypothesis', 'audience', 'method', 'cost', 'duration', 'success_criteria', 'limitations', 'decision_implications'];
  for (const x of experiments) {
    const at = `experiment ${x.id ?? '(no id)'}`;
    for (const k of req) if (!nonEmpty(x[k])) errs.push(`${at}: missing ${k}`);
    if (![2, 3, 4].includes(x.level)) errs.push(`${at}: level must be 2, 3 or 4 (level 1 is desk research, not an experiment)`);
    if (!EXP_STATUS.includes(x.status)) errs.push(`${at}: status must be ${EXP_STATUS.join('|')}`);
    if (x.status === 'done' && !nonEmpty(x.result)) errs.push(`${at}: done experiments need a result`);
  }
  return errs;
}

export function lintAll(slug) {
  const r = loadRegisters(slug);
  return {
    evidence: lintEvidence(slug, r.evidence),
    hypotheses: lintHypotheses(r.hypotheses, r.evidence),
    scorecard: lintScorecard(r.scorecard, r.evidence),
    experiments: lintExperiments(r.experiments),
  };
}
