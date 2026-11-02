import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { JSDOM, VirtualConsole } from 'jsdom';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { categories, filterGuides, guideIds, guides, isGuideId } from '../frontend/guide/content';
import { guideCopy } from '../frontend/guide/copy';
import { saveGuide } from '../frontend/guide/save';
import { GuideLinks } from '../frontend/guide/GuideLinks';
import { feedbackCopy, feedbackEmail, feedbackLimit, prepareFeedback } from '../frontend/guide/feedback';
import { guideReading, readingCopy, readingFields } from '../frontend/guide/expanded-content';
import { referenceChecked, sources } from '../frontend/guide/reference-model';
import { moneyChecked, moneyGuide, moneyReading, moneySources } from '../frontend/guide/money-guide';
import { resumeFiles, resumeDownloadCopy } from '../frontend/guide/ResumeDownloads';
import { visaGuideIds, visaTopics, visaHubCopy, isVisaTopic, type VisaTopic } from '../frontend/guide/visa-taxonomy';
import { visaEntries } from '../frontend/guide/visa-content';
import { visaChecked, visaSources } from '../frontend/guide/visa-model';
import { everydayGuides, everydayReading } from '../frontend/guide/everyday-content';
import { everydayChecked, type EverydayId } from '../frontend/guide/everyday-model';

const dom = new JSDOM('<!doctype html><html><head><title></title></head><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act } = await import('@testing-library/react');
const { hydrateRoot } = await import('react-dom/client');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });
const go = async (hash: string) => act(async () => { w.history.pushState(null, '', `/guide.html#${hash}`); w.dispatchEvent(new w.HashChangeEvent('hashchange')); });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('all guides have distinct IDs, complete localized copy, assets, dates and official sources', async () => {
  assert.deepEqual(guides.map(g => g.id), [...guideIds]);
  for (const guide of guides) {
    assert.match(guide.checked, /^\d{4}-\d{2}-\d{2}$/);
    await readFile(guide.image);
    assert.ok(categories[guide.category]);
    assert.equal(guide.steps.length, 3);
    for (const language of ['ru', 'en', 'jp'] as const) {
      for (const field of [guide.title, guide.summary, guide.audience, guide.caution, guide.detail.title, guide.detail.text, ...guide.steps.flatMap(step => [step.title, step.text])]) assert.ok(field[language].trim().length > 0);
    }
    for (const id of guide.related) { assert.ok(isGuideId(id)); assert.notEqual(id, guide.id); }
    for (const source of guide.sources) {
      const url = new URL(source.url);
      assert.equal(url.protocol, 'https:');
      assert.ok(['www.studyinjapan.go.jp', 'www.jlpt.jp', 'www.jasso.go.jp', 'www.mofa.go.jp', 'www.moj.go.jp', 'www.fsa.go.jp', 'www.mhlw.go.jp', 'www.hellowork.mhlw.go.jp', 'www.check-roudou.mhlw.go.jp', 'sbibankllc.ru', 'www.jp-bank.japanpost.jp', 'www.nta.go.jp', 'www.ru.emb-japan.go.jp', 'www.ssw.go.jp', 'www.nenkin.go.jp', 'www.foreign.city.shinjuku.lg.jp', 'www.city.shinjuku.lg.jp', 'www.kyoukaikenpo.or.jp', 'studyinjapan.go.jp', 'www.iryou.teikyouseido.mhlw.go.jp', 'kakarikata.mhlw.go.jp', 'www.gov-online.go.jp', 'www.jda.or.jp', 'www.city.shibuya.tokyo.jp', 'www.jreast.co.jp', 'www.jr-odekake.net', 'www.tokyometro.jp', 'media.jreast.co.jp', 'www.spotify.com', 'support.spotify.com', 'www.uber.com', 'www.aboutamazon.jp', 'support.apple.com', 'www.apple.com', 'pointcard.rakuten.co.jp', 'ichiba.faq.rakuten.net', 'dpoint.docomo.ne.jp', 't-point.tsite.jp', 'www.ponta.jp', 'faq.ponta.jp', 'paypay.ne.jp', 'qa.smbc.co.jp', 'www.sbishinseibank.co.jp', 'www.jcb.co.jp', 'www.smbc.co.jp', 'faq.jp-bank.japanpost.jp', 'www.j-credit.or.jp'].includes(url.hostname));
    }
  }
});

test('guide artwork is unique, lightweight and covers its frame without letterboxing', async () => {
  const manifest = JSON.parse(await readFile('assets/images/guide/manifest.json', 'utf8'));
  assert.equal(manifest.version, 3);
  assert.equal(manifest.assets.length, guides.length);
  assert.deepEqual(new Set(manifest.assets.map((entry: { id: string }) => entry.id)), new Set(guideIds));
  assert.equal(new Set(guides.map(guide => guide.image)).size, guides.length);
  const hashes = new Set<string>();
  let total = 0;
  for (const guide of guides) {
    assert.equal(guide.image, `assets/images/guide/${guide.id}-v3.webp`);
    const asset = await readFile(guide.image);
    assert.equal(asset.toString('ascii', 0, 4), 'RIFF');
    assert.equal(asset.toString('ascii', 8, 12), 'WEBP');
    assert.ok(asset.length < 100_000);
    total += asset.length;
    hashes.add(createHash('sha256').update(asset).digest('hex'));
    assert.equal(manifest.assets.find((entry: { id: string }) => entry.id === guide.id)?.file, `${guide.id}-v3.webp`);
  }
  assert.equal(hashes.size, guides.length, 'No duplicate image data under different filenames');
  assert.ok(total < guides.length * 65_000, 'Keep the mean artwork payload below 65 KB per article');
  const view = render(<App page="guide" />);
  const images = view.container.querySelectorAll('.guide-card-media > img');
  assert.equal(images.length, guides.length);
  for (const image of images) {
    assert.equal(image.getAttribute('width'), '1200');
    assert.equal(image.getAttribute('height'), '400');
    assert.equal(image.getAttribute('alt'), '');
  }
  const css = await readFile('frontend/guide/guide.css', 'utf8');
  for (const selector of ['.guide-hub-view .guide-card-media img', '.guide-article-head img', '.guide-related img']) {
    const rule = css.slice(css.indexOf(selector)).split('}')[0]!;
    assert.match(rule, /object-fit: cover/);
  }
  // Fixed equal-width columns overlapped EJU's long subject name at 320px.
  assert.match(css, /\.guide-table \{[^}]*table-layout: auto/);
});

test('search ANDs words, combines categories, accepts ё/е and never interprets markup', () => {
  assert.equal(filterGuides('', 'all', 'ru').length, guideIds.length);
  assert.equal(filterGuides('', 'language', 'ru').length, 2);
  assert.deepEqual(filterGuides('банк SIM', 'arrival', 'ru').map(g => g.id), ['daily-life']);
  assert.equal(filterGuides('банк SIM', 'language', 'ru').length, 0);
  assert.deepEqual(filterGuides('жильё', 'all', 'ru'), filterGuides('жилье', 'all', 'ru'));
  assert.equal(filterGuides('<img src=x>', 'all', 'ru').length, 0);
  assert.equal(isGuideId('../account.html'), false);
});

test('visa collection covers six topics, 29 statuses and independently sourced localized articles', () => {
  assert.equal(visaChecked, '2026-10-14');
  assert.equal(visaEntries.length, 9);
  assert.deepEqual(visaEntries.map(entry => entry.id), [...visaGuideIds]);
  assert.equal(Object.keys(visaTopics).length, 6);
  assert.equal(isVisaTopic('__proto__'), false);
  assert.equal(isVisaTopic('constructor'), false);
  const directory = guideReading['visa-basics'].sections.find(section => section.id === 'status-directory')!.table!;
  assert.equal(directory.rows.length, 29);
  assert.equal(new Set(directory.rows.map(row => row[0]!.jp)).size, 29);
  for (const language of ['ru', 'en', 'jp'] as const) {
    assert.equal(filterGuides('', 'visa', language).length, 9);
    for (const topic of Object.keys(visaTopics) as VisaTopic[]) {
      const matching = filterGuides('', 'visa', language, topic);
      assert.ok(matching.length > 0);
      assert.ok(matching.every(guide => guide.visaTopic === topic));
      const first = matching[0]!;
      assert.ok(filterGuides(first.title[language], 'visa', language, topic).some(guide => guide.id === first.id));
      assert.equal(filterGuides('never-a-real-visa-topic-xyz', 'visa', language, topic).length, 0);
    }
  }
  const hosts = ['www.moj.go.jp', 'www.mofa.go.jp', 'www.ru.emb-japan.go.jp', 'www.ssw.go.jp', 'www.studyinjapan.go.jp'];
  for (const source of Object.values(visaSources)) {
    const url = new URL(source.url);
    assert.equal(url.protocol, 'https:');
    assert.ok(hosts.includes(url.hostname));
  }
  for (const id of visaGuideIds) {
    assert.equal(guideReading[id].checked, visaChecked);
    assert.equal(guides.find(guide => guide.id === id)!.checked, visaChecked);
  }
});

test('visa hub supports deep links, topic filters, search, translation and safe reset without browsing-time requests', async () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic requests'); };
  w.history.replaceState(null, '', '/guide.html#visas/work');
  const view = render(<App page="guide" />);
  assert.equal(view.container.querySelectorAll('.guide-card').length, 2);
  assert.equal(view.container.querySelectorAll('.guide-visa-topics button').length, 7);
  assert.equal(view.getByRole('button', { name: visaTopics.work.ru }).getAttribute('aria-pressed'), 'true');
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'HSP' } });
  assert.ok(view.container.querySelector('[data-guide-card="visa-talent-business"]'));
  fireEvent.click(view.getByRole('button', { name: 'English' }));
  assert.equal(view.getByRole('button', { name: visaTopics.work.en }).getAttribute('aria-pressed'), 'true');
  assert.equal(w.location.hash, '#visas/work');
  fireEvent.change(view.getByRole('searchbox'), { target: { value: '' } });
  fireEvent.click(view.getByRole('button', { name: visaTopics.family.en }));
  assert.equal(w.location.hash, '#visas/family');
  assert.equal(view.container.querySelectorAll('.guide-card').length, 1);
  assert.ok(view.container.querySelector('[data-guide-card="visa-family"]'));
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'no-such-topic-xyz' } });
  assert.equal(view.container.querySelectorAll('.guide-card').length, 0);
  fireEvent.click(view.getAllByRole('button', { name: guideCopy.en.reset })[0]!);
  assert.equal(view.container.querySelectorAll('.guide-card').length, guideIds.length);
  assert.equal(w.location.hash, '#guides');
  await go('visas');
  assert.equal(view.container.querySelectorAll('.guide-card').length, 9);
  assert.ok(view.getByRole('heading', { name: visaHubCopy.title.en }));
  await go('visas/unknown');
  assert.ok(view.getByText(guideCopy.en.missing));
  await go('guides');
  assert.equal(view.container.querySelectorAll('.guide-card').length, guideIds.length);
  assert.equal(requests, 0);
});

test('visa articles retain sources, contents navigation and a direct return to their topic', async () => {
  w.history.replaceState(null, '', '/guide.html#visa-documents');
  const view = render(<App page="guide" />);
  for (const id of visaGuideIds) {
    await go(id);
    const entry = visaEntries.find(item => item.id === id)!;
    assert.equal(view.getByRole('heading', { level: 1 }).textContent, entry.title.ru);
    assert.equal(view.container.querySelector('time')!.dateTime, visaChecked);
    assert.equal(view.container.querySelector('.guide-article > .guide-back')!.getAttribute('href'), `guide.html#visas/${entry.topic}`);
    for (const section of entry.sections) {
      fireEvent.click(view.getByRole('button', { name: section.title.ru }));
      assert.equal(w.document.activeElement?.id, `guide-section-${section.id}`);
      assert.equal(w.location.hash, '#' + id);
    }
    assert.equal(view.container.querySelectorAll('.guide-reference-section').length, 4);
    await go(`visas/${entry.topic}`);
    assert.ok(view.container.querySelector(`[data-guide-card="${id}"]`));
  }
});

test('visa copy preserves legal caveats and separates announced and effective PR dates', () => {
  const all = (id: typeof visaGuideIds[number]) => readingFields(guideReading[id]).map(field => field.ru).join(' ');
  assert.match(all('visa-basics'), /не разрешает въезд и не заменяет визу/);
  assert.match(all('visa-study-travel'), /не равны разрешению работать/);
  assert.match(all('visa-permanent'), /не продлевает текущий срок/);
  assert.match(all('visa-permanent'), /01\.10\.2026.*01\.04\.2027/);
  assert.match(all('visa-resident-rules'), /28/);
  assert.match(all('visa-resident-rules'), /сумм|общий|совокуп/i);
  assert.match(all('visa-documents'), /01\.10\.2026/);
  assert.match(all('visa-talent-business'), /гражданств/);
});

test('every guide has substantive sections, three key facts and complete searchable translations', async () => {
  assert.deepEqual(Object.keys(guideReading), [...guideIds]);
  for (const id of guideIds) {
    const reading = guideReading[id];
    assert.equal(reading.sections.length, id === 'insurance-pension' ? 12 : id === 'money-from-russia' ? 7 : 4);
    assert.equal(reading.facts.length, 3);
    assert.equal(new Set(reading.sections.map(section => section.id)).size, reading.sections.length);
    assert.equal(reading.checklist.length, 3);
    for (const section of reading.sections) {
      assert.match(section.id, /^[a-z][a-z-]+$/);
      assert.ok(section.sources.length > 0);
      if (section.table) for (const row of section.table.rows) assert.equal(row.length, section.table.headers.length);
    }
    for (const language of ['ru', 'en', 'jp'] as const) {
      const fields = readingFields(reading);
      fields.forEach(field => assert.ok(field[language].trim().length > 0));
      assert.ok(fields.map(field => field[language]).join(' ').length > (language === 'jp' ? 600 : 1500), `${id}/${language} needs substantive answers`);
      assert.ok(filterGuides(reading.sections[0]!.title[language], 'all', language).some(guide => guide.id === id));
    }
  }
  w.history.replaceState(null, '', '/guide.html#admission');
  const view = render(<App page="guide" />);
  assert.equal(view.container.querySelectorAll('.guide-reference-section').length, 4);
  assert.equal(view.container.querySelectorAll('.guide-facts dd').length, 3);
  assert.equal(view.container.querySelectorAll('.guide-review li').length, 3);
  assert.ok(view.getByRole('heading', { name: readingCopy.ru.overview }));
  fireEvent.click(view.getByRole('button', { name: 'English' }));
  assert.ok(view.getByText(guideReading.admission.intro.en));
  fireEvent.click(view.getByRole('button', { name: '日本語' }));
  assert.ok(view.getByText(guideReading.admission.intro.jp));
  await go('resume');
  assert.ok(view.getByText(guideReading.resume.intro.jp));
});

test('reference sources are primary HTTPS links and review dates are editorial', () => {
  assert.equal(referenceChecked, '2026-10-05');
  const hosts = ['www.studyinjapan.go.jp', 'www.jlpt.jp', 'info.jees-jlpt.jp', 'www.jasso.go.jp', 'www.mofa.go.jp', 'www.moj.go.jp', 'www.nenkin.go.jp', 'www.fsa.go.jp', 'www.mhlw.go.jp', 'www.hellowork.mhlw.go.jp', 'www.check-roudou.mhlw.go.jp'];
  for (const source of Object.values(sources)) {
    const url = new URL(source.url);
    assert.equal(url.protocol, 'https:');
    assert.ok(hosts.includes(url.hostname));
  }
});

test('money guide separates verified rules from uncertain routes and cites primary sources', () => {
  assert.equal(moneyChecked, '2026-10-14');
  assert.equal(moneyReading.checked, moneyGuide.checked);
  const byId = (id: string) => moneyReading.sections.find(section => section.id === id)!;
  const channels = byId('transfer-channels');
  assert.match(channels.table!.rows[1]![1]!.ru, /USD или EUR.*JPY не принимаются/);
  assert.match(channels.table!.rows[2]![1]!.ru, /исходящие.*входящих.*риск незачисления/);
  assert.match(channels.example!.ru, /АТБ.*подтвердить не удалось/);
  assert.match(byId('bank-account').rows![0]!.text.ru, /меньше шести месяцев и не работают/);
  assert.match(byId('cash-borders').table!.rows[0]![1]!.ru, /US\$10 000.*на человека/);
  assert.match(byId('cash-borders').table!.rows[1]![1]!.ru, /превышает ¥1 000 000.*не разрешённый максимум/);
  assert.match(byId('family-support').rows![1]!.text.ru, /налога на дарение.*по мере необходимости/);
  assert.match(byId('family-support').rows![2]!.text.ru, /не становятся необлагаемыми/);
  assert.match(byId('safe-plan').example!.ru, /не оценка цен.*¥240 000/);
  const hosts = ['sbibankllc.ru', 'www.jp-bank.japanpost.jp', 'www.resonabank.co.jp', 'www.kdmid.ru', 'www.customs.go.jp', 'www.sevenbank.co.jp', 'wise.com', 'www.nta.go.jp'];
  for (const source of Object.values(moneySources)) {
    assert.equal(new URL(source.url).protocol, 'https:');
    assert.ok(hosts.includes(new URL(source.url).hostname));
    assert.ok(moneyReading.sections.some(section => section.sources.includes(source)));
  }
  for (const language of ['ru', 'en', 'jp'] as const) {
    const text = readingFields(moneyReading).map(field => field[language]).join(' ');
    assert.doesNotMatch(text, /Kuroi|Kurlyk|woddy|Naida|jpstonks|t\.me/i);
    assert.ok(filterGuides('SWIFT', 'arrival', language).some(guide => guide.id === moneyGuide.id));
  }
});

test('money article deep link, review date, translations and contents work without changing older review dates', async () => {
  w.history.replaceState(null, '', '/guide.html#money-from-russia');
  const view = render(<App page="guide" />);
  for (const language of ['ru', 'en', 'jp'] as const) {
    fireEvent.click(view.getByRole('button', { name: {ru:'Русский',en:'English',jp:'日本語'}[language] }));
    assert.equal(view.getByRole('heading', { level: 1 }).textContent, moneyGuide.title[language]);
    assert.equal(view.container.querySelector('time')?.dateTime, moneyChecked);
    assert.equal(view.container.querySelectorAll('.guide-reference-section').length, 7);
    assert.equal(view.container.querySelectorAll('.guide-table').length, 2);
    assert.ok(view.getByRole('link', { name: new RegExp(moneyGuide.action.title[language]) }).getAttribute('href') === 'account.html#budget');
    for (const section of moneyReading.sections) {
      fireEvent.click(view.getByRole('button', { name: section.title[language] }));
      assert.equal(w.document.activeElement?.id, `guide-section-${section.id}`);
      assert.equal(w.location.hash, '#money-from-russia');
    }
  }
  await go('daily-life');
  assert.equal(view.container.querySelector('time')?.dateTime, referenceChecked);
});

test('ATB cash-withdrawal experience is anonymous, dated and distinct from bank guarantees and SWIFT', () => {
  const section = moneyReading.sections.find(section => section.id === 'cards-services')!;
  const experience = section.rows![0]!;
  assert.match(experience.term.ru, /Практический опыт.*UnionPay АТБ.*Seven Bank/);
  assert.match(experience.text.ru, /14\.10\.2026.*ежемесячно.*Seven Bank.*без проблем/);
  assert.match(experience.text.ru, /не официальная гарантия.*Валюта счёта, комиссии и лимиты не уточнены/);
  assert.match(experience.text.ru, /оплату покупок и SWIFT-переводы этот опыт не подтверждает/);
  assert.match(experience.text.en, /14 October 2026.*monthly cash withdrawals.*one card.*not an official bank guarantee/);
  assert.match(experience.text.jp, /2026年10月14日.*毎月.*公式保証ではありません/);
  assert.match(moneyReading.sections.find(section => section.id === 'transfer-channels')!.example!.ru, /АТБ.*подтвердить не удалось/);
  w.history.replaceState(null, '', '/guide.html#money-from-russia');
  const view = render(<App page="guide" />);
  for (const language of ['ru', 'en', 'jp'] as const) {
    fireEvent.click(view.getByRole('button', { name: {ru:'Русский',en:'English',jp:'日本語'}[language] }));
    assert.ok(view.getByText(experience.term[language]));
    assert.ok(view.getByText(experience.text[language]));
    assert.ok(filterGuides('UnionPay', 'arrival', language).some(guide => guide.id === moneyGuide.id));
  }
});

test('money guide saves with its own allowlisted identifier and no sensitive fields', async () => {
  const bodies: string[] = [];
  globalThis.fetch = async (url, options) => {
    if (String(url) === '/api/auth/me') return json({user:{},csrfToken:'test'});
    bodies.push(String(options?.body));
    return json({savedItem:{}}, 201);
  };
  assert.equal(await saveGuide(moneyGuide, 'ru'), 'saved');
  assert.equal(bodies.length, 1);
  assert.deepEqual(JSON.parse(bodies[0]!), {
    itemType: 'study', itemKey: 'guide:money-from-russia', title: moneyGuide.title.ru,
    metadata: {kind:'guide', note:moneyGuide.summary.ru, guideId:moneyGuide.id},
  });
});

test('everyday deep links, translations, table structure and source navigation work for all four articles', async () => {
  for (const guide of everydayGuides) {
    w.history.replaceState(null, '', `/guide.html#${guide.id}`);
    const view = render(<App page="guide" />);
    const reading = everydayReading[guide.id as EverydayId];
    for (const language of ['ru', 'en', 'jp'] as const) {
      fireEvent.click(view.getByRole('button', { name: {ru:'Русский',en:'English',jp:'日本語'}[language] }));
      assert.equal(view.getByRole('heading', { level: 1 }).textContent, guide.title[language]);
      assert.equal(view.container.querySelector('time')?.dateTime, everydayChecked);
      assert.equal(view.container.querySelectorAll('.guide-reference-section').length, 4);
      assert.equal(view.container.querySelectorAll('.guide-table').length, reading.sections.filter(section => section.table).length);
      assert.equal(view.getByRole('link', { name: new RegExp(guide.action.title[language]) }).getAttribute('href'), 'account.html#saved');
      for (const section of reading.sections) {
        fireEvent.click(view.getByRole('button', { name: section.title[language] }));
        assert.equal(w.document.activeElement?.id, `guide-section-${section.id}`);
        assert.equal(w.location.hash, `#${guide.id}`);
      }
      for (const link of view.container.querySelectorAll<HTMLAnchorElement>('.guide-section-sources a')) {
        assert.equal(new URL(link.href).protocol, 'https:');
        assert.equal(link.target, '_blank');
        assert.match(link.rel, /noopener/);
        assert.match(link.rel, /noreferrer/);
      }
    }
    view.unmount();
  }
});

test('everyday saves use the existing authenticated CSRF flow and contain only guide metadata', async () => {
  const requests: {url: string; options: RequestInit | undefined}[] = [];
  globalThis.fetch = async (url, options) => {
    requests.push({url: String(url), options});
    return String(url) === '/api/auth/me' ? json({user:{},csrfToken:'everyday-test'}) : json({savedItem:{}}, 201);
  };
  for (const guide of everydayGuides) for (const language of ['ru', 'en', 'jp'] as const) {
    assert.equal(await saveGuide(guide, language), 'saved');
    const auth = requests.at(-2)!;
    const saved = requests.at(-1)!;
    assert.equal(auth.url, '/api/auth/me');
    assert.equal(auth.options?.cache, 'no-store');
    assert.equal(saved.url, '/api/saved-items');
    assert.equal(saved.options?.credentials, 'same-origin');
    assert.equal(new Headers(saved.options?.headers).get('X-CSRF-Token'), 'everyday-test');
    assert.deepEqual(JSON.parse(String(saved.options?.body)), {
      itemType:'study', itemKey:`guide:${guide.id}`, title:guide.title[language],
      metadata:{kind:'guide',note:guide.summary[language],guideId:guide.id},
    });
  }
  let unauthorizedRequests = 0;
  globalThis.fetch = async () => { unauthorizedRequests++; return json({}, 401); };
  for (const guide of everydayGuides) assert.equal(await saveGuide(guide, 'ru'), 'login');
  assert.equal(unauthorizedRequests, 4, 'Never POST a saved item after an unauthenticated response');
});

test('exam tables preserve official thresholds and durations', () => {
  const jlpt = guideReading.jlpt.sections.find(section => section.id === 'scores')!.table!;
  assert.deepEqual(jlpt.rows.map(row => row[1]!.en), ['100 / 180', '90 / 180', '95 / 180', '90 / 180', '80 / 180']);
  assert.match(jlpt.rows[2]![2]!.en, /19 \/ 60/);
  assert.equal(jlpt.rows[4]![2]!.en, '38 / 120 + 19 / 60');
  const eju = guideReading.eju.sections.find(section => section.id === 'subjects')!.table!;
  assert.equal(eju.rows[0]![1]!.en, '125');
  assert.equal(eju.rows[0]![2]!.en, '0–400 + writing 0–50');
  assert.deepEqual(eju.rows.slice(1).map(row => row[1]!.en), ['80', '80', '80']);
  assert.ok(filterGuides('38 / 120', 'language', 'ru').some(guide => guide.id === 'jlpt'));
  assert.deepEqual(filterGuides('shikikin', 'all', 'ru').map(guide => guide.id), ['daily-life']);
});

test('contents move keyboard focus without changing article hash and facts remain visible', async () => {
  w.history.replaceState(null, '', '/guide.html#jlpt');
  const view = render(<App page="guide" />);
  for (const section of guideReading.jlpt.sections) {
    fireEvent.click(view.getByRole('button', { name: section.title.ru }));
    assert.equal(w.location.hash, '#jlpt');
    assert.equal(w.document.activeElement?.id, `guide-section-${section.id}`);
    const element = view.container.querySelector(`#guide-section-${section.id}`)!;
    assert.equal(element.closest('details'), null);
  }
  assert.equal(view.container.querySelectorAll('.guide-table caption').length, 2);
  assert.equal(view.container.querySelector<HTMLDetailsElement>('.guide-next')!.open, false);
  for (const link of view.container.querySelectorAll<HTMLAnchorElement>('.guide-section-sources a')) {
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
  }
  await go('resume');
  const resumeSection = guideReading.resume.sections[0]!;
  fireEvent.click(view.getByRole('button', { name: resumeSection.title.ru }));
  assert.equal(w.location.hash, '#resume');
  assert.equal(w.document.activeElement?.id, `guide-section-${resumeSection.id}`);
});

test('hub filtering, no-results and reset work without network requests or writes', () => {
  globalThis.fetch = async () => { throw new Error('No browsing-time network requests allowed'); };
  const view = render(<App page="guide" />);
  assert.equal(view.container.querySelector('.guide-search-row svg'), null);
  assert.ok(view.getByRole('searchbox', { name: guideCopy.ru.search }));
  assert.equal(view.container.querySelectorAll('.guide-card').length, guideIds.length);
  fireEvent.click(view.getByRole('button', { name: 'После приезда' }));
  assert.equal(view.container.querySelectorAll('.guide-card').length, 3);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'банк' } });
  assert.equal(view.container.querySelectorAll('.guide-card').length, 2);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'notfound' } });
  assert.equal(view.container.querySelectorAll('.guide-card').length, 0);
  assert.ok(view.getByText(guideCopy.ru.empty));
  fireEvent.click(view.getAllByRole('button', { name: 'Сбросить фильтры' })[0]!);
  assert.equal(view.container.querySelectorAll('.guide-card').length, guideIds.length);
});

test('CV offers two distinct local editable files with explicit downloads in all languages', async () => {
  const hashes = new Set<string>();
  const visualQA = JSON.parse(await readFile('docs/resume-qa.json', 'utf8')) as { files: Array<{ path: string; pages: number; sha256: string }> };
  assert.deepEqual(visualQA.files.map(file => file.path), resumeFiles.map(file => file.href));
  for (const file of resumeFiles) {
    assert.match(file.href, /^assets\/downloads\/japan-resume-(template|example)-v1\.docx$/);
    const bytes = await readFile(file.href);
    assert.equal(bytes.subarray(0, 4).toString('hex'), '504b0304');
    assert.ok(bytes.length > 10_000 && bytes.length < 200_000);
    const hash = createHash('sha256').update(bytes).digest('hex');
    hashes.add(hash);
    const reviewed = visualQA.files.find(item => item.path === file.href)!;
    assert.equal(reviewed.sha256, hash, 'Changed Word files need a fresh render and visual review');
    assert.equal(reviewed.pages, 3);
  }
  assert.equal(hashes.size, 2);
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic document requests'); };
  w.history.replaceState(null, '', '/guide.html#resume');
  const view = render(<App page="guide" />);
  for (const language of ['ru', 'en', 'jp'] as const) {
    fireEvent.click(view.getByRole('button', { name: { ru: 'Русский', en: 'English', jp: '日本語' }[language] }));
    assert.ok(view.getByText(resumeDownloadCopy[language].intro));
    assert.ok(view.getByText(resumeDownloadCopy[language].note));
    assert.equal(view.container.querySelectorAll('.guide-download[download]').length, 2);
    assert.deepEqual([...view.container.querySelectorAll('.guide-download')].map(a => a.getAttribute('href')), resumeFiles.map(file => file.href));
    assert.equal(view.container.querySelector('input[type="file"]'), null);
    fireEvent.click(view.getByRole('button', { name: new RegExp(readingCopy[language].documents) }));
    assert.equal(w.location.hash, '#resume');
    assert.equal(w.document.activeElement?.id, 'guide-section-downloads');
    assert.equal(w.document.activeElement?.closest('details'), null);
  }
  assert.equal(requests, 0);
  await go('job-search');
  assert.equal(view.container.querySelector('.guide-downloads'), null);
});

test('deep links, language changes and Back preserve the selected guide and hub filters', async () => {
  const view = render(<App page="guide" />);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'JLPT' } });
  await go('jlpt');
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.ru);
  assert.equal(view.container.querySelectorAll('.guide-steps li').length, 3);
  assert.equal(view.container.querySelector('details')?.open, false);
  fireEvent.click(view.getByRole('button', { name: 'English' }));
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.en);
  fireEvent.click(view.getByRole('button', { name: '日本語' }));
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.jp);
  await go('guides');
  assert.equal((view.getByRole('searchbox') as HTMLInputElement).value, 'JLPT');
  await go('%E0%A4%A');
  assert.ok(view.getByText(guideCopy.jp.missing));
  assert.equal(view.container.querySelectorAll('.guide-article').length, 0);
});

test('skip navigation preserves the guide deep link and moves keyboard focus to main', () => {
  w.history.replaceState(null, '', '/guide.html#jlpt');
  const view = render(<App page="guide" />);
  const skip = view.container.querySelector<HTMLAnchorElement>('.site-skip-link')!;
  assert.equal(fireEvent.click(skip), false);
  assert.equal(w.location.hash, '#jlpt');
  assert.equal(w.document.activeElement?.id, 'siteMain');
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.ru);
});

test('a direct link hydrates without mismatch even with saved language and theme', async () => {
  w.history.replaceState(null, '', '/guide.html#eju');
  w.localStorage.setItem('siteLanguage', 'en'); w.localStorage.setItem('siteTheme', 'dark');
  const host = w.document.createElement('div'); host.innerHTML = renderToString(<App page="guide" />); w.document.body.append(host);
  const errors: unknown[] = [];
  let root: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(host, <App page="guide" />, { onRecoverableError: error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  assert.equal(host.querySelector('h1')?.textContent, guides[3]!.title.en);
  assert.equal(w.document.documentElement.dataset.theme, 'dark');
  act(() => root!.unmount()); host.remove();
});

test('save uses the existing session and CSRF endpoint with a stable namespaced ID', async () => {
  const calls: [string, RequestInit | undefined][] = [];
  globalThis.fetch = async (url, options) => { calls.push([String(url), options]); return calls.length === 1 ? json({ user: { id: 'test' }, csrfToken: 'local-csrf' }) : json({ savedItem: { id: 'saved' } }, 201); };
  assert.equal(await saveGuide(guides[0]!, 'ru'), 'saved');
  assert.deepEqual(calls.map(c => c[0]), ['/api/auth/me', '/api/saved-items']);
  assert.equal(calls[1]![1]!.credentials, 'same-origin');
  assert.equal(new Headers(calls[1]![1]!.headers).get('X-CSRF-Token'), 'local-csrf');
  assert.deepEqual(JSON.parse(String(calls[1]![1]!.body)), { itemType: 'study', itemKey: 'guide:admission', title: guides[0]!.title.ru, metadata: { kind: 'guide', note: guides[0]!.summary.ru, guideId: 'admission' } });
});

test('anonymous, expired, quota, network and rejected saves never report success', async () => {
  let writes = 0;
  globalThis.fetch = async () => { writes++; return json({}, 401); };
  assert.equal(await saveGuide(guides[0]!, 'ru'), 'login'); assert.equal(writes, 1);
  for (const [status, code, expected] of [[401, '', 'login'], [403, '', 'failed'], [409, 'SAVED_LIMIT_REACHED', 'limit'], [503, '', 'failed']] as const) {
    globalThis.fetch = async url => String(url) === '/api/auth/me' ? json({ user: {}, csrfToken: 'local' }) : json({ error: { code } }, status);
    assert.equal(await saveGuide(guides[0]!, 'ru'), expected);
  }
  globalThis.fetch = async () => { throw new Error('offline'); };
  assert.equal(await saveGuide(guides[0]!, 'ru'), 'failed');
});

test('save button is explicit, disables double submission and reports account success', async () => {
  w.history.replaceState(null, '', '/guide.html#coe');
  let calls = 0;
  globalThis.fetch = async url => { calls++; return String(url) === '/api/auth/me' ? json({ user: {}, csrfToken: 'test' }) : json({ savedItem: {} }, 201); };
  const view = render(<App page="guide" />);
  assert.equal(calls, 0);
  const button = view.getByRole('button', { name: guideCopy.ru.save });
  await act(async () => { fireEvent.click(button); fireEvent.click(button); });
  assert.equal(calls, 2);
  assert.equal((button as HTMLButtonElement).disabled, true);
  assert.ok(view.container.querySelector('.guide-save-status')?.textContent?.includes(guideCopy.ru.saved));
});

test('account guide links use an allowlist and ignore untrusted metadata URLs', async () => {
  const source = await readFile('assets/js/account.js', 'utf8');
  const fn = source.match(/function savedItemDestination\(saved\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(fn);
  const destination = new Function('saved', 'JSGPlanner', `${fn}; return savedItemDestination(saved);`);
  const planner = { safeLink: () => '' };
  for (const id of guideIds) assert.equal(destination({ itemType: 'study', itemKey: `guide:${id}`, metadata: { url: 'javascript:alert(1)' } }, planner).href, `guide.html#${id}`);
  assert.equal(destination({ itemType: 'study', itemKey: 'guide:../../secret', metadata: {} }, planner).href, 'move.html#study');
});

test('production guide has real content and no legacy scripts or inline handlers', async () => {
  const html = await readFile('dist/pages/guide.html', 'utf8');
  assert.match(html, /data-page="guide"/);
  for (const guide of guides) assert.ok(html.includes(guide.title.ru));
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>|\bon(?:click|change|submit)=/i);
  assert.doesNotMatch(html, /assets\/js\/(script|site-ui|account)\.js/);
});

test('work guides filter together and resume examples have original text and romaji', async () => {
  assert.deepEqual(filterGuides('', 'work', 'ru').map(g => g.id), ['job-search', 'resume', 'job-offer']);
  const view = render(<App page="guide" />);
  fireEvent.click(view.getByRole('button', { name: 'Работа' }));
  assert.equal(view.container.querySelectorAll('.guide-card').length, 3);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'резюме' } });
  assert.deepEqual([...view.container.querySelectorAll('.guide-card')].map(a => a.getAttribute('href')), ['guide.html#resume']);
  await go('resume');
  const examples = view.container.querySelector<HTMLDetailsElement>('.guide-examples')!;
  assert.equal(examples.open, false);
  assert.equal(examples.querySelectorAll('section').length, 2);
  assert.equal(examples.querySelectorAll('[lang="ja-Latn"]').length, 2);
  for (const item of guides.find(g => g.id === 'resume')!.examples!.items) {
    assert.ok(item.japanese); assert.ok(item.romaji);
    for (const language of ['ru', 'en', 'jp'] as const) assert.ok(item.meaning[language] && item.title[language]);
  }
  fireEvent.click(view.getByRole('button', { name: '日本語' }));
  assert.equal(examples.querySelectorAll('[lang="ja-Latn"]').length, 0);
});

test('work route links lead to the matching guides at summary and individual stages', async () => {
  const view = render(<GuideLinks language="ru" kind="work" />);
  assert.deepEqual([...view.container.querySelectorAll('a')].map(a => a.getAttribute('href')), ['guide.html#job-search', 'guide.html#resume', 'guide.html#job-offer']);
  const source = await readFile('frontend/route/WorkGuide.tsx', 'utf8');
  assert.deepEqual([...source.matchAll(/href="guide.html#(job-search|resume|job-offer)"/g)].map(match => match[1]), ['job-search', 'resume', 'job-offer']);
});

test('job-search channels are direct HTTPS links with safe new-tab attributes', () => {
  w.history.replaceState(null, '', '/guide.html#job-search');
  const view = render(<App page="guide" />);
  const links = [...view.container.querySelectorAll<HTMLAnchorElement>('.guide-step-links a')];
  assert.deepEqual(links.map(a => new URL(a.href).hostname), ['www.careercross.com', 'www.daijob.com', 'www.hellowork.mhlw.go.jp']);
  for (const link of links) {
    assert.equal(new URL(link.href).protocol, 'https:');
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
  }
});

test('feedback is bounded and encoded with a fixed recipient and no private page URL', () => {
  const guide = guides.find(g => g.id === 'job-offer')!;
  assert.equal(prepareFeedback(guide, 'ru', '   \n'), null);
  const hostile = 'Вопрос? &bcc=other@example.test\r\nBcc: injected@example.test <img src=x>';
  const draft = prepareFeedback(guide, 'ru', hostile)!;
  const uri = new URL(draft.href);
  assert.equal(uri.protocol, 'mailto:');
  assert.equal(uri.pathname, feedbackEmail);
  assert.deepEqual([...uri.searchParams.keys()], ['subject', 'body']);
  assert.ok(uri.searchParams.get('body')!.endsWith(hostile));
  assert.ok(draft.body.includes('/guide.html#job-offer'));
  assert.doesNotMatch(draft.body, /127\.0\.0\.1|token=|updated=/);
  const long = prepareFeedback(guide, 'en', 'x'.repeat(feedbackLimit - 1) + '😀tail')!;
  assert.ok(long.body.endsWith('x'.repeat(feedbackLimit - 1) + '\uFFFD'));
});

test('feedback prepares but never sends; editing invalidates the draft and navigation clears it', async () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic submissions'); };
  w.history.replaceState(null, '', '/guide.html#resume');
  const view = render(<App page="guide" />);
  const details = view.container.querySelector<HTMLDetailsElement>('.guide-feedback')!;
  assert.equal(details.open, false);
  details.open = true;
  fireEvent.click(view.getByRole('button', { name: feedbackCopy.ru.prepare }));
  assert.ok(view.getByText(feedbackCopy.ru.empty));
  const question = view.getByLabelText(feedbackCopy.ru.label);
  fireEvent.change(question, { target: { value: 'Как описать учебный проект?' } });
  fireEvent.click(view.getByRole('button', { name: feedbackCopy.ru.prepare }));
  assert.ok(view.getByText(feedbackCopy.ru.ready));
  assert.ok(view.getByRole('link', { name: /Открыть почту/ }).getAttribute('href')!.startsWith('mailto:' + feedbackEmail));
  assert.ok(view.getByLabelText(feedbackCopy.ru.draft));
  await act(async () => fireEvent.click(view.getByRole('button', { name: feedbackCopy.ru.copy })));
  assert.ok(view.getByText(feedbackCopy.ru.fallback));
  fireEvent.click(view.getByRole('button', { name: 'English' }));
  assert.equal((view.getByLabelText(feedbackCopy.en.label) as HTMLTextAreaElement).value, 'Как описать учебный проект?');
  assert.ok(view.getByText(feedbackCopy.en.ready));
  fireEvent.change(view.getByLabelText(feedbackCopy.en.label), { target: { value: 'Changed question' } });
  assert.equal(view.queryByRole('link', { name: /Open email/ }), null);
  assert.equal(requests, 0);
  assert.ok(![...Array(w.localStorage.length)].some((_, i) => w.localStorage.getItem(w.localStorage.key(i)!)?.includes('Changed question')));
  await go('job-offer');
  (view.container.querySelector('.guide-feedback') as HTMLDetailsElement).open = true;
  assert.equal((view.getByLabelText(feedbackCopy.en.label) as HTMLTextAreaElement).value, '');
});

test('all guide IDs are in the dedicated account filter, separate from schools', async () => {
  const { default: vm } = await import('node:vm');
  const sandbox: { JSGPlanner?: { saved: (items: unknown[], type?: string, search?: string) => { itemKey: string }[] } } = {};
  vm.runInNewContext(await readFile('assets/js/planner-model.js', 'utf8'), sandbox);
  const saved = sandbox.JSGPlanner!.saved;
  const items = [...guideIds.map(id => ({ itemType: 'study', itemKey: 'guide:' + id, title: id })), { itemType: 'study', itemKey: 'university:x', title: 'School' }, { itemType: 'school', itemKey: 'x', title: 'Language school' }];
  assert.equal(saved(items).length, guideIds.length + 2);
  assert.equal(saved(items, 'guides').length, guideIds.length);
  assert.equal(saved(items, 'schools').length, 2);
  assert.equal(saved(items, 'guides', 'resume')[0]!.itemKey, 'guide:resume');
  assert.equal(saved([{ itemType: 'study', itemKey: 'guide:unknown', title: 'Fake' }], 'guides').length, 0);
});

test('editorial cards have separate accessible bookmarks, complete topic lists and intact destinations in all languages', () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic requests'); };
  const view = render(<App page="guide" />);
  for (const language of ['ru', 'en', 'jp'] as const) {
    fireEvent.click(view.getByRole('button', { name: {ru:'Русский',en:'English',jp:'日本語'}[language] }));
    assert.equal(view.getByRole('heading', {level:1}).textContent, guideCopy[language].title);
    for (const guide of guides) {
      const card = view.container.querySelector(`[data-guide-card="${guide.id}"]`)!;
      const link = card.querySelector<HTMLAnchorElement>('.guide-card')!;
      assert.equal(link.getAttribute('href'), `guide.html#${guide.id}`);
      assert.equal(link.querySelector('button,a,input'), null, 'No nested interactive elements');
      assert.equal(link.getAttribute('aria-labelledby'), card.querySelector('h2')!.id);
      assert.equal(card.querySelector('h2')!.textContent, guide.title[language]);
      assert.equal(card.querySelector('.guide-card-category')!.textContent, (guide.visaTopic ? visaTopics[guide.visaTopic] : categories[guide.category])[language]);
      assert.deepEqual([...card.querySelectorAll('.guide-card-topics li')].map(li=>li.textContent),guideReading[guide.id].topics[language].split(/[·・]/).map(item=>item.trim()));
      assert.ok(card.querySelector('.guide-card-bookmark')!.getAttribute('aria-label')!.includes(guide.title[language]));
      assert.equal(card.querySelector('.guide-card-bookmark')!.getAttribute('data-saved'),'false');
    }
    const ids = [...view.container.querySelectorAll('[id]')].map(node=>node.id);
    assert.equal(new Set(ids).size,ids.length);
  }
  assert.equal(requests,0);
});

test('card save is explicit and shared with its article, survives filters, and never double-posts', async () => {
  const calls: string[] = [];
  globalThis.fetch = async url => { calls.push(String(url)); return String(url)==='/api/auth/me' ? json({user:{},csrfToken:'test'}) : json({savedItem:{}},201); };
  const view = render(<App page="guide" />);
  const bookmark = () => view.container.querySelector<HTMLButtonElement>('[data-guide-card="admission"] .guide-card-bookmark')!;
  await act(async () => { fireEvent.click(bookmark()); fireEvent.click(bookmark()); });
  assert.deepEqual(calls,['/api/auth/me','/api/saved-items']);
  assert.equal(bookmark().disabled,true);
  assert.equal(bookmark().dataset.saved,'true');
  assert.equal(w.location.hash,'','Saving does not open the article');
  fireEvent.click(view.getByRole('button',{name:'Работа'}));
  fireEvent.click(view.getByRole('button',{name:'Все темы'}));
  assert.equal(bookmark().dataset.saved,'true');
  await go('admission');
  assert.equal((view.getByRole('button',{name:guideCopy.ru.saved}) as HTMLButtonElement).disabled,true);
  fireEvent.click(view.getByRole('button',{name:'English'}));
  await go('guides');
  assert.equal(bookmark().disabled,true);
  assert.ok(bookmark().getAttribute('aria-label')!.startsWith(guideCopy.en.saved));
  assert.equal(calls.length,2);
});

test('unsuccessful bookmark saves stay retryable and never show a filled icon; requests abort on unmount', async () => {
  globalThis.fetch = async () => json({},401);
  const view = render(<App page="guide" />);
  const button=view.container.querySelector<HTMLButtonElement>('[data-guide-card="coe"] .guide-card-bookmark')!;
  await act(async()=>fireEvent.click(button));
  assert.equal(button.dataset.saved,'false');assert.equal(button.disabled,false);
  assert.ok(view.container.querySelector('#guide-card-status-coe')!.textContent!.includes(guideCopy.ru.login));
  globalThis.fetch = async () => { throw new Error('offline'); };
  await act(async()=>fireEvent.click(button));
  assert.equal(button.dataset.saved,'false');assert.equal(button.disabled,false);
  assert.ok(view.container.querySelector('#guide-card-status-coe')!.textContent!.includes(guideCopy.ru.failed));
  let pending: AbortSignal | null = null;
  globalThis.fetch = async (_url,options) => new Promise<Response>((_resolve,reject)=>{
    pending=options?.signal ?? null;
    pending?.addEventListener('abort',()=>reject(new Error('aborted')),{once:true});
  });
  fireEvent.click(button);
  assert.equal(button.disabled,true);
  assert.ok(pending);
  await act(async()=>view.unmount());
  assert.equal((pending as AbortSignal).aborted,true);
});

test('guide hub keeps its static landscape with reduced transparency and leaves article backgrounds alone', async () => {
  const css = await readFile('frontend/guide/guide.css','utf8');
  const landscape = css.slice(css.indexOf('/* The hub has its own opaque'),css.indexOf('.guide-hub-view { padding:'));
  assert.match(landscape,/guide-page:has\(\.guide-hub-view\)/);
  for (const declaration of ['isolation: isolate','all: initial','display: block','position: fixed','inset: 0','z-index: -1','pointer-events: none','background-size: cover','background-repeat: no-repeat']) assert.ok(landscape.includes(declaration));
  assert.match(landscape,/japan-dusk-v1\.webp/);
  assert.match(landscape,/data-theme="dark"/);
  assert.match(landscape,/max-width:600px/);
  assert.match(landscape,/@media print/);
  assert.match(landscape,/forced-colors:active/);
  assert.doesNotMatch(landscape,/backdrop-filter|prefers-reduced-transparency/);
  assert.match(landscape,/\.guide-main\.guide-hub-view::before \{ display: none; \}/);
  const view = render(<App page="guide" />);
  assert.ok(view.container.querySelector('.guide-hub-view'));
  await go('admission');
  assert.equal(view.container.querySelector('.guide-hub-view'),null);
  assert.ok(view.container.querySelector('.guide-detail-view'));
  await go('guides');
  assert.ok(view.container.querySelector('.guide-hub-view'));
});

test('guide presentation is compact, responsive, theme-aware and does not restyle shared navigation', async () => {
  const css = await readFile('frontend/guide/guide.css','utf8');
  const source = css.slice(css.indexOf('/* Editorial guide hub.'));
  assert.doesNotMatch(source,/\.header\b|\.nav\b|\.logo\b|\.lang-btn\b/);
  assert.match(source,/aspect-ratio: 2\.65 \/ 1/);
  assert.match(source,/max-width:1100px/);assert.match(source,/max-width:600px/);
  assert.match(source,/prefers-reduced-motion/);assert.match(source,/forced-colors/);
  assert.match(source,/data-theme="dark"/);
  await readFile('assets/images/home/japan-dusk-v1.webp');
  const preview = new JSDOM(renderToString(<App page="guide" />));
  const d = preview.window.document;
  const style = d.createElement('style');style.textContent=css;d.head.append(style);
  const computed=(selector:string)=>preview.window.getComputedStyle(d.querySelector(selector)!);
  assert.equal(computed('.guide-grid').gridTemplateColumns,'repeat(3,minmax(0,1fr))');
  assert.equal(computed('.guide-card-media').aspectRatio,'2.65 / 1');
  assert.equal(computed('.guide-card-media img').objectFit,'cover');
  assert.equal(computed('.guide-card-action').marginTop,'auto');
  assert.equal(computed('.guide-card-bookmark').position,'absolute');
  assert.equal(computed('.guide-search-row').minWidth,'220px');
  assert.equal(computed('.guide-search-row input').paddingLeft,'12px');
  assert.equal(computed('.guide-search-row input').paddingRight,'12px');
  preview.window.close();
});
