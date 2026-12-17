// VentureForge core: paths, project state, JSON helpers. Zero dependencies (Node >= 18).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = process.env.VF_ROOT
  ? path.resolve(process.env.VF_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PROJECTS_DIR = path.join(ROOT, 'projects');
export const TEMPLATE_DIR = path.join(ROOT, 'templates', 'project');
export const ACTIVE_FILE = path.join(PROJECTS_DIR, '.active');

export const MODES = ['venture-studio', 'hackathon'];
export const PROFILES = ['venture-scale', 'yc-style', 'profitable-saas', 'hackathon', 'deeptech', 'custom'];

export const STAGES = {
  'venture-studio': [
    'discovery', 'market', 'competition', 'customer', 'product-hypotheses', 'thesis',
    'red-team', 'committee', 'decision', 'validation-planning', 'build', 'learning',
  ],
  hackathon: [
    'intake', 'research', 'concepts', 'evaluation', 'red-team', 'recommendation',
    'spec', 'architecture', 'build', 'qa', 'pitch', 'report',
  ],
};

export const OUTCOMES = ['REJECT', 'EXPLORE FURTHER', 'VALIDATE', 'PROTOTYPE', 'BUILD MVP', 'COMMIT'];
export const APPROVAL_KINDS = ['direction', 'product-spec', 'build', 'launch', 'external-action', 'strategy-change', 'custom'];

export class VFError extends Error {}

export function now() {
  return new Date().toISOString();
}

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
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

export function validSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{1,62}$/.test(slug);
}

export function projectDir(slug) {
  if (!validSlug(slug)) throw new VFError(`Invalid project slug "${slug}" (use lowercase letters, digits, hyphens).`);
  return path.join(PROJECTS_DIR, slug);
}

export function listProjects() {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(PROJECTS_DIR, d.name, 'state', 'project.json')))
    .map((d) => d.name)
    .sort();
}

export function getActive() {
  if (!fs.existsSync(ACTIVE_FILE)) return null;
  const slug = fs.readFileSync(ACTIVE_FILE, 'utf8').trim();
  return slug && listProjects().includes(slug) ? slug : null;
}

export function setActive(slug) {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  fs.writeFileSync(ACTIVE_FILE, slug + '\n');
}

export function resolveSlug(slug) {
  const s = slug || getActive();
  if (!s) throw new VFError('No project given and no active project. Run: node scripts/vf.mjs init <slug> --mode <mode>');
  if (!listProjects().includes(s)) throw new VFError(`Unknown project "${s}". Known: ${listProjects().join(', ') || '(none)'}`);
  return s;
}

export function p(slug, ...rel) {
  return path.join(projectDir(slug), ...rel);
}

export function loadProject(slug) {
  return readJSON(p(slug, 'state', 'project.json'));
}

export function saveProject(slug, data) {
  data.updated_at = now();
  writeJSON(p(slug, 'state', 'project.json'), data);
}

export function loadApprovals(slug) {
  return readJSON(p(slug, 'state', 'approvals.json'), []);
}

export function hasApproval(slug, kind) {
  return loadApprovals(slug).some((a) => a.kind === kind && !a.revoked);
}

export function listFiles(dir, ext = '.md') {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(ext) && !f.startsWith('_')).map((f) => path.join(dir, f));
}

export function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

export function hasHeading(text, re) {
  return text.split(/\r?\n/).some((line) => /^#{1,6}\s/.test(line) && re.test(line));
}
