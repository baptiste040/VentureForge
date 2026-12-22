// Demo videos of the finalists. The page is written by the demo-maker agent; what the viewer must not be
// misled about (the product is simulated, how proven the need and the moat are, the best objection) comes from the registers.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { VFError, TEST_KINDS, nonEmpty, readJSON, loadState, loadTests, p } from './core.mjs';

export const DEMO_SECONDS = 45;
const VERDICT_SECONDS = 8;
const FPS = 30;
const ROOT_SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const L = {
  fr: { simulated: 'Démo simulée : le produit n\'existe pas encore', before: 'Avant de choisir', need: 'Besoin', moat: 'Moat', potential: 'Potentiel', ungraded: 'Non noté dans cette recherche',
    needs: ['Aucune trace trouvée', 'Rapporté par des tiers', 'Des utilisateurs le disent eux-mêmes', 'Ils paient ou bricolent déjà'],
    moats: ['Rien ne s\'accumule', 'Une avance, mais copiable', 'Un atout rare s\'accumule', 'Un atout rare, déjà vu ailleurs'],
    potentials: ['Un confort', 'Utile à une niche', 'Un vrai marché', 'Change tout un métier'],
    against: 'Meilleur argument contre', untested: 'Pas encore prouvé', kinds: { data: 'que les données suffisent', technical: 'que la partie difficile fonctionne', baseline: 'que c\'est mieux que la solution évidente', demand: 'que quelqu\'un paierait' }, all: 'Tous les tests prévus ont été faits' },
  en: { simulated: 'Simulated demo: the product does not exist yet', before: 'Before you choose', need: 'Need', moat: 'Moat', potential: 'Potential', ungraded: 'Not graded in this run',
    needs: ['No trace found', 'Reported by third parties', 'Users say it themselves', 'They already pay or patch it'],
    moats: ['Nothing builds up', 'A head start, but copyable', 'A scarce asset builds up', 'A scarce asset, proven elsewhere'],
    potentials: ['A convenience', 'Useful to a niche', 'A real market', 'Changes a whole trade'],
    against: 'Strongest argument against', untested: 'Not proven yet', kinds: { data: 'that the data is enough', technical: 'that the hard part works', baseline: 'that it beats the obvious solution', demand: 'that anyone would pay' }, all: 'Every planned test was run' },
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const demoDir = (slug, id) => p(slug, 'demo', id);

// "objection" is the red team's argument in plain, shorter words; without it the register's own text is shown.
export function verdictHtml(slug, idea, objection) {
  const state = loadState(slug);
  const t = L[state.lang] ?? L.fr;
  const at = DEMO_SECONDS - VERDICT_SECONDS;
  const schema = state.schema ?? 2;
  const grade = (label, level, words, k) => `<div class="g" data-at="${at + 0.5 + k * 0.25}"><b>${label}</b><div class="pips">${[1, 2, 3].map((n) => `<i${level >= n ? ' class="on"' : ''}></i>`).join('')}</div><span>${level === null ? t.ungraded : words[level]}</span></div>`;
  const settled = new Set(loadTests(slug).filter((x) => x.idea === idea.id && x.status === 'done' && x.outcome !== 'inconclusive').map((x) => x.kind));
  const open = TEST_KINDS.filter((k) => !settled.has(k)).map((k) => t.kinds[k]);
  const last = open.pop();
  const missing = last ? `${open.length ? `${open.join(', ')} ${state.lang === 'en' ? 'or' : 'ni'} ` : ''}${last}` : t.all;
  return `<h2 data-at="${at + 0.2}">${t.before}</h2>
<div class="grades">${grade(t.need, schema >= 3 ? idea.screen?.tension?.level ?? 0 : null, t.needs, 0)}${grade(t.moat, schema >= 6 ? idea.screen?.moat?.level ?? 0 : null, t.moats, 1)}${grade(t.potential, schema >= 4 ? idea.potential?.level ?? 0 : null, t.potentials, 2)}</div>
<div class="facts"><div data-at="${at + 1.5}"><b>${t.against}</b><p>${esc(objection || idea.attack?.strongest_against)}</p></div><div data-at="${at + 2}"><b>${t.untested}</b><p>${esc(missing.charAt(0).toUpperCase() + missing.slice(1))}.</p></div></div>`;
}

export function buildPage(slug, idea) {
  const state = loadState(slug);
  const dir = demoDir(slug, idea.id);
  const src = (f) => fs.readFileSync(path.join(ROOT_SCRIPTS, 'demo', f), 'utf8');
  const part = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '');
  const meta = readJSON(path.join(dir, 'demo.json'), {});
  let html = src('template.html');
  const put = (k, v) => { html = html.replaceAll(`{{${k}}}`, () => v); };
  const scenes = part('scenes.html');
  if (scenes) html = html.replace(/<!--SCENES-->[\s\S]*<!--\/SCENES-->/, () => scenes);
  html = html.replace('/*STYLE*/', () => part('style.css')).replace('/*SCRIPT*/', () => part('script.js'));
  put('lang', state.lang ?? 'fr'); put('title', esc(idea.title)); put('duration', String(DEMO_SECONDS)); put('verdictAt', String(DEMO_SECONDS - VERDICT_SECONDS));
  put('simulated', (L[state.lang] ?? L.fr).simulated); put('verdict', verdictHtml(slug, idea, meta.objection)); put('stage', src('stage.js'));
  const out = path.join(dir, 'demo.html');
  fs.writeFileSync(out, html);
  return out;
}


export function findBrowser() {
  const env = process.env;
  const list = [env.VF_BROWSER,
    ...[env['PROGRAMFILES'], env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return list.find((f) => nonEmpty(f) && fs.existsSync(f)) ?? null;
}

// Minimal DevTools client over pipes: no dependency, works from Node 18.
function openBrowser(bin) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-demo-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const wait = new Map();
  let n = 0;
  let buf = [];
  const fail = (e) => { for (const w of wait.values()) w.reject(e); wait.clear(); };
  proc.on('error', fail);
  proc.on('exit', () => fail(new VFError('The browser closed before the video was finished.')));
  proc.stdio[3].on('error', fail);
  proc.stdio[4].on('data', (d) => {
    let from = 0;
    for (let i = d.indexOf(0); i !== -1; i = d.indexOf(0, from)) {
      const m = JSON.parse(Buffer.concat([...buf, d.subarray(from, i)]).toString('utf8'));
      buf = []; from = i + 1;
      const w = wait.get(m.id);
      if (w) { wait.delete(m.id); if (m.error) w.reject(new VFError(m.error.message)); else w.resolve(m.result); }
    }
    if (from < d.length) buf.push(d.subarray(from));
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++n;
    const late = setTimeout(() => { wait.delete(id); reject(new VFError(`The browser did not answer (${method}).`)); }, 120000);
    wait.set(id, { resolve: (v) => { clearTimeout(late); resolve(v); }, reject: (e) => { clearTimeout(late); reject(e); } });
    proc.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
  const page = async (url) => {
    const { targetId } = await send('Target.createTarget', { url });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const cmd = (m, a) => send(m, a, sessionId);
    const run = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new VFError(`Error in the page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`); return r.result.value; };
    return { cmd, run };
  };
  const close = async () => {
    const gone = new Promise((r) => proc.once('exit', r));
    send('Browser.close').catch(() => {});
    await Promise.race([gone, new Promise((r) => setTimeout(r, 4000))]);
    proc.kill();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system cleans its temp folder */ }
  };
  return { page, close };
}

// Without ffmpeg the browser itself encodes, in real time: mp4 with Chrome or Edge, webm with Chromium.
const RECORDER = `(() => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d'); const frames = [];
  window.add = async (b64) => { frames.push(await (await fetch('data:image/jpeg;base64,' + b64)).blob()); };
  window.record = async (fps) => { const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x));
    const stream = c.captureStream(fps); const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 }); const parts = []; rec.ondataavailable = (e) => parts.push(e.data);
    const done = new Promise((r) => { rec.onstop = r; }); g.drawImage(await createImageBitmap(frames[0]), 0, 0); rec.start(); const t0 = performance.now();
    for (let shown = -1; ;) { const k = Math.floor((performance.now() - t0) / 1000 * fps); if (k >= frames.length) break; if (k !== shown) { const b = await createImageBitmap(frames[k]); g.drawImage(b, 0, 0); b.close(); shown = k; } await new Promise((r) => setTimeout(r, 4)); }
    rec.stop(); await done; window.out = new Uint8Array(await new Blob(parts).arrayBuffer()); return { type, size: window.out.length }; };
  window.piece = (a, n) => { let s = ''; for (const x of window.out.subarray(a, a + n)) s += String.fromCharCode(x); return btoa(s); }; })()`;

export async function renderDemo(slug, id, { stills = null, ffmpeg = true } = {}) {
  const dir = demoDir(slug, id);
  const bin = findBrowser();
  if (!bin) throw new VFError('No Chrome or Edge found to film the page. Install one, or set VF_BROWSER to its path. demo.html can still be opened and watched as is.');
  const browser = openBrowser(bin);
  try {
    const { cmd, run } = await browser.page('about:blank');
    await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await cmd('Page.navigate', { url: `${pathToFileURL(path.join(dir, 'demo.html')).href}#film` });
    await run('new Promise((r) => { const f = () => (window.DEMO?.seek && document.readyState === "complete" ? r() : setTimeout(f, 30)); f(); })');
    await run('document.fonts.ready.then(() => true)');
    const shot = async (t) => { await run(`DEMO.seek(${t})`); return (await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data; };
    const duration = await run('DEMO.duration');
    if (duration !== DEMO_SECONDS) throw new VFError(`A demo lasts ${DEMO_SECONDS} s, like every other finalist's, so that they compare fairly (here ${duration}).`);
    // The two things a viewer must never miss: they are part of the template, and must still be visible.
    const shown = await run(`(() => { DEMO.seek(${DEMO_SECONDS - 1}); return ['simulated', 'verdict'].filter((i) => { const e = document.getElementById(i); const r = e?.getBoundingClientRect(); const s = e && getComputedStyle(e); return !e || s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.9 || r.width < 200 || r.top > 1060; }); })()`);
    if (shown.length) throw new VFError(`The page hides #${shown.join(', #')}: the "simulated" notice and the closing card must stay visible.`);
    if (stills) {
      const files = [];
      for (const t of stills) { const f = path.join(dir, `still-${String(t).replace('.', '_')}.jpg`); fs.writeFileSync(f, Buffer.from(await shot(t), 'base64')); files.push(f); }
      return files;
    }
    const total = DEMO_SECONDS * FPS;
    if (ffmpeg && spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0) {
      const out = path.join(dir, 'demo.mp4');
      const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
      const ended = new Promise((r) => enc.on('close', r));
      enc.stdin.on('error', () => {});
      for (let k = 0; k < total; k++) if (!enc.stdin.write(Buffer.from(await shot(k / FPS), 'base64'))) await Promise.race([new Promise((r) => enc.stdin.once('drain', r)), ended]);
      enc.stdin.end();
      if (await ended) throw new VFError('ffmpeg could not write the video.');
      return [out];
    }
    // Film first, then open the encoding page: a tab sent to the background stops answering screenshots.
    const frames = [];
    for (let k = 0; k < total; k++) frames.push(await shot(k / FPS));
    const rec = await browser.page('about:blank');
    await rec.run(RECORDER);
    for (const f of frames) await rec.run(`add("${f}")`);
    const { type, size } = await rec.run(`record(${FPS})`);
    const out = path.join(dir, type.startsWith('video/mp4') ? 'demo.mp4' : 'demo.webm');
    const STEP = 3 * 262144;
    const chunks = [];
    for (let a = 0; a < size; a += STEP) chunks.push(Buffer.from(await rec.run(`piece(${a}, ${STEP})`), 'base64'));
    fs.writeFileSync(out, Buffer.concat(chunks));
    return [out];
  } finally { await browser.close(); }
}
