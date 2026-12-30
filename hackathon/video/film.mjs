#!/usr/bin/env node
// Films the REAL product of a hackathon from a scenario (demo.json) and writes a narrated, subtitled video.
//   node film.mjs demo.json --check    plays every scene once: no voice, no video, one picture per scene
//   node film.mjs demo.json            films, then writes demo.mp4, demo.srt, script.txt and sheet.jpg
// One file, no npm package. Needs Node >= 18, Chrome or Edge, and ffmpeg. The free voice also needs Python.
// If a step fails or an "expect" does not appear, there is no video: a demo must never show what does not work.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const W = 1920, H = 1080, BAND = 150, FPS = 30;
// The page is laid out at "width" (1280 by default) and enlarged to fill the video: a smaller width gives bigger text.
const view = (width) => ({ width, height: Math.round((H - BAND) * width / W), deviceScaleFactor: W / width, mobile: false });
const ACTIONS = ['click', 'type', 'press', 'wait', 'waitFor', 'until', 'expect', 'zoom', 'scroll', 'goto'];
const KEYS = { Space: [' ', 32], Enter: ['\r', 13], Tab: ['', 9], Escape: ['', 27], Backspace: ['', 8], ArrowLeft: ['', 37], ArrowUp: ['', 38], ArrowRight: ['', 39], ArrowDown: ['', 40] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FilmError extends Error {}

// ---------- scenario ----------
export function validate(d) {
  const bad = [];
  if (!Array.isArray(d.scenes) || !d.scenes.length) return ['"scenes" is empty.'];
  let expects = 0;
  d.scenes.forEach((s, i) => {
    const at = `Scene ${i + 1}`;
    if (!s.say?.trim() && !s.seconds) bad.push(`${at}: write what is said in "say", or give "seconds" for a silent scene.`);
    if (s.card && !s.card.title) bad.push(`${at}: a card needs a "title".`);
    if (s.card && (s.do || s.clip)) bad.push(`${at}: a card cannot also hold "do" or "clip".`);
    if (s.clip && s.do) bad.push(`${at}: a clip cannot also hold "do".`);
    for (const a of s.do ?? []) {
      const known = Object.keys(a).filter((k) => ACTIONS.includes(k));
      if (known.length !== 1) bad.push(`${at}: each action holds exactly one of ${ACTIONS.join(', ')} (got ${JSON.stringify(a)}).`);
      if (a.press && !KEYS[a.press] && a.press.length !== 1) bad.push(`${at}: unknown key "${a.press}". Known: ${Object.keys(KEYS).join(', ')}, or one character.`);
      if (a.until && !(s.say ?? '').includes(a.until)) bad.push(`${at}: "until" must quote words of "say" exactly ("${a.until}").`);
      if (a.expect) expects++;
    }
  });
  const live = d.scenes.filter((s) => !s.card && !s.clip);
  if (live.length && !d.url && !live[0].url) bad.push('Give the product\'s address in "url".');
  if (live.length && !expects) bad.push('No "expect" in any scene: at least one must check that the promised result really appears.');
  if (!live.length && !d.scenes.some((s) => s.clip)) bad.push('No scene shows the product.');
  return bad;
}

// What makes a judge miss the point. Blocking for the contest's limit, a warning for the rest.
export function review(d, durations) {
  const total = durations.reduce((a, b) => a + b, 0);
  const errors = [], warnings = [];
  if (d.max && total > d.max) errors.push(`The video lasts ${total.toFixed(1)} s, the limit is ${d.max} s: shorten the text.`);
  const first = d.scenes.findIndex((s) => !s.card);
  const start = durations.slice(0, first).reduce((a, b) => a + b, 0);
  if (start > 20) warnings.push(`The product appears only after ${start.toFixed(0)} s. Aim for 20 s at most.`);
  const cards = durations.filter((_, i) => d.scenes[i].card).reduce((a, b) => a + b, 0);
  if (cards > total / 3) warnings.push(`Text cards take ${Math.round(cards / total * 100)} % of the video. Show the product more.`);
  d.scenes.forEach((s, i) => { if (durations[i] > 35) warnings.push(`Scene ${i + 1} lasts ${durations[i].toFixed(0)} s without a cut.`); });
  return { total, errors, warnings };
}

export function subtitles(text, seconds, size = 100) {
  // One sentence at a time; a long one is cut in even parts, at a comma when there is one nearby.
  const out = [];
  for (const sentence of text.trim().replace(/\s+/g, ' ').match(/.+?(?:[.!?…]+(?=\s|$)|$)/g).map((x) => x.trim()).filter(Boolean)) {
    if (out.length && out.at(-1).length < 25 && out.at(-1).length + sentence.length < size) { out[out.length - 1] += ` ${sentence}`; continue; }
    let rest = sentence;
    for (let parts = Math.ceil(rest.length / size); parts > 1; parts--) {
      const aim = rest.length / parts;
      const cuts = [...rest.matchAll(/ /g)].map((m) => m.index);
      if (!cuts.length) break;
      const cost = (k) => Math.abs(k - aim) - (/[,;:]/.test(rest[k - 1]) ? 20 : 0);
      const at = cuts.reduce((x, y) => (cost(y) < cost(x) ? y : x));
      out.push(rest.slice(0, at)); rest = rest.slice(at + 1);
    }
    out.push(rest);
  }
  const all = out.reduce((a, l) => a + l.length, 0);
  let t = 0;
  return out.map((l) => { const d = l.length / all * seconds; const c = { from: t, to: t + d, text: l }; t += d; return c; });
}

const stamp = (t, sep) => { const cs = Math.max(0, Math.round(t * 1000)); const p = (n, k = 2) => String(n).padStart(k, '0'); return sep === ',' ? `${p(Math.floor(cs / 3600000))}:${p(Math.floor(cs / 60000) % 60)}:${p(Math.floor(cs / 1000) % 60)},${p(cs % 1000, 3)}` : `${Math.floor(cs / 3600000)}:${p(Math.floor(cs / 60000) % 60)}:${p(Math.floor(cs / 1000) % 60)}.${p(Math.floor(cs % 1000 / 10))}`; };
export const srt = (cues) => cues.map((c, i) => `${i + 1}\n${stamp(c.from, ',')} --> ${stamp(c.to, ',')}\n${c.text}\n`).join('\n');

// Everything drawn over the picture (subtitles, keys pressed, pointer) stays outside the filmed page.
export function ass(events) {
  const safe = (s) => String(s).replace(/\\/g, '\\\\').replace(/[{}]/g, '').replace(/\n/g, '\\N');
  const style = (n, size, colour, align, ml, mr, mv, extra = '0,0') => `Style: ${n},Arial,${size},${colour},&H00FFFFFF,&H00000000,&H00000000,${n === 'Key' ? -1 : 0},0,0,0,100,100,0,0,1,${extra},${align},${ml},${mr},${mv},1`;
  const line = (e) => {
    const h = `Dialogue: ${e.kind === 'pointer' ? 2 : 1},${stamp(e.from, '.')},${stamp(e.to, '.')}`;
    if (e.kind === 'say') return `${h},Say,,0,0,0,,{\\an4\\pos(60,${H - BAND / 2})}${safe(e.text)}`;
    if (e.kind === 'key') return `${h},Key,,0,0,0,,{\\an6\\pos(${W - 60},${H - BAND / 2})}${safe(e.text)}`;
    if (e.kind === 'note') return `${h},Note,,0,0,0,,{\\an3\\pos(${W - 60},${H - 10})}${safe(e.text)}`;
    const move = `\\move(${e.x0},${e.y0},${e.x},${e.y},0,${Math.round(e.glide * 1000)})`;
    if (e.kind === 'pointer') return `${h},Say,,0,0,0,,{\\an7${move}\\1c&H000000&\\3c&HFFFFFF&\\bord3\\p1}m 0 0 l 0 40 l 10 31 l 17 46 l 24 43 l 17 28 l 30 28{\\p0}`;
    return `${h},Say,,0,0,0,,{\\an5\\pos(${e.x},${e.y})\\1a&HFF&\\3c&H1E8CFF&\\bord7\\fscx30\\fscy30\\t(\\fscx110\\fscy110\\3a&HFF&)\\p1}m 0 50 b 0 22 22 0 50 0 b 78 0 100 22 100 50 b 100 78 78 100 50 100 b 22 100 0 78 0 50{\\p0}`;
  };
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n${style('Say', 44, '&H00FFFFFF', 4, 60, 420, 0)}\n${style('Key', 40, '&H001E8CFF', 6, 0, 60, 0)}\n${style('Note', 26, '&H00B8B8B8', 3, 0, 60, 10)}\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n${events.map(line).join('\n')}\n`;
}

// ---------- browser ----------
function findBrowser() {
  const env = process.env;
  return [env.FILM_BROWSER,
    ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'].find((f) => f && fs.existsSync(f));
}

// Minimal DevTools client over pipes.
function openBrowser(bin) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--use-fake-ui-for-media-stream', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const wait = new Map(), listeners = [];
  let n = 0, buf = [];
  const fail = (e) => { for (const w of wait.values()) w.reject(e); wait.clear(); };
  proc.on('error', fail);
  proc.on('exit', () => fail(new FilmError('The browser closed before the end.')));
  proc.stdio[3].on('error', fail);
  proc.stdio[4].on('data', (d) => {
    let from = 0;
    for (let i = d.indexOf(0); i !== -1; i = d.indexOf(0, from)) {
      const m = JSON.parse(Buffer.concat([...buf, d.subarray(from, i)]).toString('utf8'));
      buf = []; from = i + 1;
      const w = wait.get(m.id);
      if (w) { wait.delete(m.id); if (m.error) w.reject(new FilmError(m.error.message)); else w.resolve(m.result); } else if (m.method) for (const l of listeners) l(m);
    }
    if (from < d.length) buf.push(d.subarray(from));
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++n;
    const late = setTimeout(() => { wait.delete(id); reject(new FilmError(`The browser did not answer (${method}).`)); }, 60000);
    wait.set(id, { resolve: (v) => { clearTimeout(late); resolve(v); }, reject: (e) => { clearTimeout(late); reject(e); } });
    proc.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
  const page = async () => {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const cmd = (m, a) => send(m, a, sessionId);
    const run = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new FilmError(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const on = (method, f) => listeners.push((m) => { if (m.sessionId === sessionId && m.method === method) f(m.params); });
    await cmd('Page.enable');
    return { cmd, run, on };
  };
  const close = async () => {
    const gone = new Promise((r) => proc.once('exit', r));
    send('Browser.close').catch(() => {});
    await Promise.race([gone, sleep(4000)]);
    proc.kill();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system cleans its temp folder */ }
  };
  return { page, close };
}

// A target is a CSS selector, or "text=Send" for the smallest visible element holding that text.
const FIND = `(q) => { const seen = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  if (!q.startsWith('text=')) return [...document.querySelectorAll(q)].find(seen) ?? null;
  const t = q.slice(5).toLowerCase(); return [...document.querySelectorAll('body *')].filter((e) => !['SCRIPT', 'STYLE'].includes(e.tagName) && seen(e) && (e.innerText ?? e.value ?? '').toLowerCase().includes(t)).sort((a, b) => a.innerText.length - b.innerText.length || b.querySelectorAll('*').length - a.querySelectorAll('*').length).at(0) ?? null; }`;

async function playScene(page, scene, { spoken, base, film, dir }) {
  const { cmd, run } = page;
  const t0 = Date.now();
  let cut = 0;                       // time removed from long waits
  const now = () => (Date.now() - t0) / 1000 - cut;
  const events = [], frames = [], cuts = [];
  let recording = film;
  page.frame = (p) => {
    cmd('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
    if (recording) frames.push({ t: Math.max(0, now()), data: Buffer.from(p.data, 'base64') });
  };
  const target = async (q, ms = 8000) => {
    for (const end = Date.now() + ms; ;) {
      if (await run(`!!(${FIND})(${JSON.stringify(q)})`)) return;
      if (Date.now() > end) throw new FilmError(`"${q}" is not visible after ${ms / 1000} s.`);
      await sleep(80);
    }
  };
  const centre = async (q) => { await target(q); return run(`(() => { const e = (${FIND})(${JSON.stringify(q)}); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); };
  const click = async (q) => {
    const c = await centre(q);
    const p = { x: Math.round(c.x * k), y: Math.round(c.y * k) };
    const from = page.pointer ?? { x: W / 2, y: H / 2 };
    const at = now();
    events.push({ kind: 'pointer', from: at, x0: from.x, y0: from.y, ...p, glide: 0.5 });
    await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', ...c });
    await sleep(600);
    events.push({ kind: 'ring', from: now(), to: now() + 0.5, ...p });
    for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, ...c, button: 'left', clickCount: 1 });
    page.pointer = p;
  };
  const press = async (k) => {
    const [text, code] = KEYS[k] ?? [k, k.toUpperCase().charCodeAt(0)];
    const key = k === 'Space' ? ' ' : k;
    const base = { key, code: k.length === 1 ? (/[a-z]/i.test(k) ? `Key${k.toUpperCase()}` : '') : k, windowsVirtualKeyCode: code };
    events.push({ kind: 'key', from: now(), to: now() + 0.7, text: `● ${scene.keyLabel ?? k}` });
    await cmd('Input.dispatchKeyEvent', { type: 'keyDown', ...base, ...(text ? { text } : {}) });
    await sleep(60);
    await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  };
  const goto = async (url) => {
    const loaded = new Promise((r) => { page.loaded = r; });
    const res = await cmd('Page.navigate', { url: /^[a-z]{2,}:/i.test(url) ? url : base ? new URL(url, base).href : pathToFileURL(path.resolve(dir, url)).href });
    if (res.errorText) throw new FilmError(`${url} does not open (${res.errorText}). Is the product running?`);
    if (res.loaderId) await Promise.race([loaded, sleep(15000)]);
    await run('document.fonts.ready.then(() => true)');
  };
  const width = scene.width ?? page.width;
  const k = W / width;
  await cmd('Emulation.setDeviceMetricsOverride', view(width));
  if (scene.url) await goto(scene.url);
  if (film) { await cmd('Page.bringToFront'); const s = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 92 }); frames.push({ t: 0, data: Buffer.from(s.data, 'base64') }); cut = (Date.now() - t0) / 1000; await cmd('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H - BAND, everyNthFrame: 1 }); }
  for (const [i, a] of (scene.do ?? []).entries()) {
    try {
      if (a.goto) await goto(a.goto);
      if (a.click) await click(a.click);
      if (a.type) { await click(a.type[0]); for (const ch of a.type[1]) { await cmd('Input.insertText', { text: ch }); await sleep(film ? 45 : 5); } }
      if (a.press) for (let k = 0; k < (a.times ?? 1); k++) { await press(a.press); if (k < (a.times ?? 1) - 1) await sleep(a.every ?? 700); }
      if (a.wait) await sleep(a.wait);
      if (a.expect) await target(a.expect, a.timeout ?? 8000);
      if (a.scroll) await run(`(${FIND})(${JSON.stringify(a.scroll)})?.scrollIntoView({ behavior: 'smooth', block: 'center' })`);
      if (a.waitFor) {
        // A long wait (an AI answering, a build) is shortened to 1.5 s, and the video says so.
        const start = now();
        await target(a.waitFor, a.timeout ?? 60000);
        const waited = now() - start;
        if (waited > 2.5 && film) {
          for (const f of frames) if (f.t > start) f.t = start + (f.t - start) / waited * 1.5;
          cut += waited - 1.5;
          cuts.push(waited);
          events.push({ kind: 'note', from: start, to: start + 2.5, text: scene.cutLabel ?? `⏩ ${Math.round(waited)} s → 1.5 s` });
        }
      }
      if (a.until && film) { const say = scene.say.trim(); const ends = (say.indexOf(a.until) + a.until.length) / say.length * spoken; while (now() < ends) await sleep(20); }
      if ('zoom' in a) await run(`(async () => { const h = document.documentElement; const q = ${JSON.stringify(a.zoom)}; h.style.transition = 'transform .6s ease-in-out';
        if (!q) { h.style.transform = 'none'; } else { const e = (${FIND})(q); if (!e) throw new Error('zoom: ' + q + ' not visible'); h.style.transform = 'none'; h.style.transition = 'none'; const r = e.getBoundingClientRect(); const s = Math.min(${a.max ?? 2}, innerWidth / (r.width + 60), innerHeight / (r.height + 60)); const lim = (v, m) => Math.min(0, Math.max(m, v)); const x = lim(innerWidth / 2 - (r.x + r.width / 2) * s, innerWidth * (1 - s)); const y = lim(innerHeight / 2 - (r.y + r.height / 2) * s, innerHeight * (1 - s));
          h.style.transformOrigin = '0 ' + scrollY + 'px'; h.offsetWidth; h.style.transition = 'transform .6s ease-in-out'; h.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; } await new Promise((r) => setTimeout(r, 650)); })()`);
    } catch (e) {
      const shot = path.join(dir, 'failed.jpg');
      try { fs.writeFileSync(shot, Buffer.from((await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64')); } catch { /* the page is gone */ }
      throw new FilmError(`action ${i + 1} ${JSON.stringify(a)}: ${e.message}\n  What the page showed: ${shot}`);
    }
  }
  if (film) while (now() < spoken + 0.5) await sleep(20);
  await sleep(film ? 250 : 100);
  const end = now();
  if (film) { recording = false; await cmd('Page.stopScreencast'); }
  const pointers = events.filter((e) => e.kind === 'pointer');
  pointers.forEach((e, k) => { e.to = pointers[k + 1]?.from ?? Math.min(end, e.from + 2.5); });
  if (scene.note) events.push({ kind: 'note', from: 0, to: end, text: scene.note });
  const last = Buffer.from((await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64');
  return { events, frames, end, last, cuts };
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cardHtml = (c, d, dir) => `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1920px;height:${H - BAND}px;background:#fff;color:#111;font-family:Arial,Helvetica,sans-serif;display:flex;align-items:center;gap:90px;padding:0 120px}div{flex:1}h1{font-size:${c.image ? 84 : 104}px;line-height:1.08;letter-spacing:-.025em;text-wrap:balance}p{margin-top:36px;font-size:44px;line-height:1.35;color:#444;max-width:32em;white-space:pre-line}img{max-width:820px;max-height:760px;border-radius:12px}b{color:${esc(d.accent ?? '#d9480f')}}</style><div><h1>${esc(c.title).replace(/\*(.+?)\*/g, '<b>$1</b>')}</h1>${c.text ? `<p>${esc(c.text)}</p>` : ''}</div>${c.image ? `<img src="data:image/${/\.png$/i.test(c.image) ? 'png' : 'jpeg'};base64,${fs.readFileSync(path.resolve(dir, c.image)).toString('base64')}">` : ''}`;

// ---------- sound and picture ----------
const ff = (args, cwd) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { cwd, encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new FilmError(`ffmpeg: ${(r.stderr || r.error?.message || '').trim().slice(-600)}`); };
const seconds = (f) => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync('ffmpeg', ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); if (!m) throw new FilmError(`${f} cannot be read.`); return m[1] * 3600 + m[2] * 60 + Number(m[3]); };

// Kokoro: free, offline, Apache 2.0. About 120 MB downloaded once from the project's GitHub releases.
const KOKORO = `
import sys, json, os, urllib.request
import soundfile as sf
from kokoro_onnx import Kokoro
job = json.load(open(sys.argv[1], encoding='utf-8'))
home = os.path.join(os.path.expanduser('~'), '.cache', 'hackathon-film'); os.makedirs(home, exist_ok=True)
for f in ('kokoro-v1.0.int8.onnx', 'voices-v1.0.bin'):
    p = os.path.join(home, f)
    if not os.path.exists(p):
        urllib.request.urlretrieve('https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/' + f, p + '.part'); os.replace(p + '.part', p)
k = Kokoro(os.path.join(home, 'kokoro-v1.0.int8.onnx'), os.path.join(home, 'voices-v1.0.bin'))
for l in job['lines']:
    a, r = k.create(l['text'], voice=job['voice'], speed=job['speed'], lang=job['lang']); sf.write(l['out'], a, r)
`;
function voices(d, dir, tmp) {
  const own = d.scenes.map((_, i) => ['wav', 'mp3', 'm4a', 'ogg', 'webm'].map((x) => path.join(dir, 'voice', `${i + 1}.${x}`)).find((f) => fs.existsSync(f)) ?? null);
  const aloud = (t) => Object.entries(d.pronounce ?? {}).reduce((x, [a, b]) => x.replaceAll(a, b), t ?? '').trim();
  const lines = d.scenes.map((s, i) => ({ i, text: aloud(s.say), out: path.join(tmp, `say-${i}.wav`) })).filter((l) => l.text && !own[l.i]);
  if (lines.length && d.voice !== 'none') {
    const fr = (d.lang ?? 'en').startsWith('fr');
    const job = path.join(tmp, 'voice.json');
    fs.writeFileSync(job, JSON.stringify({ lines, voice: d.voice ?? (fr ? 'ff_siwis' : 'af_heart'), speed: d.speed ?? 1, lang: fr ? 'fr-fr' : d.voice?.startsWith('b') ? 'en-gb' : 'en-us' }));
    const py = process.env.FILM_PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');
    const r = spawnSync(py, ['-c', KOKORO, job], { encoding: 'utf8' });
    if (r.status !== 0) throw new FilmError(`The voice could not be made: ${(r.stderr || r.error?.message || '').trim().split('\n').at(-1)}\n  Install it with "pip install kokoro-onnx soundfile" (or set FILM_PYTHON), record yourself in voice/1.wav, voice/2.wav..., or write "voice": "none".`);
    for (const l of lines) own[l.i] = l.out;
  }
  return own;
}

export async function film(file, { check = false } = {}) {
  const dir = path.dirname(path.resolve(file));
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const bad = validate(d);
  if (bad.length) throw new FilmError(bad.join('\n'));
  const bin = findBrowser();
  if (!bin) throw new FilmError('No Chrome or Edge found. Install one, or set FILM_BROWSER to its path.');
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) throw new FilmError('ffmpeg is missing. Windows: winget install Gyan.FFmpeg, then open a new terminal. macOS: brew install ffmpeg.');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-work-'));
  const out = (n) => path.join(dir, n);
  const browser = openBrowser(bin);
  try {
    const sound = check ? d.scenes.map(() => null) : voices(d, dir, tmp);
    const spoken = d.scenes.map((s, i) => (sound[i] ? seconds(sound[i]) : s.say ? s.say.trim().length / 15 : s.seconds));
    if (!check) { const r = review(d, spoken.map((x) => x + 0.5)); if (r.errors.length) throw new FilmError(r.errors.join('\n')); }
    const page = await browser.page();
    page.on('Page.screencastFrame', (p) => page.frame?.(p));
    page.on('Page.loadEventFired', () => page.loaded?.());
    page.width = d.width ?? 1280;
    const cards = await browser.page();
    await cards.cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H - BAND, deviceScaleFactor: 1, mobile: false });
    const fit = `scale=${W}:${H - BAND}:force_original_aspect_ratio=decrease,pad=${W}:${H - BAND}:(ow-iw)/2:(oh-ih)/2:color=0x111111,pad=${W}:${H}:0:0:color=0x111111,setsar=1,fps=${FPS},format=yuv420p`;
    const enc = ['-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast'];
    const lengths = [], events = [], cues = [], thumbs = [], waits = [];
    let started = false, t = 0;
    for (const [i, s] of d.scenes.entries()) {
      const seg = path.join(tmp, `seg-${i}.mp4`), thumb = path.join(tmp, `thumb-${i}.jpg`);
      let len = spoken[i] + 0.5;
      try {
        if (s.card) {
          await cards.cmd('Page.bringToFront');
          await cards.run(`document.open(); document.write(${JSON.stringify(cardHtml(s.card, d, dir))}); document.close(); new Promise((r) => setTimeout(r, 150))`);
          fs.writeFileSync(thumb, Buffer.from((await cards.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 95 })).data, 'base64'));
          if (!check) ff(['-loop', '1', '-i', thumb, '-t', len.toFixed(3), '-vf', fit, ...enc, seg]);
          if (s.note) events.push({ kind: 'note', from: t, to: t + len, text: s.note });
        } else if (s.clip) {
          const clip = path.resolve(dir, s.clip);
          const have = seconds(clip) - (s.from ?? 0);
          if (have <= 0) throw new FilmError(`${s.clip} is shorter than "from".`);
          // A clip shorter than its text holds its last picture.
          if (!check) ff(['-ss', String(s.from ?? 0), '-i', clip, '-vf', `${fit},tpad=stop_mode=clone:stop_duration=${Math.max(0, len - have + 1).toFixed(2)}`, '-t', len.toFixed(3), ...enc, seg]);
          ff(['-ss', String((s.from ?? 0) + Math.min(have, len) / 2), '-i', clip, '-frames:v', '1', thumb]);
          if (s.note) events.push({ kind: 'note', from: t, to: t + len, text: s.note });
        } else {
          const first = !started; started = true;
          const r = await playScene(page, { ...s, url: s.url ?? (first ? d.url : undefined) }, { spoken: spoken[i], base: /^https?:/.test(d.url ?? '') ? d.url : null, film: !check, dir });
          fs.writeFileSync(thumb, r.last);
          waits.push(...r.cuts);
          if (!check) {
            len = r.end;
            const list = r.frames.sort((a, b) => a.t - b.t).map((f, k, all) => { const n = `f-${i}-${k}.jpg`; fs.writeFileSync(path.join(tmp, n), f.data); return `file '${n}'\nduration ${Math.max(0.001, (all[k + 1]?.t ?? len) - f.t).toFixed(4)}`; });
            list.push(`file 'f-${i}-${r.frames.length - 1}.jpg'`);
            fs.writeFileSync(path.join(tmp, `list-${i}.txt`), list.join('\n'));
            ff(['-f', 'concat', '-safe', '0', '-i', `list-${i}.txt`, '-vf', `${fit},tpad=stop_mode=clone:stop_duration=1`, '-t', len.toFixed(3), ...enc, seg], tmp);
            events.push(...r.events.map((e) => ({ ...e, from: e.from + t, to: e.to + t })));
          }
        }
      } catch (e) { throw new FilmError(`Scene ${i + 1}, ${e.message}`); }
      thumbs.push(thumb);
      console.log(`Scene ${i + 1}/${d.scenes.length} ok${check ? '' : ` (${len.toFixed(1)} s)`}`);
      if (check) continue;
      len = Math.round(len * FPS) / FPS;
      if (s.say) for (const c of subtitles(s.say, spoken[i])) { cues.push({ from: c.from + t, to: c.to + t, text: c.text }); }
      const pad = path.join(tmp, `pad-${i}.wav`);
      ff([...(sound[i] ? ['-i', sound[i]] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono']), '-af', `aresample=48000,apad`, '-ac', '1', '-t', len.toFixed(4), pad]);
      lengths.push(len); t += len;
    }
    // One picture per scene, to check the story at a glance.
    const cols = Math.min(3, thumbs.length), rows = Math.ceil(thumbs.length / cols);
    ff([...thumbs.flatMap((f) => ['-i', f]), '-filter_complex', `${thumbs.map((_, i) => `[${i}:v]scale=640:310:force_original_aspect_ratio=decrease,pad=660:330:(ow-iw)/2:(oh-ih)/2:color=0x888888,setsar=1[v${i}]`).join(';')};${thumbs.map((_, i) => `[v${i}]`).join('')}${thumbs.length > 1 ? `xstack=inputs=${thumbs.length}:fill=0x888888:layout=${thumbs.map((_, i) => `${(i % cols) * 660}_${Math.floor(i / cols) * 330}`).join('|')}` : 'null'}`, '-frames:v', '1', out('sheet.jpg')]);
    if (check) return { sheet: out('sheet.jpg') };
    const verdict = review(d, lengths);
    if (verdict.errors.length) throw new FilmError(verdict.errors.join('\n'));
    events.push(...cues.map((c) => ({ kind: 'say', ...c })));
    fs.writeFileSync(path.join(tmp, 'over.ass'), ass(events));
    fs.writeFileSync(path.join(tmp, 'v.txt'), lengths.map((_, i) => `file 'seg-${i}.mp4'`).join('\n'));
    fs.writeFileSync(path.join(tmp, 'a.txt'), lengths.map((_, i) => `file 'pad-${i}.wav'`).join('\n'));
    const silent = sound.every((x) => !x);
    ff(['-f', 'concat', '-i', 'v.txt', ...(silent ? [] : ['-f', 'concat', '-i', 'a.txt']), '-vf', 'ass=over.ass', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', ...(silent ? [] : ['-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k']), '-movflags', '+faststart', out('demo.mp4')], tmp);
    fs.writeFileSync(out('demo.srt'), srt(cues));
    let at = 0;
    fs.writeFileSync(out('script.txt'), d.scenes.map((s, i) => { const l = `[${i + 1}] ${stamp(at, ',').slice(3, 8)}, ${lengths[i].toFixed(0)} s\n${s.say?.trim() ?? '(silent)'}\n`; at += lengths[i]; return l; }).join('\n'));
    return { video: out('demo.mp4'), seconds: verdict.total, warnings: verdict.warnings, waits, silent };
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
  if (!file) { console.error('Usage: node film.mjs demo.json [--check]'); process.exit(2); }
  try {
    const r = await film(file, { check: process.argv.includes('--check') });
    if (r.video) {
      console.log(`\n${r.video}\n${r.seconds.toFixed(1)} s${r.silent ? ', without sound' : ''}`);
      for (const w of r.waits) console.log(`A wait of ${w.toFixed(1)} s was shortened, and the video shows it.`);
      for (const w of r.warnings) console.log(`Warning: ${w}`);
    } else console.log(`\nEvery scene works. Pictures: ${r.sheet}`);
  } catch (e) { console.error(e instanceof FilmError ? e.message : e); process.exit(1); }
}
