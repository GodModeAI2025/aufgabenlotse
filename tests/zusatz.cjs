'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  pw = require('playwright'),
  assert = require('node:assert/strict');
const work = fs.mkdtempSync(path.resolve('.work/profil-'));
const url = require('node:url').pathToFileURL(path.resolve(process.env.APP_DIR || '.', 'index.html')).href;
const open = (engine, dir) =>
  pw[engine].launchPersistentContext(path.join(work, dir), {
    executablePath: process.env[engine.toUpperCase()],
    headless: true,
    offline: true,
    timezoneId: 'Europe/Berlin',
    locale: 'de-DE',
  });
const action = async (p, a) => {
  await p
    .locator('[data-act="' + a + '"]:visible')
    .first()
    .click();
  await p.waitForFunction(() => !working);
};
async function newTab(ctx) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  await p.goto(url);
  await p.waitForSelector('h1');
  return p;
}
async function run(engine) {
  let ctx = await open(engine, engine);
  try {
    let p = await newTab(ctx);
    await p.keyboard.press('n');
    await p.keyboard.type('Probe 2027-01-19 P2');
    await p.press('#line', 'Enter');
    await p.click('footer .primary');
    await p.waitForSelector('.task');
    await p.fill('#line', 'Wiederfinden');
    await p.close({ runBeforeUnload: false });
    await ctx.close();
    ctx = await open(engine, engine);
    p = await newTab(ctx);
    assert.equal(await p.inputValue('#line'), 'Wiederfinden');
    assert.equal(await p.evaluate(() => state.tasks[0]?.due), '2027-01-19');
    console.log(engine, 'Browserneustart mit Offline-Profil OK');
    await p.fill('#line', '');
    await p.keyboard.press('Escape');
    await p.keyboard.press('/');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'search');
    await p.keyboard.press('Escape');
    await action(p, 'help');
    await p.keyboard.press('Escape');
    assert(!(await p.isVisible('dialog')));
    await p.click('[data-v=all]');
    await action(p, 'tick');
    assert(await p.evaluate(() => state.tasks[0].done));
    await p.click('[data-v=done]');
    await action(p, 'tick');
    assert(!(await p.evaluate(() => state.tasks[0].done)));
    await p.click('[data-v=week]');
    await action(p, 'planDay');
    await p.fill('[name=title]', 'Woche');
    await action(p, 'step');
    await action(p, 'removeStep');
    await p.click('footer .primary');
    await p.waitForSelector('.task');
    assert.equal(await p.evaluate(() => state.tasks[1].steps.length), 0);
    await p.click('#data');
    await p.click('dialog [data-v=common]');
    await action(p, 'noChecks');
    await p.click('footer .primary');
    assert((await p.textContent('#err')).includes('mindestens'));
    await action(p, 'allChecks');
    assert.equal(await p.locator('[name=item]:checked').count(), 2);
    await action(p, 'close');
    await p.click('#data');
    await p
      .locator('#import')
      .setInputFiles({
        name: 'events.ics',
        mimeType: 'text/calendar',
        buffer: Buffer.from(
          'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:test\r\nDTSTART:20270118T230000Z\r\nSUMMARY:Plan\\, Ein\r\n trag\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:test2\r\nDTSTART:20270119T090000\r\nRRULE:FREQ=DAILY\r\nSUMMARY:Serie\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n',
        ),
      });
    await p.waitForSelector('footer .primary');
    assert((await p.textContent('dialog')).includes('1 nicht unterstützt'));
    await p.click('footer .primary');
    await p.waitForFunction(() => state.events.length === 1);
    assert.deepEqual(await p.evaluate(() => state.events[0]), {
      id: 'test',
      due: '2027-01-19',
      time: '00:00',
      title: 'Plan, Eintrag',
    });
    await p.click('[data-v=all]');
    await p.locator('.taskmain').filter({ hasText: 'Probe' }).first().click();
    await p.fill('[name=due]', await p.evaluate(() => today()));
    await p.click('footer .primary');
    await p.waitForFunction(() => !working && !document.querySelector('dialog').open);
    await p.click('[data-v=day]');
    await p.click('#data');
    await p
      .locator('#import')
      .setInputFiles({
        name: 'today.ics',
        mimeType: 'text/calendar',
        buffer: Buffer.from(
          'BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:today\nDTSTART;VALUE=DATE:' +
            (await p.evaluate(() => today().replaceAll('-', ''))) +
            '\nSUMMARY:Tag\nEND:VEVENT\nEND:VCALENDAR',
        ),
      });
    await p.click('footer .primary');
    await action(p, 'event');
    await p.click('footer .primary');
    await p.waitForFunction(() => state.events.length === 1);
    console.log(engine, 'Tastatur, Woche, Auswahl und externe ICS-Testdaten OK');
    await p.addInitScript(() => {
      window.testStarts = 0;
      const recognition = class {
        start() {
          window.testStarts++;
          this.onresult({ results: [[{ transcript: 'Probe morgen um 10 Uhr' }]] });
        }
        stop() {
          this.onend();
        }
        abort() {}
      };
      Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: recognition });
    });
    await p.reload();
    await action(p, 'voice');
    assert.equal(await p.evaluate(() => testStarts), 0);
    await action(p, 'listen');
    await action(p, 'stop');
    assert.equal(await p.evaluate(() => testStarts), 1);
    assert.equal(await p.inputValue('textarea'), 'Probe morgen um 10 Uhr');
    await p.fill('textarea', 'Geändert morgen um 10 Uhr');
    await p.click('footer .primary');
    assert.equal(await p.inputValue('#line'), 'Geändert morgen um 10 Uhr');
    assert((await p.textContent('#preview')).includes('10:00'));
    await p.addInitScript(() => {
      Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw Error('kein Speicher');
        },
      });
    });
    await p.reload();
    await action(p, 'voice');
    assert.equal(await p.locator('[data-act=listen]').count(), 0);
    await p.fill('textarea', 'Texteingabe');
    await p.click('footer .primary');
    await p.click('#add');
    await p.click('footer .primary');
    await p.waitForSelector('.task');
    assert.equal(await p.evaluate(() => local), false);
    await action(p, 'mode');
    await p.click('#banner [data-act=mode]');
    assert.equal(await p.evaluate(() => state.tasks[0].title), 'Texteingabe');
    console.log(engine, 'Simulation Sprache und fehlender Speicher OK');
  } finally {
    await ctx.close();
  }
}
(async () => {
  for (const e of ['chromium', 'webkit']) await run(e);
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
