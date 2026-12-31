// Opens the real site in a real browser and checks it the way a reader would use it.
//
//   node tools/test_app.mjs                 every test
//   node tools/test_app.mjs pages offline   only these parts (story, news, pages, names, events, states, lives, groups, long, search, switch, layout, panels, offline)
//
// Needs Node 18 or newer and Playwright with Chromium.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = async (path) => JSON.parse(await readFile(join(ROOT, path), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const SITE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();


let passed = 0;
const failed = [];
const check = (ok, what) => { if (ok) passed += 1; else { failed.push(what); console.log(`  FAILED  ${what}`); } };

const SCREENS = {
  laptop: { viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  sideways: { viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 820, height: 1180 }, screen: { width: 820, height: 1180 }, isMobile: true, hasTouch: true },
};

// Opens a new reader's browser. Every console problem and failed request on any page is a failure.
async function reader(kind, { saved = {}, expect = [], ...options } = {}) {
  const ignore = [...expect, 'Service Worker registration blocked by Playwright'];
  const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce', ...SCREENS[kind], ...options });
  if (Object.keys(saved).length) {
    await context.addInitScript((x) => { for (const [k, v] of Object.entries(x)) if (localStorage.getItem(`bd.${k}`) === null) localStorage.setItem(`bd.${k}`, v); }, saved);
  }
  const page = await context.newPage();
  const problem = (text) => { if (!ignore.some((x) => text.includes(x))) check(false, `${kind} ${page.url().split('#')[1] || 'home'}: ${text}`); };
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problem(m.text()); });
  page.on('pageerror', (e) => problem(e.message));
  page.go = async (hash) => {
    await page.goto(SITE + (hash ? `#${hash}` : ''));
    await page.reload();
    await ready(page);
  };
  page.to = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await ready(page, hash); };
  return page;
}
const ready = (page, hash) => page.waitForFunction((h) => document.querySelector('#main h1') && (!h || document.documentElement.dataset.shown === h.split('--')[0]), hash);
const html = (page, name) => page.evaluate((n) => document.documentElement.dataset[n], name);
const pick = (page, name, value, inside = '') => page.locator(`${inside} input[data-pref="${name}"][value="${value}"]`).first().check({ force: true });
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

const { chapters } = await read('content/index.json');
const opened = chapters.filter((c) => c.ready).map((c) => c.n);
const files = await Promise.all(opened.map((n) => read(`content/chapters/${n}.json`)));
const peopleFile = (await read('content/people.json')).people;
const events = files[0].events.map((id) => `1-${id}`);
const stories = files.flatMap((c) => c.states.map((id) => `${c.n}-${id}`));
const every = files.flatMap((c) => [...c.events, ...c.states].map((id) => `${c.n}-${id}`));
const persons = Object.keys(peopleFile).map((id) => `person-${id}`);
const states = Object.keys((await read('content/states.json')).states).map((id) => `state-${id}`);
const names = async (folder) => (await readdir(join(ROOT, folder)).catch(() => [])).filter((f) => /^[^.]+\.json$/.test(f)).map((f) => f.slice(0, -5));       // without the translations
const groups = await names('content/groups');
const last = files.at(-1);
const { sources } = await read('content/sources.json');
const paperOf = (report) => report.s[0].split('-')[1];
const ALL = ['home', ...opened.map((n) => `chapter-${n}`), ...every, 'events', 'states', ...states, 'people', ...persons, 'parties', ...groups.map((id) => `group-${id}`), 'about'];
const MAIN = ['home', `chapter-${last.n}`, events[1], events[8], stories[1], 'events', 'states', 'state-kerala', 'people', persons[5], 'parties', 'about'];

// What must be true of every page.
const lookOver = ([known, name]) => {
  const root = document.documentElement;
  const main = document.querySelector('#main');
  const faults = [];
  if (root.scrollWidth > root.clientWidth + 1) faults.push(`scrolls sideways by ${root.scrollWidth - root.clientWidth}px`);
  if (document.querySelectorAll('h1').length !== 1) faults.push('needs exactly one main heading');
  if (!document.title || document.title.includes('undefined')) faults.push('has no title');
  const text = document.body.innerText;
  for (const bad of ['undefined', 'NaN', '[object', 'null,']) if (text.includes(bad)) faults.push(`shows "${bad}"`);
  const code = main.innerText.match(/.{0,20}\{#?[a-z0-9-]+\|.{0,20}/);
  if (code) faults.push(`shows the code of a link: ${code[0]}`);
  const raw = text.match(/\b(ev|events|ch|side|by|flip|theme|view|size|tool|pager|people|home|how|states|state|kind|kinds|camp|stand|sources|map|fold|draft|jump|about|error|find|know|group|parts)\.[a-z]+(\.[a-z]+)*\b/g);
  if (raw && raw.some((w) => !/\.(com|in|org)$/.test(w))) faults.push(`shows a word key: ${raw[0]}`);
  for (const img of main.querySelectorAll('img')) { img.loading = 'eager'; if (!img.getAttribute('src')) faults.push('has a picture without a file'); }
  for (const a of document.querySelectorAll('a[href^="#"]:not([data-cite]):not(.skip)')) {
    const to = a.getAttribute('href').slice(1).split('--')[0];
    if (!known.includes(to)) faults.push(`has a dead link: #${to}`);
  }
  for (const a of document.querySelectorAll('a[target="_blank"]')) if (!/^https:\/\//.test(a.href) || !a.rel.includes('noopener')) faults.push(`has an unsafe link: ${a.href}`);
  for (const b of document.querySelectorAll('.seg .face')) if (b.offsetParent && b.scrollWidth > b.clientWidth + 1) { faults.push(`cuts off the word "${b.textContent.trim()}" on a switch`); break; }
  const listed = new Set([...main.querySelectorAll('#sources .src-n')].map((n) => n.textContent));
  for (const c of main.querySelectorAll('.cite')) for (const n of c.textContent.split(', ')) if (!listed.has(n)) faults.push(`source ${n} is not in the list`);
  for (const el of document.querySelectorAll('button, a[href], input')) {
    const name = el.getAttribute('aria-label') || el.textContent.trim() || el.labels?.[0]?.textContent.trim();
    if (!name) faults.push(`has a control without a name: ${el.outerHTML.slice(0, 80)}`);
  }
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  const twice = ids.find((id, i) => ids.indexOf(id) !== i);
  if (twice) faults.push(`uses the id "${twice}" twice`);
  // First the story, the same for everybody. A side may only speak in the part that comes after it.
  if (/\bTODO\b/.test(text)) faults.push('is not finished');
  const sides = main.querySelector('#sides');
  for (const el of document.querySelectorAll('.side, .slab, .flip, .tag, input[data-pref="side"]')) if (!el.closest('#sides')) { faults.push(`lets a side speak outside its part: ${el.outerHTML.slice(0, 80)}`); break; }
  for (const id of ['story', 'know', 'numbers', 'front', 'days', 'people', 'open', 'events', 'in-states', 'before']) {
    const el = main.querySelector(`#${id}`);
    if (sides && el && !(el.compareDocumentPosition(sides) & Node.DOCUMENT_POSITION_FOLLOWING)) faults.push(`shows the two sides before #${id}`);
  }
  const switches = document.querySelectorAll('input[data-pref="side"]').length;
  if (/^(\d+|chapter|group)-/.test(name) ? switches !== 3 : !/^person-/.test(name) && (sides || switches)) faults.push(`has ${switches} choices of a side`);
  return faults;
};

const PARTS = {
  // The reader's first minutes: the app opens with the story, and every event tells it whole before anything else.
  async story() {
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go('');
      const home = await page.evaluate(() => {
        const main = document.querySelector('#main').cloneNode(true);
        main.querySelector('.how').remove();             // the only place at the start that explains the two sides
        return { said: main.textContent.match(/\b(Left|Right)\b(?! parties\b)/)?.[0], told: [...document.querySelectorAll('.told > li')].map((li) => [li.querySelectorAll('.text p').length, li.querySelectorAll('.figs > div').length]) };
      });
      check(!home.said, `${kind}: the start page says "${home.said}" before the story`);
      check(home.told.length === opened.length && home.told.every(([p, n]) => p > 0 && n === 3), `${kind}: the start page tells every chapter, with three numbers (${JSON.stringify(home.told)})`);
      // All chapters stand on one screen, each with a picture of its own, and a picture leads to its story further down.
      const glance = await page.evaluate(() => {
        const bars = [...document.querySelectorAll('#top, #dock')].filter((el) => ['sticky', 'fixed'].includes(getComputedStyle(el).position)).reduce((sum, el) => sum + el.offsetHeight, 0);
        const all = [...document.querySelectorAll('#glance button')];
        return { n: all.length, pictures: new Set(all.map((b) => b.querySelector('svg').innerHTML)).size, over: document.querySelector('#glance').offsetHeight - (innerHeight - bars) };
      });
      check(glance.n === opened.length && glance.pictures === opened.length && glance.over <= 1, `${kind}: every chapter has its picture, all on one screen (${JSON.stringify(glance)})`);
      for (const n of opened) {
        await page.locator(`#glance [data-goto="told-${n}"]`).click(); await settle(page);
        const top = await page.evaluate((id) => document.getElementById(id).getBoundingClientRect().top, `told-${n}`);
        check(top >= 0 && top < 90, `${kind}: the picture of chapter ${n} leads to its story (${top})`);
      }
      await page.locator('.head a.button').click(); await ready(page, 'chapter-1');
      await page.locator('.head a.button').click(); await ready(page, events[0]);
      check(true, `${kind}: two taps lead from the start page to the first event`);
      for (const name of every) {
        await page.to(name);
        const got = await page.evaluate(() => ({
          order: [...document.querySelectorAll('#main article [id]')].map((e) => e.id).filter((id) => ['story', 'numbers', 'days', 'people', 'open', 'sides', 'agree', 'tellings', 'outside', 'sources'].includes(id)).join(' '),
          parts: document.querySelectorAll('#story .part').length,
          bare: [...document.querySelectorAll('#story p, #story .cutting')].filter((p) => p.textContent.length > 60 && !p.querySelector('.cite') && !p.closest('.cutting blockquote')).length,
          numbers: document.querySelectorAll('#numbers .fig').length,
          who: document.querySelectorAll('#people .who-cards a').length,
        }));
        check(got.order === 'story numbers days people open sides agree tellings outside sources' && got.parts >= 3 && !got.bare && got.numbers > 0 && got.who > 0, `${kind} ${name}: the whole story comes first (${JSON.stringify(got)})`);
      }
      const link = page.locator('#story a[href^="#person-"]').first();   // a name, not the number of a source
      const to = (await link.getAttribute('href')).slice(1);
      await link.click(); await ready(page, to);
      check(true, `${kind}: a name in the story opens its page`);
      await page.context().close();
    }));
  },

  // What a paper printed at the time: every report stands in its part of the story, word for word, with its printed page.
  // Every paper that a story quotes is explained once below its first report.
  async news() {
    const told = Object.fromEntries(await Promise.all(every.map(async (name) => [name, (await read(`content/events/${name.replace('-', '/')}.json`)).news || []])));
    check(Object.values(told).flat().length > 60, 'there are reports of the time');
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go(events[0]);
      for (const [name, news] of Object.entries(told)) {
        await page.to(name);
        const seen = await page.evaluate(() => {
          const parts = [...document.querySelectorAll('#story .part')];
          return {
            reports: [...document.querySelectorAll('.cutting')].map((c) => ({
              at: parts.indexOf(c.closest('.part')) + 1, h: c.querySelector('h4').textContent, note: !!c.querySelector('.note'),
              words: [...c.querySelectorAll('blockquote p:not(.deck)')].map((p) => { const x = p.cloneNode(true); x.querySelectorAll('.from, .cite').forEach((e) => e.remove()); return x.textContent.trim(); }),
              ours: c.querySelectorAll('.ours').length, fits: c.scrollWidth <= c.clientWidth + 1,
              link: c.querySelector('a.printed').href, about: c.querySelector('figcaption').innerText.replace(/\s+/g, ' '),
            })),
            told: document.querySelectorAll('#story .about-papers .cite').length,
          };
        });
        const right = seen.reports.length === news.length && news.every((n, i) => {
          const r = seen.reports[i];
          const issue = sources[n.s[0]];          // the paper, the day and, if its archive gives one, the page
          return r.at === n.at && r.h === n.h && r.words.join('|') === n.t.join('|') && r.note === !!n.note && r.ours === n.t.join('').split('[').length - 1
            && r.fits && r.link === new URL(issue.u).href && r.about === [issue.t, ...issue.d.split(', ')].join(' ');
        });
        check(right && seen.told === new Set(news.map(paperOf)).size, `${kind} ${name}: the reports of the time are shown as printed (${JSON.stringify(seen).slice(0, 400)})`);
      }
      // The headlines on the page of the chapter and on the start page open their stories.
      for (const n of opened) {
        const wanted = Object.entries(told).filter(([name]) => name.startsWith(`${n}-`)).flatMap(([name, news]) => news.filter((x) => x.front).map((x) => [x.s[0].match(/\d{4}-\d\d-\d\d/)[0], `#${name}`, x.h, x.front])).sort();
        const rows = (inside) => page.locator(`${inside} .fronts a`).evaluateAll((all) => all.map((a) => [a.getAttribute('href'), a.querySelector('b').textContent]));
        await page.to(`chapter-${n}`);
        check(JSON.stringify(await rows('#front')) === JSON.stringify(wanted.map((x) => x.slice(1, 3))), `${kind}: chapter ${n} shows its headlines in the order of the days`);
        const some = wanted[n % wanted.length];
        await page.locator('#front .fronts a', { hasText: some[2] }).click(); await ready(page, some[1].slice(1));
        check(await page.locator('.cutting h4', { hasText: some[2] }).count() === 1, `${kind}: a headline of chapter ${n} opens the story it belongs to`);
        await page.to('home');
        check(JSON.stringify(await rows(`.told > li:nth-child(${opened.indexOf(n) + 1})`)) === JSON.stringify(wanted.filter((x) => x[3] === 2).map((x) => x.slice(1, 3))), `${kind}: the start page shows three headlines of chapter ${n}`);
      }
      await page.context().close();
    }));
  },

  // Every page, on both screens: opens, fits, no dead links, every source number is in the list.
  async pages() {
    const walk = async (kind, list, saved = {}) => {
      const page = await reader(kind, { saved });
      await page.go(list[0]);
      for (const name of list) {
        await page.to(name);
        const faults = await page.evaluate(lookOver, [ALL, name]);
        check(!faults.length, `${kind} ${name} ${faults.join('; ')}`);
      }
      await page.context().close();
    };
    const half = Math.ceil(ALL.length / 2);
    await Promise.all([
      walk('laptop', ALL.slice(0, half)), walk('laptop', ALL.slice(half)),
      walk('phone', ALL.slice(0, half)), walk('phone', ALL.slice(half)),
      walk('tablet', MAIN), walk('sideways', MAIN),
      walk('phone', MAIN, { size: '1.4', side: 'left' }), walk('laptop', MAIN, { size: '1.4', side: 'right', theme: 'dark' }),
    ]);
    // In Kannada too, whose words are long.
    await Promise.all([
      walk('phone', ALL.slice(0, half), { lang: 'kn' }), walk('phone', ALL.slice(half), { lang: 'kn' }),
      walk('laptop', MAIN, { lang: 'kn' }), walk('phone', MAIN, { lang: 'kn', size: '1.4' }),
    ]);
    // Pictures really load.
    const page = await reader('laptop');
    await page.go('people');
    const broken = await page.evaluate(async () => {
      const all = [...document.querySelectorAll('#main img')];
      all.forEach((i) => { i.loading = 'eager'; });
      await Promise.all(all.map((i) => i.decode().catch(() => {})));
      return all.filter((i) => !i.naturalWidth).map((i) => i.src);
    });
    check(!broken.length, `pictures that do not load: ${broken}`);
    // A page that does not exist says so and offers a way back.
    const lost = await reader('phone', { expect: ['404', 'Page could not be shown'] });
    const closed = chapters.find((c) => !c.ready);
    for (const name of ['nothing-here', ...(closed ? [`chapter-${closed.n}`] : []), '1-no-such-event', 'person-nobody', 'person-constructor', 'state-nowhere', 'state-constructor', '%3Cimg%3E', '%']) {
      await lost.go(name);
      check(await lost.locator('#main a.button[href="#home"]').count() === 1, `#${name} shows the "could not be opened" page`);
    }
  },

  // Every answer says who held that view, on its own side only, and the name leads to that person's page.
  async names() {
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go(events[0]);
      for (const name of every) {
        await page.to(name);
        const seen = await page.evaluate(() => {
          const answers = [...document.querySelectorAll('.duo.ask .side')].filter((side) => side.querySelector('.says'));
          const all = [...document.querySelectorAll('.duo.ask .side')].length;
          const empty = answers.filter((a) => !a.querySelector('.says').innerText.trim()).length;
          return { all, named: answers.length, empty, questions: document.querySelectorAll('.duo.ask .mid h3').length };
        });
        check(seen.questions >= 3 && seen.named >= seen.questions * 2 && !seen.empty, `${kind} ${name}: every answer names its speaker (${JSON.stringify(seen)})`);
      }
      await page.to(events[0]);                     // the last page may have only speakers without a page of their own
      const link = page.locator('.says a').first();
      const to = (await link.getAttribute('href')).slice(1);
      await link.click(); await ready(page, to);
      check((await page.locator('#main h1').textContent()).length > 3, `${kind}: a speaker's name opens that person's page`);
      await page.context().close();
    }));
  },

  // The tab Events: every event once, in its year, with its three sentences whole. The bar leads to the chapters and the years.
  async events() {
    const told = await Promise.all(opened.map((n) => read(`content/synopses/${n}.json`)));
    const wanted = opened.flatMap((n, i) => Object.entries(told[i].years).flatMap(([year, list]) => Object.entries(list).map(([id, text]) => [`#${n}-${id}`, year, text])));
    check(wanted.length === every.length && every.every((name) => wanted.some(([to]) => to === `#${name}`)), 'every event has its three sentences');
    await Promise.all(['laptop', 'phone', 'tablet'].map(async (kind) => {
      const page = await reader(kind);
      await page.go('events');
      const rows = await page.evaluate(() => [...document.querySelectorAll('.all-events .rows > li')].map((li) => ({
        to: li.querySelector('a').getAttribute('href'), year: li.closest('.year').id.split('-')[2], text: li.querySelector('.line').textContent,
        whole: [...li.querySelectorAll('*')].every((e) => e.scrollHeight <= e.clientHeight + 2 || getComputedStyle(e).overflow === 'visible'),
      })));
      check(JSON.stringify(rows.map((r) => [r.to, r.year, r.text])) === JSON.stringify(wanted), `${kind}: all ${wanted.length} events stand in the list, in their years (${rows.length})`);
      check(rows.every((r) => r.whole), `${kind}: no synopsis is cut`);
      const menu = await page.evaluate(() => {
        const links = [...document.querySelectorAll('nav a[href="#events"]')].filter((a) => a.offsetParent)[0]?.closest('nav').querySelectorAll('a') || [];
        return { n: links.length, now: [...links].filter((a) => a.getAttribute('aria-current')).map((a) => a.getAttribute('href')), high: Math.max(...[...links].map((a) => a.getBoundingClientRect().height)), cut: [...links].some((a) => a.scrollWidth > a.clientWidth + 1) };
      });
      check(menu.n === 6 && menu.now.join() === '#events' && !menu.cut, `${kind}: six tabs, Events is marked, and every name fits (${JSON.stringify(menu)})`);
      // The bar leads to every chapter and stays in view; the years lead to their events.
      for (const n of [opened.at(-1), opened[0], opened[6]]) {
        await page.locator(`.years-jump [data-goto="ev-${n}"]`).click();
        await page.waitForFunction((id) => { const top = document.getElementById(id).getBoundingClientRect().top; return top > 0 && top < innerHeight / 2; }, `ev-${n}`);
        await page.waitForFunction((id) => document.querySelector('.years-jump [aria-current]')?.dataset.goto === id, `ev-${n}`);
        check(await page.locator('.years-jump').isVisible() && await page.evaluate(() => document.querySelector('.years-jump').getBoundingClientRect().top < 120), `${kind}: the bar with the years stays in view at chapter ${n}`);
        const year = Object.keys(told[opened.indexOf(n)].years).at(-1);
        await page.locator(`[data-goto="ev-${n}-${year}"]`).click();
        await page.waitForFunction((id) => { const top = document.getElementById(id).getBoundingClientRect().top; return top > 0 && top < innerHeight / 2; }, `ev-${n}-${year}`);
      }
      const some = wanted[wanted.length >> 1][0];
      await page.locator(`.all-events a[href="${some}"]`).first().click(); await ready(page, some.slice(1));
      check(await page.locator('#story').count() === 1, `${kind}: a row opens its event`);
      await page.goBack(); await ready(page, 'events');
      await page.go('events--kn');
      check(await page.locator('.all-events .rows > li').count() === wanted.length && await page.evaluate(() => [...document.querySelectorAll('.all-events .line')].every((p) => /[\u0c80-\u0cff]/.test(p.textContent))), `${kind}: the list is in Kannada`);
      check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${kind}: the Kannada list fits on the screen`);
      await page.context().close();
    }));
  },

  // The states: every state is listed once, from A to Z with West Bengal at the end, with its stories in the order of the
  // years. It opens from the list and shows facts for every ready chapter. A long list is folded until its button is pressed.
  async states() {
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go('states');
      const rows = await page.evaluate(() => [...document.querySelectorAll('.state-row')].map((r) => ({
        id: r.querySelector('.state-head a').getAttribute('href').slice(1), name: r.querySelector('.state-head a').textContent, letter: r.closest('.letter').querySelector('h2').textContent,
        told: [...r.querySelectorAll('.story-list a')].map((a) => a.getAttribute('href').slice(1)), from: [...r.querySelectorAll('.story-list .when')].map((w) => w.textContent.slice(0, 4)),
        tidy: new Set([...r.querySelectorAll('.story-list .when')].map((w) => Math.round(w.getBoundingClientRect().left))).size <= (document.documentElement.dataset.layout === 'laptop' ? 2 : 1),
      })));
      check(rows.length === states.length && new Set(rows.map((r) => r.id)).size === states.length, `${kind}: all ${states.length} states are listed once (${rows.length})`);
      const names = rows.map((r) => r.name);
      check(names.join() === [...names].sort((a, b) => a.localeCompare(b, 'en')).join() && names.at(-1) === 'West Bengal', `${kind}: the states stand from A to Z, West Bengal at the end (${names})`);
      check(rows.every((r) => r.letter === r.name[0]), `${kind}: every state stands under its letter`);
      check(JSON.stringify(rows.flatMap((r) => r.told).sort()) === JSON.stringify([...stories].sort()), `${kind}: every story of a state is in the list once`);
      check(rows.every((r) => r.tidy && r.from.join() === [...r.from].sort().join()), `${kind}: the stories of a state stand under each other in the order of the years`);
      const list = page.locator('#fold-west-bengal');
      const button = page.locator('[data-fold="west-bengal"]');
      check(await list.isVisible() === (kind === 'laptop') && await button.isVisible() === (kind === 'phone'), `${kind}: the stories are open on a laptop and folded on a phone`);
      if (kind === 'phone') {
        await button.click();
        check(await list.isVisible() && await button.getAttribute('aria-expanded') === 'true', `${kind}: a tap opens the stories of a state`);
      }
      await list.locator('a').first().click(); await ready(page, rows.at(-1).told[0]);
      await page.goBack(); await ready(page, 'states');
      check(await list.isVisible(), `${kind}: Back finds the list open`);
      const letter = page.locator('.az-jump button').last();
      await letter.click(); await settle(page);
      check(await page.locator('.state-head a[href="#state-west-bengal"]').isVisible(), `${kind}: a letter leads to its states`);
      await page.to('state-delhi');
      const long = page.locator('#fold-delhi-4 li');
      const seen = () => long.evaluateAll((all) => all.filter((li) => li.offsetParent).length);
      check(await seen() === 4, `${kind}: a long list on the page of a state is folded`);
      await page.locator('[data-fold="delhi-4"]').click();
      check(await seen() === await long.count(), `${kind}: its button shows the rest`);
      await page.to('states');
      await page.locator('.state-head a[href="#state-kerala"]').click(); await ready(page, 'state-kerala');
      const parts = await page.evaluate(() => [...document.querySelectorAll('[id^="years-"]')].map((e) => e.querySelectorAll('.steps li').length));
      check(parts.length === opened.length && parts.every((n) => n > 0), `${kind}: Kerala has facts for every chapter (${parts})`);
      const story = await page.locator('.state-story a[href^="#1-"]').first().getAttribute('href');
      await page.to(story.slice(1));
      check(await page.locator('a[href="#state-kerala"]').count() > 0, `${kind}: a state story leads back to its state`);
      await page.context().close();
    }));
  },

  // The whole life of a person: it stands before the two sides, every paragraph has a source, and it says where it comes from.
  async lives() {
    const whole = await names('content/lives');
    check(whole.length > 100, `there are whole lives (${whole.length})`);
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go('people');
      for (const id of whole) {
        const life = await read(`content/lives/${id}.json`);
        await page.to(`person-${id}`);
        const got = await page.evaluate(() => ({
          parts: document.querySelectorAll('#story .part').length, bare: [...document.querySelectorAll('#story .part p:not(.date)')].filter((p) => !p.querySelector('.cite')).length,
          know: document.querySelectorAll('#know .cards li').length, read: document.querySelectorAll('.to-read a').length, from: document.querySelector('#story .about-papers a')?.href,
        }));
        check(got.parts === life.story.length + 1 && !got.bare && got.know === life.know.length && got.read === life.read.length && (life.from ? /Indian_History$/.test(got.from) : !got.from), `${kind} ${id}: the whole life is shown (${JSON.stringify(got)})`);
      }
      const short = persons.find((name) => !whole.includes(name.slice(7)));
      await page.to(short);
      check(await page.locator('#story, #know').count() === 0, `${kind}: ${short} has only the short life`);
      await page.context().close();
    }));
  },

  // The page of a group: how it began, a part for every chapter told so far, what became of it, and the events that the story
  // leaves out. The tab Parties leads to it, and shows every party with its symbol.
  async groups() {
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go('parties');
      const { parties } = await read('content/parties.json');
      const { events } = await read('content/named.json');
      const cards = await page.evaluate(() => ({ all: document.querySelectorAll('.party').length, drawn: document.querySelectorAll('.party-mark .symbol').length, before: document.querySelectorAll('.party-before .symbol').length, led: new Set([...document.querySelectorAll('.party-story')].map((a) => a.hash)).size }));
      const list = Object.values(parties);
      check(cards.all === list.length && cards.drawn === list.filter((p) => p.symbols).length && cards.before === list.reduce((sum, p) => sum + Math.max(0, (p.symbols || []).length - 1), 0) && cards.led === groups.length, `${kind}: every party has its card and its symbol, and ${groups.length} of the groups their page (${JSON.stringify(cards)})`);
      const first = Object.keys(parties)[0];
      await page.locator(`[data-party="${first}"] summary`).click(); await page.waitForSelector(`[data-party="${first}"] li`);
      check(await page.locator(`[data-party="${first}"] li`).count() === events[first].length, `${kind}: the card of ${first} opens the list of its events`);
      for (const id of groups) {
        const group = await read(`content/groups/${id}.json`);
        await page.to(`group-${id}`);
        const got = await page.evaluate(() => ({
          begin: document.querySelectorAll('#story .part').length, end: document.querySelectorAll('#end .part').length,
          years: [...document.querySelectorAll('section[id^="years-"].band')].map((s) => [s.querySelectorAll('.part').length, s.querySelectorAll('.also li').length]),
          bare: [...document.querySelectorAll('.part p:not(.date), .also li')].filter((p) => !p.querySelector('.cite')).length, who: document.querySelectorAll('#people a').length,
        }));
        const want = Object.values(group.chapters).map((c) => [c.story.length, (c.events || []).length]);
        check(got.begin === group.begin.length && got.end === group.end.length && JSON.stringify(got.years) === JSON.stringify(want) && !got.bare && got.who > 0, `${kind} ${id}: the group is told whole (${JSON.stringify(got)})`);
      }
      await page.context().close();
    }));
  },

  // A story of more than six parts begins with a list of them, and the list leads to each.
  async long() {
    const full = [...every.map((name) => [name, `content/events/${name.replace('-', '/')}.json`]), ...(await names('content/lives')).map((id) => [`person-${id}`, `content/lives/${id}.json`]), ...opened.map((n) => [`chapter-${n}`, `content/chapters/${n}.json`])];
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go('home');
      for (const [name, path] of full) {
        const { story } = await read(path);
        if (story.length <= 6) continue;
        await page.to(name);
        const list = page.locator('.parts button');
        check(await list.count() === await page.locator('#story .part').count(), `${kind} ${name}: the list names every part`);
        await list.last().click(); await settle(page);
        const top = await page.locator('#story .part').last().evaluate((el) => el.getBoundingClientRect().top);
        check(top > -2 && top < 400, `${kind} ${name}: the list leads to the last part (${top})`);
      }
      await page.context().close();
    }));
  },

  // The search bar of every tab: it looks into the text, shows the place, and opens the page at that place. The index itself
  // is checked in tools/test_search.mjs.
  async search() {
    const TABS = { home: 'grocers', events: 'Vayalar', states: 'Diviseema', people: 'Aayirathil Oruvan', parties: 'Nainital', about: 'Wikipedia' };       // words that stand in no title
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind, { saved: { side: 'right' } });
      const ask = async (words) => { await page.locator('#find').fill(words); await page.waitForFunction((w) => [...document.querySelectorAll('.hit mark')].some((mark) => w.toLowerCase().startsWith(mark.textContent.toLowerCase().slice(0, 4))), words); };
      await page.go('home');
      for (const [tab, words] of Object.entries(TABS)) {
        await page.to(tab);
        check(await page.locator('#find').isVisible() && await page.evaluate(() => document.querySelector('#find').getBoundingClientRect().bottom < innerHeight / 2), `${kind} ${tab}: the search bar stands at the top`);
        await ask(words);
        check(await page.locator('#tab-page').isHidden() && await page.locator('.hit').first().isVisible(), `${kind} ${tab}: the results take the place of the page`);
        check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${kind} ${tab}: the results fit on the screen`);
        const place = page.locator('.spots a').first();
        const to = (await place.getAttribute('href')).slice(1);
        await place.click(); await ready(page, to); await page.waitForSelector('.spot mark');
        const at = await page.evaluate(() => { const b = document.querySelector('.spot mark').getBoundingClientRect(); return { top: b.top, room: innerHeight, focus: document.activeElement.className.includes('spot') }; });
        check(at.top > 0 && at.top < at.room && at.focus, `${kind} ${tab}: a result opens ${to} at the words (${JSON.stringify(at)})`);
        if (to === tab) continue;
        await page.goBack(); await ready(page, tab);
        check(await page.locator('#find').inputValue() === words && await page.locator('.hit').first().isVisible(), `${kind} ${tab}: Back finds the results again`);
      }
      await page.to('people'); await ask('Naxalbari');
      await page.locator('[data-ask="states"]').click(); await ready(page, 'states');
      check(await page.locator('#find').inputValue() === 'Naxalbari' && await page.locator('.hit').count() > 0, `${kind}: the words come along to another tab`);
      await page.keyboard.press('Escape');
      await page.locator('#find').focus(); await page.keyboard.press('Escape');
      check(await page.locator('#tab-page').isVisible(), `${kind}: Escape brings the page back`);
      await ask('Phailin'); await page.locator('[data-clear]').click();
      check(await page.locator('#tab-page').isVisible() && await page.locator('#find').inputValue() === '', `${kind}: the button clears the search`);
      // The words of the side that is hidden show it, and the choice of the reader stays.
      await page.to('home'); await ask('kilo salt rupees weight');
      await page.locator('.spots a[data-place$=".left"]').first().click(); await page.waitForSelector('.spot mark');
      check(await page.locator('.spot mark').first().isVisible() && await page.evaluate(() => localStorage.getItem('bd.side')) === 'right', `${kind}: a place on the hidden side opens`);
      await page.locator('#top [data-find]').click(); await ready(page, 'states').catch(() => null);
      check(await page.locator('#find').evaluate((e) => document.activeElement === e), `${kind}: the button in the header leads to the search bar`);
      await page.context().close();
    }));
  },

  // The Left / Both / Right switch.
  async switch() {
    const shows = (page) => page.evaluate(() => {
      const seen = (s) => [...document.querySelectorAll(`#main ${s}`)].map((e) => e.offsetParent !== null);
      return { left: seen('.side.L'), right: seen('.side.R'), facts: ['#story', '#numbers', '#days'].map((s) => document.querySelector(s)?.innerText).join('\n') };
    });
    await Promise.all(['laptop', 'phone', 'tablet'].map(async (kind) => {
      const page = await reader(kind);
      await page.go(events[1]);
      check(await html(page, 'side') === 'both', `${kind}: a first visit starts with both sides`);
      const both = await shows(page);
      check(both.left.every(Boolean) && both.right.every(Boolean), `${kind}: Both shows both tellings`);
      for (const side of ['left', 'right']) {
        const other = side === 'left' ? 'right' : 'left';
        await pick(page, 'side', side, '#sides');
        const now = await shows(page);
        check(now[side].every(Boolean) && !now[other].some(Boolean), `${kind}: ${side} shows only the ${side} telling`);
        check(now.facts.length > 1500 && now.facts === both.facts, `${kind}: the story and the facts are the same on ${side}`);
        check(page.url().endsWith(`--${side}`), `${kind}: the address carries ${side}`);
        await page.reload(); await ready(page);
        check(await html(page, 'side') === side, `${kind}: ${side} is kept after reload`);
        for (const name of ['chapter-1', persons[5], events[11]]) {
          await page.to(name);
          const here = await shows(page);
          check(here[side].length && here[side].every(Boolean) && !here[other].some(Boolean), `${kind} ${name}: ${side} shows only the ${side} telling`);
          const covered = await page.evaluate(() => {
            const boxes = (row) => [...row.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 5);
            const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
            return [...document.querySelectorAll('.duo')].some((row) => boxes(row).some((a, i, all) => all.slice(i + 1).some((b) => over(a, b))));
          });
          check(!covered, `${kind} ${name}: no column lies over another on ${side}`);
        }
        await page.to('people');
        check(page.url().endsWith('#people'), `${kind}: a page without sides has a plain address`);
        await page.to(events[1]);
        check(page.url().endsWith(`${events[1]}--${side}`) && await html(page, 'side') === side, `${kind}: ${side} is kept on the next page`);
      }
      await page.context().close();

      // A shared link opens on its side.
      const guest = await reader(kind);
      await guest.go(`${events[4]}--left`);
      check(await html(guest, 'side') === 'left', `${kind}: a shared link opens on its side`);
      await guest.to(`${events[5]}--right`);
      check(await html(guest, 'side') === 'right', `${kind}: a shared link opened in the same tab switches the side`);
      await guest.goBack(); await ready(guest, events[4]);
      check(await html(guest, 'side') === 'right' && guest.url().endsWith(`${events[4]}--right`), `${kind}: the back button keeps the chosen side`);
      await guest.context().close();

      // Flipping never loses the reader's place: every question, every change of side.
      const place = await reader(kind, { saved: { side: 'left' } });
      let worst = 0;
      for (const name of [events[2], events[8]]) {
        await place.go(name);
        const rows = await place.locator('.duo.ask .mid h3').count();
        for (let i = 0; i < rows; i++) {
          for (const next of ['right', 'both', 'left']) {
            const moved = await place.evaluate(async ([n, to]) => {
              const h = document.querySelectorAll('.duo.ask .mid h3')[n];
              for (let i = 0; i < 2; i++) {               // twice, because the switch only sticks once it is reached
                const under = document.querySelector('.choose').getBoundingClientRect().bottom + 40;
                window.scrollBy({ top: h.getBoundingClientRect().top - Math.min(under, 260), behavior: 'instant' });
                await new Promise((r) => requestAnimationFrame(r));
              }
              const before = h.getBoundingClientRect().top;
              document.querySelector(`#sides input[data-pref="side"][value="${to}"]`).click();
              await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
              return Math.abs(h.getBoundingClientRect().top - before);
            }, [i, next]);
            worst = Math.max(worst, moved);
          }
        }
      }
      check(worst < 24, `${kind}: flipping keeps the reader's place (moved ${worst.toFixed(0)}px at worst)`);

      // Reached for the first time, the switch stays under the finger and the telling changes below it.
      const slip = await place.evaluate(async () => {
        const bar = document.querySelector('.choose');
        window.scrollBy({ top: bar.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' });
        const tap = async (to) => {
          const before = bar.getBoundingClientRect().top;
          document.querySelector(`#sides input[data-pref="side"][value="${to}"]`).click();
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          return Math.abs(bar.getBoundingClientRect().top - before);
        };
        return Math.max(await tap('right'), await tap('both'), await tap('left'));
      });
      check(slip < 4, `${kind}: the switch stays where it was tapped (moved ${slip.toFixed(0)}px)`);

      // The button inside a telling flips it too.
      await place.locator('.duo.ask .side.L button.flip').nth(1).click();
      check(await html(place, 'side') === 'right', `${kind}: "See the Right's side" flips the page`);
      const inView = await place.evaluate(() => { const b = document.querySelectorAll('.duo.ask .side.R')[1].getBoundingClientRect(); return b.top < innerHeight && b.bottom > 60; });
      check(inView, `${kind}: the flipped answer is on the screen`);
      await place.context().close();
    }));
    // The arrow keys move the switch.
    const keys = await reader('laptop');
    await keys.go(events[0]);
    await keys.locator('#sides input[data-pref="side"][value="both"]').focus();
    await keys.keyboard.press('ArrowRight');
    check(await html(keys, 'side') === 'right', 'the arrow keys move the switch');
    // A choice in one tab shows in the other.
    const twin = await keys.context().newPage();
    await twin.goto(`${SITE}#${events[1]}`); await ready(twin);
    await pick(twin, 'side', 'left', '#sides');
    await keys.waitForFunction(() => document.documentElement.dataset.side === 'left', null, { timeout: 3000 }).then(() => check(true), () => check(false, 'another tab follows the choice'));
  },

  // Colours, layout, text size.
  async layout() {
    const start = async (kind, options) => { const page = await reader(kind, options); await page.go(events[1]); return page; };
    const jobs = [
      async () => {
        for (const [kind, want] of [['laptop', 'laptop'], ['phone', 'phone'], ['sideways', 'phone'], ['tablet', 'phone']]) {
          const page = await start(kind);
          check(await html(page, 'layout') === want, `Automatic gives the ${want} layout on a ${kind} screen`);
          await page.context().close();
        }
      },
      async () => {
        const page = await start('laptop');
        await page.setViewportSize({ width: 700, height: 900 });
        await page.waitForFunction(() => document.documentElement.dataset.layout === 'phone', null, { timeout: 3000 }).then(() => check(true), () => check(false, 'Automatic follows a window that gets narrow'));
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.waitForFunction(() => document.documentElement.dataset.layout === 'laptop', null, { timeout: 3000 }).then(() => check(true), () => check(false, 'Automatic follows a window that gets wide'));
        await page.locator('#top .gear').click();
        await pick(page, 'view', 'phone', '#settings');
        const narrow = await page.evaluate(() => [document.documentElement.dataset.layout, document.body.getBoundingClientRect().width]);
        check(narrow[0] === 'phone' && narrow[1] < 430, `Phone on a laptop shows a phone-sized page (${narrow})`);
        await page.reload(); await ready(page);
        check(await html(page, 'layout') === 'phone', 'the chosen layout is kept after reload');
        await page.locator('#top .gear').click();
        await pick(page, 'view', 'auto', '#settings');
        check(await html(page, 'layout') === 'laptop', 'Automatic brings the laptop layout back');
      },
      async () => {
        // The way to the election results: beside the colours on a laptop, in the settings on a phone, always in a new tab.
        const page = await start('laptop');
        const link = page.locator('#top .seg-theme + a[href="https://shyamun.github.io/india-election-results/"][target="_blank"]');
        check(await link.isVisible() && /new tab/.test(await link.getAttribute('aria-label')) && /new tab/.test(await link.getAttribute('title')), 'the election results stand beside the colours, with their name');
        for (const width of [900, 939, 940, 1020, 1280]) {
          await page.setViewportSize({ width, height: 900 }); await settle(page);
          const right = await page.evaluate(() => { const top = document.querySelector('#top'); return [top.scrollWidth - top.clientWidth, document.querySelector('#top .menu').getBoundingClientRect().right - document.querySelector('#top .tools').getBoundingClientRect().left]; });
          check(right[0] <= 0 && right[1] <= 0, `the top bar fits at ${width} pixels (${right})`);
        }
        // The bar has only Light and Dark and marks the one on the screen. Device and the layouts are in the settings.
        for (const colorScheme of ['light', 'dark']) {
          const other = await start('laptop', { colorScheme });
          const bar = await other.evaluate(() => [...document.querySelectorAll('#top input')].map((i) => `${i.dataset.pref}-${i.value}${i.checked ? '*' : ''}`).join(' '));
          check(bar === (colorScheme === 'dark' ? 'theme-light theme-dark*' : 'theme-light* theme-dark'), `the bar on a ${colorScheme} device: ${bar}`);
          check(await other.locator('#settings input[value="device"]:checked').count() === 1 && await other.locator('#settings input[data-pref="view"]').count() === 3, 'the settings hold Device and the layouts');
          await other.context().close();
        }
        const phone = await start('phone');
        await phone.locator('#top .gear').click();
        check(await phone.locator('#settings a[href="https://shyamun.github.io/india-election-results/"][target="_blank"]').isVisible(), 'on a phone the election results stand in the settings');
      },
      async () => {
        const page = await start('phone');
        await page.locator('#top .gear').click();
        await pick(page, 'view', 'laptop', '#settings');
        await settle(page);
        const wide = await page.evaluate(() => [document.documentElement.dataset.layout, document.querySelector('#viewport-meta').content, document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1]);
        check(wide[0] === 'laptop' && wide[1] === 'width=1280' && wide[2], `Laptop on a phone shows the laptop page (${wide})`);
        for (const name of MAIN) { await page.to(name); const f = await page.evaluate(lookOver, [ALL, name]); check(!f.length, `laptop layout on a phone, ${name}: ${f.join('; ')}`); }
      },
      async () => {
        for (const colorScheme of ['light', 'dark']) {
          const page = await start('phone', { colorScheme });
          check(await html(page, 'mode') === colorScheme, `Device colours follow a ${colorScheme} phone`);
          await page.emulateMedia({ colorScheme: colorScheme === 'dark' ? 'light' : 'dark' });
          await page.waitForFunction((was) => document.documentElement.dataset.mode !== was, colorScheme, { timeout: 3000 }).then(() => check(true), () => check(false, 'Device colours change with the phone'));
          await page.locator('#top .gear').click();
          await pick(page, 'theme', colorScheme, '#settings');
          check(await html(page, 'mode') === colorScheme, `${colorScheme} can be chosen by hand`);
          await page.reload(); await ready(page);
          check(await html(page, 'mode') === colorScheme, `${colorScheme} is kept after reload`);
          await page.context().close();
        }
      },
      async () => {
        const page = await start('laptop');
        await page.locator('#top .gear').click();
        const sizes = [];
        for (const size of ['0.9', '1', '1.12', '1.25', '1.4']) { await pick(page, 'size', size, '#settings'); sizes.push(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#story p')).fontSize))); }
        check(sizes.every((s, i) => !i || s > sizes[i - 1]), `text grows with each size (${sizes})`);
      },
      async () => {
        // Text and its ground must differ enough to read (WCAG AA, 4.5 to 1), in both colour themes.
        const page = await start('laptop');
        for (const mode of ['light', 'dark']) {
          await pick(page, 'theme', mode, '#top');
          const low = await page.evaluate(() => {
            const [root, head] = [document.documentElement, document.querySelector('.head')].map((e) => getComputedStyle(e));
            const light = (css, name) => {
              const hex = css.getPropertyValue(name).trim().slice(1);
              const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const pairs = [['--ink', '--bg'], ['--ink2', '--bg'], ['--ink2', '--wash'], ['--ink', '--wash'], ['--fact', '--bg'], ['--fact', '--wash'], ['--L-on', '--L'], ['--R-on', '--R'], ['--L-text', '--L-wash'], ['--R-text', '--R-wash'], ['--L-text', '--bg'], ['--R-text', '--bg'], ['--ink', '--L-wash'], ['--ink', '--R-wash'], ['--L-text', '--L-line'], ['--R-text', '--R-line'], ['--ink', '--land'], ['--ink', '--found']];
            const band = [['--ink', '--found'], ['--ink', '--bg'], ['--ink2', '--bg'], ['--fact', '--bg'], ['--ink', '--land'], ['--ink', '--wash']];
            const ratio = (css, a, b, where) => { const [x, y] = [light(css, a), light(css, b)].sort((p, q) => q - p); return [`${a} on ${b}${where}`, (x + 0.05) / (y + 0.05)]; };
            return [...pairs.map(([a, b]) => ratio(root, a, b, '')), ...band.map(([a, b]) => ratio(head, a, b, ' in the dark band'))].filter(([, r]) => !(r >= 4.5)).map(([n, r]) => `${n} ${r.toFixed(2)}`);
          });
          check(!low.length, `${mode}: hard to read: ${low.join(', ')}`);
        }
      },
    ];
    await Promise.all(jobs.map((job) => job()));
  },

  // Sources, settings, people filter, page links, back button.
  async panels() {
    await Promise.all(['laptop', 'phone'].map(async (kind) => {
      const page = await reader(kind);
      await page.go(events[2]);
      const marker = page.locator('#story .cite').first();
      const count = (await marker.textContent()).split(', ').length;
      await marker.click();
      check(await page.locator('#drawer .src').count() === count, `${kind}: a source number opens its sources`);
      check(await page.locator('#drawer').isVisible(), `${kind}: the drawer is on the screen`);
      await page.keyboard.press('Escape');
      check(!(await page.locator('#drawer').isVisible()), `${kind}: Escape closes the drawer`);
      check(await marker.evaluate((m) => document.activeElement === m), `${kind}: focus goes back to the number`);
      await page.locator('#top .gear').click();
      check(await page.locator('#settings').isVisible(), `${kind}: the settings open`);
      await page.keyboard.press('Shift+Tab');
      check(await page.evaluate(() => document.querySelector('#settings').contains(document.activeElement)), `${kind}: the Tab key stays inside the settings`);
      await page.mouse.click(kind === 'phone' ? 180 : 300, kind === 'phone' ? 120 : 600);
      check(!(await page.locator('#settings').isVisible()), `${kind}: a tap outside closes the settings`);

      // The links under the title go to their part of the page.
      await page.locator('.jump button[data-goto="open"]').click();
      await page.waitForTimeout(150);
      const top = await page.evaluate(() => document.querySelector('#open').getBoundingClientRect().top);
      check(top > 0 && top < 220, `${kind}: "Still disputed" scrolls to that part (${top.toFixed(0)}px)`);

      // The full list of sources is folded on a phone and open on a laptop. A link to it unfolds it.
      const folded = () => page.evaluate(() => !document.querySelector('.src-all').open);
      check(await folded() === (kind === 'phone'), `${kind}: the list of sources starts ${kind === 'phone' ? 'folded' : 'open'}`);
      if (kind === 'phone') {
        await page.locator('.src-all summary').click();
        check(!(await folded()) && await page.locator('#sources .src').first().isVisible(), `${kind}: a tap shows all sources`);
        await page.locator('.src-all summary').click();
        await page.locator('.jump button[data-goto="sources"]').click();
        check(!(await folded()), `${kind}: the link "Sources" unfolds the list`);
      }

      // The back button returns to the same place.
      await page.locator('.pager a.next').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      const from = await page.evaluate(() => scrollY);
      await page.locator('.pager a.next').click();
      await ready(page, events[3]);
      check(await page.evaluate(() => scrollY) === 0, `${kind}: the next page starts at the top`);
      await page.goBack();
      await ready(page, events[2]);
      const back = await page.evaluate(() => scrollY);
      check(from > 500 && Math.abs(back - from) < 60, `${kind}: Back returns to the place on the page (${from.toFixed(0)}, then ${back.toFixed(0)})`);

      await page.to('people');
      await page.locator('[data-filter="right"]').click();
      const shown = await page.evaluate(() => [...document.querySelectorAll('[data-camp]')].filter((g) => g.offsetParent).map((g) => g.dataset.camp));
      check(shown.length > 5 && shown.every((c) => c === 'right'), `${kind}: the people filter shows one group (${shown.length} people)`);
      check(await page.evaluate(() => ![...document.querySelectorAll('.people-group')].some((g) => g.offsetParent && ![...g.querySelectorAll('[data-camp]')].some((c) => c.offsetParent))), `${kind}: the filter leaves no empty group`);
      const report = await page.evaluate(async () => { location.hash = '1-quit-india'; await new Promise((r) => setTimeout(r, 400)); return document.querySelector('.page-tools a').href; });
      check(/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/new\?title=.*Quit/.test(report), `${kind}: "Report a problem" names the page`);
      await page.context().close();
    }));
    // Listen, with a stand-in voice: reads only what is showing, sentence by sentence, and stops.
    const ear = await reader('phone', { saved: { side: 'left' } });
    await ear.context().addInitScript(() => {
      window.heard = [];
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      const voice = { addEventListener() {}, getVoices: () => [{ lang: 'en_IN', name: 'Stand-in' }], cancel() { this.off = true; },
        speak(u) { this.off = false; window.heard.push(u.text); setTimeout(() => { if (!this.off) u.onend(); }, window.pace || 1); } };
      Object.defineProperty(window, 'speechSynthesis', { get: () => voice });
    });
    await ear.go(events[4]);
    const button = ear.locator('[data-listen]').first();
    check(await button.isVisible(), 'Listen shows when the device has a voice');
    await button.click();
    await ear.waitForFunction(() => document.querySelector('[data-listen]').getAttribute('aria-pressed') === 'false', null, { timeout: 20000 });
    const spoken = await ear.evaluate(() => ({ heard: window.heard, right: [...document.querySelectorAll('.side.R [data-say]')].map((e) => e.firstChild.textContent.trim().slice(0, 60)), marks: document.querySelectorAll('.reading').length }));
    const told = spoken.heard.join(' ');
    const report = (await read(`content/events/1/${events[4].slice(2)}.json`)).news[0];
    check(told.includes(report.h) && told.includes(report.t[0].slice(0, 40)), 'Listen reads the report of the paper too');
    check(spoken.heard.length > 60 && spoken.heard.every((x) => x.length > 1 && x.length < 420), `Listen reads short pieces (${spoken.heard.length}, longest ${Math.max(...spoken.heard.map((x) => x.length))})`);
    check(!spoken.right.some((x) => told.includes(x)), 'Listen never reads the side that is hidden');
    check(spoken.marks === 0, 'Listen leaves no mark on the page when it ends');
    await ear.evaluate(() => { window.pace = 90; });          // now a voice slow enough to be stopped
    await button.click(); await ear.waitForTimeout(200);
    check(await button.getAttribute('aria-pressed') === 'true', 'Listen starts again');
    await button.click();
    const count = await ear.evaluate(() => window.heard.length);
    await ear.waitForTimeout(400);
    check(await ear.evaluate(() => window.heard.length) === count, 'Stop really stops');

    // Without a saved copy of the reader's choices (private window) the site still works.
    const shy = await reader('phone');
    await shy.context().addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
    await shy.go(events[0]);
    await pick(shy, 'side', 'right', '#sides');
    check(await html(shy, 'side') === 'right', 'works when the browser blocks saving');
  },

  // After one visit the whole site opens without internet.
  async offline() {
    const page = await reader('phone', { serviceWorkers: 'allow', expect: ['ERR_INTERNET_DISCONNECTED', 'Failed to fetch'] });
    await page.go('home');
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    const missing = await page.evaluate(async () => {
      const code = await (await fetch('offline-files.js')).text();
      const files = JSON.parse(code.slice(code.indexOf('['), code.indexOf(']') + 1));       // the list for everybody. The other languages have their own below it
      const gone = [];
      for (const f of files) if (!(await caches.match(new URL(f, location.href)))) gone.push(f);
      return gone;
    });
    check(!missing.length, `files not saved for offline: ${missing}`);
    await page.context().setOffline(true);
    await page.goto(`${SITE}#people`); await page.reload(); await ready(page, 'people');
    await page.locator('#find').fill('Naxalbari');
    check(await page.waitForSelector('.hit mark', { timeout: 8000 }).then(() => true, () => false), 'the search works without internet');
    for (const name of ['home', 'chapter-1', events[11], stories.at(-1), 'state-kerala', persons[0], 'about']) {
      await page.goto(`${SITE}#${name}`); await page.reload();
      const ok = await page.waitForFunction((n) => document.documentElement.dataset.shown === n && document.querySelector('#main h1') && !document.querySelector('#main a.button[href="#home"]'), name, { timeout: 8000 }).then(() => true, () => false);
      check(ok, `${name} opens without internet`);
    }
    const old = await page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('bharatha-')).length);
    check(old === 1, `only one saved copy is kept (${old})`);
  },
};

const wanted = process.argv.slice(2).filter((a) => PARTS[a]);
const began = Date.now();
for (const name of wanted.length ? wanted : Object.keys(PARTS)) {
  const before = failed.length;
  try { await PARTS[name](); } catch (error) { check(false, `${name} stopped: ${error.message.split('\n')[0]}`); }
  console.log(`${failed.length === before ? 'ok    ' : 'FAILED'} ${name}`);
}
await browser.close();
server.close();
console.log(`\n${passed} passed, ${failed.length} failed, ${((Date.now() - began) / 1000).toFixed(0)} s`);
process.exit(failed.length ? 1 : 0);
