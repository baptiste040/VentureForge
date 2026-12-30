import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validate, review, subtitles, srt, ass } from '../hackathon/video/film.mjs';

const ok = { url: 'page.html', scenes: [{ card: { title: 'T' }, say: 'What it is.' }, { say: 'Press it.', do: [{ click: 'button' }, { expect: 'text=Works' }] }] };

test('a scenario must show the product and check its result', () => {
  assert.deepEqual(validate(ok), []);
  assert.match(validate({ scenes: [{ card: { title: 'T' }, say: 'x' }] }).join(), /No scene shows the product/);
  assert.match(validate({ url: 'a', scenes: [{ say: 'x', do: [{ click: 'b' }] }] }).join(), /No "expect"/);
  assert.match(validate({ url: 'a', scenes: [{ say: 'one two', do: [{ until: 'three' }, { expect: 'b' }] }] }).join(), /quote words/);
  assert.match(validate({ url: 'a', scenes: [{ say: 'x', do: [{ clik: 'b' }, { expect: 'b' }] }] }).join(), /exactly one of/);
});

test('the contest limit blocks, a late product or too many cards warn', () => {
  const d = { max: 60, scenes: [{ card: {} }, {}] };
  assert.equal(review(d, [30, 40]).errors.length, 1);
  assert.equal(review(d, [25, 30]).warnings.length, 2);
  assert.deepEqual(review(d, [5, 30]), { total: 35, errors: [], warnings: [] });
});

test('subtitles keep every word, in order, and follow the sentences', () => {
  const text = 'Short one. ' + 'This is a much longer sentence, which has to be cut somewhere sensible because it would never fit on the two lines we have. The end is here now.';
  const c = subtitles(text, 10);
  assert.equal(c.map((x) => x.text).join(' '), text);
  assert.ok(c.every((x) => x.text.length <= 125));
  assert.ok(Math.abs(c.at(-1).to - 10) < 1e-6);
  assert.match(srt(c), /^1\n00:00:00,000 --> /);
  assert.equal(subtitles('Version 2.5 works', 1).length, 1);
  assert.doesNotMatch(ass([{ kind: 'say', from: 0, to: 1, text: 'a {\\b1} b' }]).split('[Events]')[1].replace(/\{\\an4[^}]*\}/, ''), /[{}]/);
});

const tools = spawnSync('ffmpeg', ['-version']).status === 0 && ['/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app'].some((f) => fs.existsSync(f));
test('films a real page, and refuses when the product does not do what is promised', { skip: !tools && 'needs Chrome and ffmpeg' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-test-'));
  const tool = path.resolve(import.meta.dirname ?? 'tests', '../hackathon/video/film.mjs');
  const run = (d, ...a) => { fs.writeFileSync(path.join(dir, 'demo.json'), JSON.stringify({ voice: 'none', ...d })); return spawnSync(process.execPath, [tool, path.join(dir, 'demo.json'), ...a], { encoding: 'utf8' }); };
  try {
    fs.writeFileSync(path.join(dir, 'page.html'), '<meta charset="utf-8"><input id="n"><button onclick="setTimeout(() => { o.textContent = `Hello ${n.value}` }, 3000)">Go</button><p id="o"></p>');
    const url = path.join(dir, 'page.html');
    const act = [{ type: ['#n', 'Zoé'] }, { click: 'text=Go' }, { waitFor: 'text=Hello' }, { expect: 'text=Hello Zoé' }, { zoom: '#o' }];
    const good = run({ url: 'page.html', scenes: [{ card: { title: 'T' }, say: 'Hi.' }, { say: 'It greets.', do: act }] });
    assert.equal(good.status, 0, good.stderr);
    assert.match(good.stdout, /was shortened/);
    assert.ok(fs.statSync(path.join(dir, 'demo.mp4')).size > 5000);
    fs.rmSync(path.join(dir, 'demo.mp4'));
    const broken = run({ url: 'page.html', scenes: [{ say: 'It sings.', do: [{ expect: 'text=La la', timeout: 300 }] }] });
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /Scene 1, action 1.*not visible/);
    assert.ok(!fs.existsSync(path.join(dir, 'demo.mp4')));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
