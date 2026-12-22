// VentureForge core: paths, run state, registers. Zero dependencies (Node >= 18).
// A "run" is one funnel: one brief (niche or hackathon instructions) -> many ideas -> tested shortlist.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = process.env.VF_ROOT
  ? path.resolve(process.env.VF_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const RUNS_DIR = path.join(ROOT, 'runs');
export const KNOWN_DIR = path.join(ROOT, 'known');
export const ACTIVE_FILE = path.join(RUNS_DIR, '.active');

// Idea lifecycle. "killed" can happen from any live status; killed.stage says where.
export const LIVE = ['new', 'screened', 'attacked', 'finalist'];
export const STATUSES = [...LIVE, 'killed'];
export const KILL_STAGES = ['dedupe', 'screen', 'attack', 'selection', 'test'];
export const VERDICTS = ['pass', 'fail', 'unknown'];
export const SCREEN_CHECKS = ['exists', 'user', 'fit'];
export const EVIDENCE_TYPES = ['source', 'user-voice', 'spend', 'assumption', 'human'];
// Moat (schema 6): which kind of scarce asset the project accumulates, and how it is obtained.
export const MOAT_KINDS = ['none', 'data', 'network', 'switching', 'accreditation', 'distribution'];
export const MOAT_ACCESS = ['built', 'open', 'negotiated', 'blocked'];
export const TEST_KINDS = ['data', 'technical', 'baseline', 'demand'];
export const TEST_OUTCOMES = ['pass', 'fail', 'inconclusive'];
export const LANGS = ['fr', 'en'];

export class VFError extends Error {}

export const now = () => new Date().toISOString();
export const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

export function readJSON(file, fallback) {
  if (!fs.existsSync(file)) {
    if (fallback !== undefined) return fallback;
    throw new VFError(`Missing file: ${path.relative(ROOT, file)}`);
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new VFError(`Invalid JSON in ${path.relative(ROOT, file)}: ${e.message}`);
  }
}

export function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Write-then-rename: parallel agents call the CLI at the same time, and a reader must never see half a file.
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, file); return; } catch (e) {
      if (i >= 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
}

export function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

export function hasHeading(text, re) {
  return text.split(/\r?\n/).some((line) => /^#{1,6}\s/.test(line) && re.test(line));
}

export function validSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{1,62}$/.test(slug);
}

export function runDir(slug) {
  if (!validSlug(slug)) throw new VFError(`Invalid run slug "${slug}" (use lowercase letters, digits, hyphens).`);
  return path.join(RUNS_DIR, slug);
}

export const p = (slug, ...rel) => path.join(runDir(slug), ...rel);

export function listRuns() {
  if (!fs.existsSync(RUNS_DIR)) return [];
  return fs.readdirSync(RUNS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(RUNS_DIR, d.name, 'state.json')))
    .map((d) => d.name)
    .sort();
}

export function getActive() {
  if (!fs.existsSync(ACTIVE_FILE)) return null;
  const slug = fs.readFileSync(ACTIVE_FILE, 'utf8').trim();
  return slug && listRuns().includes(slug) ? slug : null;
}

export function setActive(slug) {
  fs.mkdirSync(RUNS_DIR, { recursive: true });
  fs.writeFileSync(ACTIVE_FILE, slug + '\n');
}

export function resolveSlug(slug) {
  const s = slug || getActive();
  if (!s) throw new VFError('No run given and no active run. Start one: node scripts/vf.mjs init <slug> --title "..."');
  if (!listRuns().includes(s)) throw new VFError(`Unknown run "${s}". Known: ${listRuns().join(', ') || '(none)'}`);
  return s;
}

export const loadState = (slug) => readJSON(p(slug, 'state.json'));

export function saveState(slug, state, event) {
  state.updated_at = now();
  if (event) state.log.push({ at: state.updated_at, event });
  writeJSON(p(slug, 'state.json'), state);
}

// Proven problems of the niche (schema 6): ideas start from one of them. Written by `vf problems import`.
export const loadProblems = (slug) => readJSON(p(slug, 'problems.json'), []);

export const loadCriteria = (slug) => readJSON(p(slug, 'criteria.json'), []);

export function criteriaHash(criteria) {
  return crypto.createHash('sha256').update(JSON.stringify(criteria)).digest('hex').slice(0, 16);
}

const num = (id) => Number(String(id).replace(/\D+/g, '')) || 0;

// One file per idea (ideas/I7.json) so parallel agents never write the same file.
export function loadIdeas(slug) {
  const dir = p(slug, 'ideas');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => /^I\d+\.json$/.test(f))
    .map((f) => readJSON(path.join(dir, f)))
    .sort((a, b) => num(a.id) - num(b.id));
}

export function loadIdea(slug, id) {
  if (!/^I\d+$/.test(String(id))) throw new VFError(`"${id}" is not an idea id (expected I<number>).`);
  const file = p(slug, 'ideas', `${id}.json`);
  if (!fs.existsSync(file)) throw new VFError(`Unknown idea ${id}.`);
  return readJSON(file);
}

export function saveIdea(slug, idea, event) {
  if (event) idea.history.push({ at: now(), event });
  writeJSON(p(slug, 'ideas', `${idea.id}.json`), idea);
}

export function nextIdeaId(slug) {
  return `I${Math.max(0, ...loadIdeas(slug).map((i) => num(i.id))) + 1}`;
}

// The startup card: the idea as a project someone could start, in words a newcomer understands.
// VentureForge looks for software a small technical team can develop and sell. The form says which kind.
export const SOFTWARE_FORMS = ['saas', 'api', 'app', 'extension', 'devtool'];
export const softwareGap = (card) => (!SOFTWARE_FORMS.includes(card?.form) ? `card.form must be one of ${SOFTWARE_FORMS.join(', ')} (VentureForge only looks for software to develop)`
  : !nonEmpty(card?.first_version) || card.first_version.trim().length < 20 ? 'card.first_version must say what a small team would code first (>= 20 chars)' : null);
export const CARD_FIELDS = ['customer', 'problem', 'product', 'payer', 'first_customers', 'why_now', 'vision', 'hard', 'form', 'first_version'];
export const MOAT_FIELDS = ['kind', 'asset', 'owner', 'access', 'path'];
// With a problem (schema 6), the idea inherits its evidence and its need level: they were established
// before the idea existed, so they cannot be bent to save it.
export function blankIdea(id, { title, pitch, angle, seed, card, moat }, problem = null) {
  const c = card && typeof card === 'object' ? card : {};
  const m = moat && typeof moat === 'object' ? moat : {};
  return {
    id,
    title: String(title).trim(),
    pitch: String(pitch).trim(),
    angle: String(angle || 'unspecified').trim(),
    seed: nonEmpty(seed) ? seed.trim() : null,
    status: 'new',
    card: Object.fromEntries(CARD_FIELDS.map((k) => [k, nonEmpty(c[k]) ? c[k].trim() : ''])),
    ...(problem ? { problem_id: problem.id } : {}),
    evidence: problem ? structuredClone(problem.evidence) : [],
    screen: {
      exists: { verdict: 'unknown', note: '', queries: [], evidence: [] },
      user: { verdict: 'unknown', note: '', evidence: [] },
      fit: { verdict: 'unknown', note: '', criteria: [] },
      tension: problem
        ? { verdict: 'pass', level: problem.level, note: problem.problem, workaround: problem.workaround ?? '', queries: [], evidence: problem.evidence.map((e) => e.id) }
        : { verdict: 'unknown', level: 0, note: '', queries: [], evidence: [] },
      venture: { verdict: 'unknown', note: '', evidence: [] },
      moat: { verdict: 'unknown', level: 0, note: '', ...Object.fromEntries(MOAT_FIELDS.map((k) => [k, nonEmpty(m[k]) ? m[k].trim() : ''])), evidence: [] },
    },
    potential: { level: 0, note: '' },
    market: { level: 0, note: '', evidence: [] },
    attack: null,
    killed: null,
    rank: null,
    history: [{ at: now(), event: 'created' }],
  };
}

// One directory per test (tests/I7-T1/): test.json is written only by the CLI,
// the rest of the directory is the tester's workspace (scripts, data, output).
export function loadTests(slug) {
  const dir = p(slug, 'tests');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(dir, d.name, 'test.json')))
    .map((d) => readJSON(path.join(dir, d.name, 'test.json')))
    .sort((a, b) => num(a.idea) - num(b.idea) || a.id.localeCompare(b.id, 'en', { numeric: true }));
}

// Registry of existing products, shared by all runs: one file per product (several screeners
// add entries at the same time). Public facts only: name, url, what it does, sign of adoption.
export const KNOWN_STALE_DAYS = 90;
export const plainWords = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const knownSlug = (name) => plainWords(name).slice(0, 60);
export function loadKnown() {
  if (!fs.existsSync(KNOWN_DIR)) return [];
  return fs.readdirSync(KNOWN_DIR).filter((f) => f.endsWith('.json')).map((f) => readJSON(path.join(KNOWN_DIR, f))).filter(Boolean);
}
export const knownAge = (k) => Math.floor((Date.now() - Date.parse(k.checked)) / 86400000);

// Cost of a run, as reported by the agents' completion notices (tokens per agent). Written by the
// CLI only; the orchestrating session's own usage is not visible to it and is not included.
export const COST_STAGES = ['problems', 'generate', 'screen', 'attack', 'test', 'other'];
export const loadCost = (slug) => readJSON(p(slug, 'cost.json'), []);
