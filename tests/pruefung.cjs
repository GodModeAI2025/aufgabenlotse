'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http'),
  assert = require('node:assert/strict');
const pw = require('playwright');
const root = path.resolve(process.env.APP_DIR || '.'),
  work = fs.mkdtempSync(path.resolve('.work/run-'));
const server = http.createServer((req, res) => {
  if (!['/index.html', '/sw.js'].includes(req.url)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    'content-type',
    req.url.endsWith('html') ? 'text/html;charset=utf-8' : 'application/javascript',
  );
  res.end(fs.readFileSync(root + req.url));
});
const errors = [];
const selector = (a) => '[data-act="' + a + '"]',
  click = (p, s) => p.locator(s).first().click(),
  act = async (p, a) => {
    await click(p, selector(a) + ':visible');
    await p.waitForFunction(() => !working);
  };
const field = (p, k, v) => p.locator('[name="' + k + '"]').fill(v),
  submit = async (p) => {
    await click(p, 'footer .primary');
    await p
      .locator('dialog')
      .waitFor({ state: 'hidden', timeout: 1700 })
      .catch(async (e) => {
        throw Error((await p.locator('#err').textContent()) || e.message);
      });
  };
const tasks = (p) => p.evaluate(() => state.tasks);
const byName = (p, n) => p.locator('button').filter({ hasText: n }).first();
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function getFile(p, action) {
  const pending = p.waitForEvent('download');
  await action();
  const dl = await pending,
    buf = fs.readFileSync(await dl.path());
  assert(buf.length > 10);
  return { name: dl.suggestedFilename(), mimeType: 'application/octet-stream', buffer: buf };
}
const decode = (file) => JSON.parse(file.buffer.toString());
async function upload(p, file) {
  await click(p, '#data');
  await p.locator('#import').setInputFiles(file);
  await p.waitForFunction(
    () => !document.querySelector('#import') || document.querySelector('#err').textContent,
  );
}
async function download(p, type) {
  await click(p, '#data');
  if (type === 'backup') return getFile(p, () => act(p, 'backup'));
  await click(p, type === 'share' ? 'dialog [data-act="share"]' : 'dialog [data-v="' + type + '"]');
  return getFile(p, () => submit(p));
}
async function tab(ctx, url) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(4500);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on('request', (req) => {
    if (/^https?:/.test(req.url()) && !req.url().startsWith('http://127.0.0.1:')) errors.push(req.url());
  });
  await p.goto(url);
  await p.locator('h1').waitFor();
  return p;
}
async function screenshot(p, name) {
  await p.mouse.move(1, 1);
  await p.evaluate(() => document.fonts.ready);
  await nap(200);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überbreite ' + name);
  assert(
    await p.evaluate(
      () =>
        !document.querySelector('dialog[open]') ||
        document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1,
    ),
    'Dialogüberbreite ' + name,
  );
  await p.screenshot({ path: path.join(work, name + '.png'), animations: 'disabled' });
}
async function visual(p, label) {
  await act(p, 'mode');
  await p.setViewportSize({ width: 1340, height: 980 });
  await p.fill('#line', 'Logbuch prüfen jeden zweiten Dienstag um 10 Uhr #Reise @Crew P1 45 min');
  await screenshot(p, label + '-eingabe');
  await p.fill('#line', '');
  for (const [w, h] of [
    [1340, 960],
    [320, 700],
    [390, 844],
    [760, 340],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    assert.equal(await p.locator('#dates [data-act=shift]:visible').count(), 2);
    await screenshot(p, label + '-' + w);
    await click(p, '#add');
    await screenshot(p, label + '-form-' + w);
    await act(p, 'close');
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await act(p, 'menu');
  await act(p, 'help');
  await p.selectOption('[name=tone]', 'dark');
  await act(p, 'close');
  await screenshot(p, label + '-dunkel');
  await act(p, 'menu');
  await act(p, 'help');
  await p.check('[name=contrast]');
  await act(p, 'close');
  await screenshot(p, label + '-kontrast');
  await act(p, 'menu');
  await act(p, 'help');
  await p.uncheck('[name=contrast]');
  await p.selectOption('[name=tone]', 'auto');
  await act(p, 'close');
  await p.setViewportSize({ width: 1340, height: 960 });
  await click(p, '[data-v=month]');
  await screenshot(p, label + '-monat');
  await act(p, 'shift');
  await act(p, 'date');
  await click(p, '[data-v=week]');
  await act(p, 'move');
  await field(p, 'due', '2027-01-03');
  await submit(p);
  assert((await tasks(p)).some((x) => x.due === '2027-01-03'));
  await act(p, 'reset');
  await submit(p);
  assert(!(await tasks(p)).some((x) => x.due === '2027-01-03'));
  await click(p, '#banner [data-act=mode]');
  assert.equal((await tasks(p)).length, 0);
}
async function edges(p) {
  const results = await p.evaluate(() => {
    let n = (rule, anchor, due = anchor, now = due) => next({ rule, anchor, due }, now);
    return [
      n('month', '2027-01-31'),
      n('month', '2027-01-31', '2027-02-28'),
      n('year', '2024-02-29', '2027-02-28'),
      n('fortnight', '2027-01-19', '2027-01-19', '2027-02-15'),
      n('work', '2027-01-22'),
      n('end', '2027-01-31', '2027-02-28'),
      parse('Probe am 31.02.2027 um 26 Uhr Rest').title,
      parse('Plan 19. Januar 2027 um 8:05 Uhr').time,
      !!dst('2027-03-28', '02:30'),
      !!dst('2027-10-31', '02:30'),
      parse('A am 29.02.2028').due,
      parse('B 2027-01-19').due,
      parse('Unbekannt jeden zweiten Dienstag um 10 Uhr #Reise p2 @Crew 75 min', '2027-01-18'),
    ];
  });
  assert.deepEqual(results, [
    '2027-02-28',
    '2027-03-31',
    '2028-02-29',
    '2027-02-16',
    '2027-01-25',
    '2027-03-31',
    'Probe am 31.02.2027 um 26 Uhr Rest',
    '08:05',
    true,
    true,
    '2028-02-29',
    '2027-01-19',
    {
      title: 'Unbekannt',
      due: '2027-01-19',
      time: '10:00',
      rule: 'fortnight',
      priority: 2,
      tags: ['Reise'],
      assignee: 'Crew',
      durationMinutes: 75,
    },
  ]);
}
async function mcp(p) {
  const caps = await p.evaluate(() => [
    typeof document.modelContext?.registerTool,
    typeof document.modelContext?.getTools,
    typeof document.modelContext?.executeTool,
  ]);
  console.log('WebMCP', caps);
  if (!caps.every((c) => c === 'function')) return;
  const find = () =>
    p.evaluate(async () =>
      (await document.modelContext.getTools()).some((x) => x.name === 'aufgabenlotse_termin_pruefen'),
    );
  assert(!(await find()));
  await act(p, 'help');
  await act(p, 'mcp');
  await byName(p, 'WebMCP widerrufen').waitFor();
  assert(await find());
  const result = await p.evaluate(async () => {
    const tool = (await document.modelContext.getTools()).find(
      (x) => x.name === 'aufgabenlotse_termin_pruefen',
    );
    return await document.modelContext.executeTool(tool, { text: 'Probe jährlich am 19.01.2027 um 10 Uhr' });
  });
  console.log('executeTool', JSON.stringify(result));
  assert(JSON.stringify(result).includes('2028-01-19'));
  assert.equal((await tasks(p)).length, 0);
  await act(p, 'mcp');
  await byName(p, 'WebMCP freigeben').waitFor();
  assert(!(await find()));
  await act(p, 'close');
}
async function addSeries(p) {
  await p.fill('#line', 'Leuchtfeuer prüfen jeden zweiten Dienstag um 10 Uhr #Reise @Crew P1 45 min');
  assert((await p.textContent('#preview')).includes('Alle zwei Wochen'));
  await p.press('#line', 'Enter');
  await field(p, 'project', 'Hafen');
  await field(p, 'section', 'Ankunft');
  await field(p, 'notes', 'Wind, Öl; Grüße\nzweite Zeile');
  await act(p, 'step');
  await p.fill('[aria-label=Teilaufgabe]', 'Öl prüfen');
  await p.check('#steps input[type=checkbox]');
  await submit(p);
  const [t] = await tasks(p);
  assert.equal(t.assignee, 'Crew');
  assert.equal(t.steps[0].done, true);
  assert.equal(t.time, '10:00');
  assert.equal(t.title, 'Leuchtfeuer prüfen');
  await act(p, 'tick');
  const [advanced] = await tasks(p);
  if (!advanced.history.length) console.log(await p.textContent('#toast'));
  assert.equal(advanced.history.length, 1);
  assert.equal(advanced.steps[0].done, false);
  await act(p, 'undo');
  assert.deepEqual((await tasks(p))[0], t);
  await act(p, 'edit');
  await field(p, 'title', 'Einmalig geändert');
  await field(p, 'assignee', 'Crew 2');
  await submit(p);
  await act(p, 'tick');
  assert.equal((await tasks(p))[0].title, t.title);
  await click(p, '[data-v=done]');
  await act(p, 'history');
  await submit(p);
  assert.equal((await tasks(p))[0].assignee, 'Crew 2');
  await click(p, '[data-v=all]');
  await act(p, 'edit');
  await p.selectOption('[name=scope]', 'series');
  await field(p, 'title', t.title);
  await field(p, 'assignee', 'Crew');
  await submit(p);
  await act(p, 'tick');
  await click(p, '[data-v=all]');
  return (await tasks(p))[0];
}
async function extras(p) {
  await act(p, 'filter');
  await p.selectOption('[name=who]', 'Crew');
  await submit(p);
  assert.equal(await p.locator('.task').count(), 1);
  await act(p, 'clear');
  await p.fill('#search', 'kein Treffer');
  assert.equal(await p.locator('.task').count(), 0);
  await p.fill('#search', 'Wind');
  assert.equal(await p.locator('.task').count(), 1);
  await p.fill('#search', '');
  await act(p, 'voice');
  assert.equal(await p.locator('textarea').count(), 1);
  await field(p, 'transcript', 'Ausflug gestern #Wald');
  await submit(p);
  assert.equal(await p.inputValue('#line'), 'Ausflug gestern #Wald');
  await click(p, '#add');
  await submit(p);
  await click(p, '[data-v=late]');
  assert.equal(await p.locator('.task').count(), 1);
  await click(p, '#add');
  await field(p, 'title', 'Ausflug');
  await field(p, 'due', (await tasks(p))[1].due);
  await click(p, 'footer .primary');
  await p.check('[name=allow]');
  await submit(p);
  assert.equal((await tasks(p)).length, 3);
  await act(p, 'undo');
  await click(p, '[data-v=late]');
  await act(p, 'edit');
  await act(p, 'delete');
  await submit(p);
  assert.equal((await tasks(p)).length, 1);
  await act(p, 'newProject');
  await field(p, 'name', 'Sand');
  await submit(p);
  await act(p, 'rename');
  await field(p, 'name', 'Sandbank');
  await submit(p);
  assert.equal(await p.textContent('h1'), 'Sandbank');
  await act(p, 'rename');
  await act(p, 'dropProject');
  await submit(p);
  await act(p, 'data');
  await click(p, 'details summary');
  await act(p, 'past');
  await submit(p);
  assert(await p.evaluate(() => state.projects.includes('Sandbank')));
  await act(p, 'undo');
}
async function twoTabs(p, ctx, url) {
  const b = await tab(ctx, url);
  if (!(await tasks(b)).length) {
    console.log('Tab B separater Speicher');
    await b.close();
    return;
  }
  await click(b, '#add');
  await field(b, 'title', 'Formular B');
  await click(p, '[data-v=all]');
  await act(p, 'edit');
  await field(p, 'notes', 'Stand A');
  await submit(p);
  await b.bringToFront();
  await b.waitForFunction(() => state.tasks[0].notes === 'Stand A');
  assert.equal(await b.inputValue('[name=title]'), 'Formular B');
  await click(b, 'footer .primary');
  assert(await b.isVisible('dialog'));
  await act(b, 'close');
  const file = await download(b, 'common');
  assert.equal(decode(file).tasks[0].notes, 'Stand A');
  await p.fill('#line', 'Entwurf A');
  await click(b, '[data-v=all]');
  await act(b, 'edit');
  await field(b, 'notes', 'Stand B');
  await submit(b);
  await p.bringToFront();
  await p.waitForFunction(() => state.tasks[0].notes === 'Stand B');
  assert.equal(await p.inputValue('#line'), 'Entwurf A');
  assert.equal(decode(await download(p, 'common')).tasks[0].notes, 'Stand B');
  await b.close();
  console.log('Tab A ↔ B, Formular und Exporte OK');
}
async function suite(engine, url, protocol) {
  const label = engine + '-' + protocol;
  const args =
    engine === 'chromium' && protocol === 'http' ? ['--enable-experimental-web-platform-features'] : [];
  const browser = await pw[engine].launch({ executablePath: process.env[engine.toUpperCase()], args });
  const profile = () =>
    browser.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true });
  try {
    console.log(label, browser.version());
    const a = await profile(),
      p = await tab(a, url);
    await edges(p);
    await mcp(p);
    await visual(p, label);
    console.log('Ansichten OK');
    const t = await addSeries(p);
    console.log('Serie', t.due);
    const common = await download(p, 'common'),
      share = await download(p, 'share'),
      backup = await download(p, 'backup'),
      ics = await download(p, 'ics');
    assert.equal(decode(common).format, 'arbeitsschritte/1');
    assert.deepEqual(
      Object.keys(decode(common).tasks[0]),
      'id title notes due priority durationMinutes assignee project done'.split(' '),
    );
    assert.equal(decode(common).tasks[0].due, t.due);
    assert.deepEqual(decode(backup).state.tasks[0], t);
    assert.equal((ics.buffer.toString().match(/BEGIN:VEVENT/g) || []).length, 2);
    assert(ics.buffer.toString().includes('DTSTART:' + t.due.replaceAll('-', '') + 'T100000'));
    assert(
      ics.buffer
        .toString()
        .split('\r\n')
        .every((l) => Buffer.byteLength(l) <= 75),
    );
    const b = await profile(),
      q = await tab(b, url);
    assert.equal((await tasks(q)).length, 0);
    await upload(q, share);
    await submit(q);
    assert.deepEqual((await tasks(q))[0], t);
    await act(q, 'tick');
    const newer = (await tasks(q))[0],
      returned = await download(q, 'share');
    await upload(p, returned);
    assert((await p.textContent('dialog')).includes('Rücklauf'));
    await submit(p);
    assert.deepEqual((await tasks(p))[0], newer);
    await act(p, 'edit');
    await field(p, 'title', 'Änderung A');
    await submit(p);
    await act(q, 'edit');
    await field(q, 'title', 'Änderung B');
    await submit(q);
    const conflict = await download(q, 'share');
    await upload(p, conflict);
    assert((await p.textContent('dialog')).includes('Konflikt'));
    await click(p, 'footer .primary');
    assert(await p.isVisible('dialog'));
    await screenshot(p, label + '-konflikt');
    await p.selectOption('[name=r0]', 'take');
    await submit(p);
    assert.equal((await tasks(p))[0].title, 'Änderung B');
    await upload(p, conflict);
    assert((await p.textContent('dialog')).includes('Identisch'));
    await act(p, 'close');
    await b.close();
    console.log('Projektdatei hin und zurück, Konflikt OK');
    const c = await profile(),
      r = await tab(c, url);
    await upload(r, common);
    await submit(r);
    assert.equal((await tasks(r))[0].id, t.id);
    await upload(r, common);
    assert((await r.textContent('dialog')).includes('Identisch'));
    await act(r, 'close');
    await upload(r, ics);
    await submit(r);
    assert.equal(await r.evaluate(() => state.events.length), 2);
    await upload(r, ics);
    assert((await r.textContent('dialog')).includes('2 bereits vorhanden'));
    await act(r, 'close');
    await act(r, 'data');
    await act(r, 'clearEvents');
    await submit(r);
    assert.equal(await r.evaluate(() => state.events.length), 0);
    const make = (tasks) => ({
      name: 'in.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: 'arbeitsschritte/1', tasks })),
    });
    let minimal = { id: 'probe', title: '<img src=x onerror=alert(1)>' };
    await upload(r, make([minimal]));
    await submit(r);
    assert.equal((await tasks(r))[1].title, minimal.title);
    assert.equal(await r.locator('img').count(), 0);
    for (const file of [
      make([minimal, minimal]),
      make([{ ...minimal, due: '2027-02-29' }]),
      make([{ ...minimal, priority: 0 }]),
      make([{ ...minimal, durationMinutes: '30' }]),
      make([{ ...minimal, done: 1 }]),
      { ...backup, buffer: Buffer.from('{"format":"aufgabenlotse-sicherung/1","state":{"tasks":[]}}') },
      { ...backup, buffer: Buffer.from('ungültig') },
    ]) {
      await upload(r, file);
      assert((await r.textContent('#err')).length > 0);
      await act(r, 'close');
      assert.equal((await tasks(r)).length, 2);
    }
    await c.close();
    const d = await profile(),
      s = await tab(d, url);
    await upload(s, backup);
    await submit(s);
    assert.deepEqual((await tasks(s))[0], t);
    console.log('Frische Profile, Reimport und negative Fälle OK');
    await extras(s);
    await twoTabs(s, d, url);
    await s.fill('#line', 'Tababbruch Entwurf');
    const saved = await tasks(s);
    if (protocol === 'http')
      await s.evaluate(async () => await navigator.serviceWorker.ready.then(() => true));
    await s.close({ runBeforeUnload: false });
    await d.setOffline(true);
    let restart = await tab(d, url);
    assert.deepEqual(await tasks(restart), saved);
    assert.equal(await restart.inputValue('#line'), 'Tababbruch Entwurf');
    console.log('Offline neuer Tab OK');
    await d.close();
    await a.close();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  console.log(work);
  try {
    for (const engine of ['chromium', 'webkit'])
      for (const protocol of ['file', 'http']) {
        if (process.argv[2] && !(engine + '-' + protocol).includes(process.argv[2])) continue;
        await suite(
          engine,
          protocol === 'file'
            ? require('node:url').pathToFileURL(root + '/index.html').href
            : 'http://127.0.0.1:' + server.address().port + '/index.html',
          protocol,
        );
      }
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
