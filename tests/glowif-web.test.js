const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawnSync } = require('node:child_process');
const { runResearch, readState, researchStatus, researchHistory, selectProducts, acceptReviews } = require('../scripts/lib/glowif-web');
const { glowifInfo, glowifPlan } = require('../scripts/lib/glowif-product');
const { topics } = require('../config/glowif.json');
const { createStudio } = require('../scripts/lib/studio-api');
const { aiTargets } = require('../scripts/lib/ai-cards');

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glowif-research-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const today = new Date('2026-12-01T03:00:00Z');
const product = (id) => ({ brand: 'Fixture', name: `제품 ${id}`, url: `https://beauty.example.com/p/${id}` });
const row = (p, i, issue = 'leaky-pack', context = 'travel') => ({
  product: p, date: '2026-11-29', url: `https://reviews.example.com/r/${p}-${i}`,
  review_id: `id-${p}-${i}`, note: `사용 경험 요약 ${p}-${i}`, issue, context,
});
const idea = {
  name: '포켓 락 젤', situation: '가방 안에서 젤이 샐 때', feature: '돌려 잠그는 휴대용 젤',
  detail: '손바닥에 들어오는 크기', package: '민트색 원통과 잠금 펌프',
  closing: '가방에 젤을 챙길 때', closingAnswer: '펌프를 돌려 잠가요',
  imageBrief: 'A short mint GLOWIF bottle with a visible locking pump.', steps: ['펌프 잠금을 풀어요', '손에 덜어 펴 발라요'],
};
const evidencePack = () => [1, 2, 3].flatMap((p) => [row(p, 1), row(p, 2), row(p, 3, 'sticky-finish', 'morning'), row(p, 4, 'sticky-finish', 'morning')]);
const response = (result) => ({ result, visited: new Set((result.reviews || []).map((r) => r.url)) });

test('판매처·용량 표기가 달라도 같은 상품은 제외하고 후기 대상은 최대 3개예요', () => {
  const recent = selectProducts([{ brand: 'Example Brand', name: 'Example Brand Gel 100 mL', url: product('old').url }], []);
  const picks = selectProducts([
    { brand: 'example brand', name: 'Gel 1.7 fl oz', url: product('duplicate').url },
    product(2), product(3), { ...product(1), lead: 'https://reviews.example.com/recent' }, { ...product(1), url: product('synonym').url }, product(4),
  ], recent);
  assert.deepEqual(picks.map((p) => p.name), ['제품 1', '제품 2', '제품 3']);
});

test('후기 상한은 제품당 4건이고 날짜·열어 본 출처·중복을 검사해요', () => {
  const selected = selectProducts([product(1), product(2), product(3)], []);
  const opened = [row(1, 1), row(1, 2), row(1, 3), row(1, 4), row(1, 5), row(2, 2)];
  const records = [
    { ...row(1, 1), date: '2026-10-01' }, { ...row(1, 1), date: '2026-11-31' },
    { ...row(2, 1), url: 'https://www.ulta.com/p/example' },
    { ...row(3, 1), url: 'https://never-opened.example.com/r' },
    { ...row(1, 1), product: 4 }, opened[0], opened[0], ...opened.slice(1),
  ];
  const visited = new Set(opened.map((r) => r.url).concat(['https://www.ulta.com/p/example']));
  assert.deepEqual(acceptReviews(records, selected, visited, '2026-11-02', '2026-12-01').map((r) => r.url), [...opened.slice(0, 4), opened[5]].map((r) => r.url));
});

test('여러 소구점을 저장하고 다음날 이전 상품은 빼며 남은 후보로 이어서 초안을 만들어요', async (t) => {
  const productsDir = temp(t);
  const seen = [];
  const drafts = [];
  const createDraft = async (stats, candidate) => {
    drafts.push(candidate.topic.id);
    const { cards } = glowifPlan(candidate.topic);
    const dir = path.join(productsDir, cards.product_id);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'glowif.json'), JSON.stringify({ ...stats, topic: candidate.topic.id, concept: candidate.topic, reviews: candidate.reviews, products: candidate.products }));
    const info = glowifInfo(dir);
    assert.equal(info.source, 'web-search');
    assert.equal(info.evidence.length, 6);
    assert.deepEqual(aiTargets(cards.cards, dir), [1, 2, 3, 4, 5]);
    return { id: cards.product_id, status: 'created' };
  };
  let call = 0;
  const runCodex = async (prompt, schema) => {
    seen.push(prompt);
    call++;
    if (schema.properties.products) return response({ products: [1, 2, 3, 4, 5, 6].map(product) });
    if (schema.properties.reviews) return response({ reviews: call < 4 ? evidencePack() : [] });
    return response(idea);
  };
  const first = await runResearch({ productsDir, createDraft, runCodex, now: today });
  assert.equal(first.status, 'created');
  assert.equal(first.ready, 1);
  assert.equal(first.products, 3);
  assert.equal(first.reviews, 12);
  assert.equal(readState(productsDir).evidence.length, 12);
  const second = await runResearch({ productsDir, createDraft, runCodex, now: new Date('2026-12-02T03:00:00Z') });
  assert.equal(second.status, 'created');
  assert.equal(second.reviews, 0);
  assert.equal(second.ready, 0);
  assert.deepEqual(drafts, ['leaky-pack-travel', 'sticky-finish-morning']);
  assert.match(seen[4], /제품 4/);
  assert.doesNotMatch(seen[4], /"name":"제품 1"/);
  assert.equal(researchStatus(productsDir).draft_id, 'glowif-web-sticky-finish-morning');
});

test('검색이 동시에 들어오면 하나만 실행하고 실패한 이미지 후보는 다음 실행을 위해 남겨요', async (t) => {
  const productsDir = temp(t);
  let release;
  const firstResponse = new Promise((resolve) => { release = resolve; });
  const runCodex = async (_, schema) => {
    if (schema.properties.products) return firstResponse;
    if (schema.properties.reviews) return response({ reviews: evidencePack() });
    return response(idea);
  };
  const createDraft = async () => { throw new Error('가짜 이미지 실패'); };
  const result = runResearch({ productsDir, runCodex, createDraft, now: today });
  assert.equal(researchStatus(productsDir).status, 'running');
  assert.deepEqual(await runResearch({ productsDir, runCodex, createDraft, now: today }), { status: 'busy' });
  release(response({ products: [1, 2, 3].map(product) }));
  assert.equal((await result).status, 'failed');
  assert.equal(readState(productsDir).evidence.length, 12);
  assert.equal(researchStatus(productsDir).ready, 2);
  const next = await runResearch({ productsDir, now: today, runCodex, createDraft: async () => ({ status: 'created', id: 'glowif-web-leaky-pack-travel' }) });
  assert.equal(next.status, 'created');
  assert.equal(next.products, 0);
  assert.equal(next.ready, 1);
});

test('일일 실행은 기존 ZIP 인자가 있어도 웹 검색 상태를 보고, 버튼과 같은 서버 작업을 시작해요', async (t) => {
  const productsDir = temp(t);
  const exec = (...args) => spawnSync(process.execPath, ['scripts/glowif.js', ...args], {
    cwd: path.resolve(__dirname, '..'), encoding: 'utf8', env: { ...process.env, CARDNEWS_PRODUCTS_DIR: productsDir },
  });
  for (const args of [['--daily', '--dry-run'], ['/missing/historical.zip', '--daily', '--dry-run'], ['--web', '--dry-run']]) {
    const r = exec(...args);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { status: 'idle' });
  }
  let release;
  let calls = 0;
  const studio = createStudio({
    productsDir, igSchedule: false,
    glowifResearchFn: () => { calls++; return new Promise((_, reject) => { release = reject; }); },
  });
  const server = http.createServer((req, res) => studio.handle(req, res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/studio/glowif/research`;
  const start = () => fetch(url, { method: 'POST', headers: { 'x-studio': '1', 'content-type': 'application/json' }, body: '{}' });
  assert.equal((await start()).status, 202);
  assert.equal((await fetch(url).then((r) => r.json())).status, 'running');
  assert.equal((await start()).status, 409);
  assert.equal(calls, 1);
  release(new Error('expected fixture exit'));
  assert.equal((await fetch(url).then((r) => r.json())).status, 'failed');
});

test('오피스에서 시작한 후기 조사는 검증된 새 초안을 자동 승인 기록과 함께 문구 작업에 넘겨요', async (t) => {
  const productsDir = temp(t);
  let handoff;
  const started = new Promise((resolve) => { handoff = resolve; });
  let id;
  const studio = createStudio({
    productsDir, igSchedule: false,
    bin: path.join(__dirname, 'fixtures', 'fake-claude.js'),
    runJob: async ({ kind, productId }) => {
      handoff({ kind, productId });
      return { ok: false };
    },
    glowifResearchFn: ({ makeCards }) => runResearch({
      productsDir, now: today, makeCards,
      runCodex: async (_, schema) => schema.properties.products ? { ...response({ products: [1, 2, 3].map(product) }), queries: ['fixture skincare product reviews'] } :
        response({ reviews: [] }),
      createDraft: async (stats, candidate) => {
        assert.equal(stats.source, 'editorial-concept');
        const { input, cards } = glowifPlan(candidate.topic, { editorial: true });
        id = cards.product_id;
        const dir = path.join(productsDir, id);
        fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
        fs.writeFileSync(path.join(dir, 'images', 'main.png'), '');
        fs.writeFileSync(path.join(dir, 'input.md'), input);
        fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify(cards));
        fs.writeFileSync(path.join(dir, 'glowif.json'), JSON.stringify({
          ...stats, topic: candidate.topic.id, concept: candidate.topic, reviews: candidate.reviews, products: candidate.products,
        }));
        return { status: 'created', id };
      },
    }),
  });
  const server = http.createServer((req, res) => studio.handle(req, res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api/studio`;
  const res = await fetch(`${base}/glowif/research`, {
    method: 'POST', headers: { 'x-studio': '1', 'content-type': 'application/json' }, body: '{"make_cards":true}',
  });
  assert.equal(res.status, 202);
  const timeout = setTimeout(() => handoff(null), 3000);
  try {
    assert.deepEqual(await started, { kind: 'copy', productId: id });
  } finally {
    clearTimeout(timeout);
  }
  const detail = await fetch(`${base}/products/${id}`).then((r) => r.json());
  assert.equal(detail.office_preview.pdf, false);
  assert.equal(detail.glowif.source, 'editorial-concept');
  assert.equal(detail.glowif.reviews, 0);
  assert.ok(detail.events.some((e) => e.event === 'plan_approved' && e.approved_by === 'automation'));
  const { runs } = await fetch(`${base}/glowif/research/history`).then((r) => r.json());
  assert.equal(runs[0].run_id, detail.glowif.run_id);
  assert.equal(runs[0].draft_id, id);
  assert.deepEqual(runs[0].queries, ['fixture skincare product reviews']);
  assert.equal(runs[0].checked_products.length, 3);
  assert.deepEqual(runs[0].findings, []);
});

test('검색 결과가 적거나 검색이 중단되어도 새 가상 제품을 고르고 찾은 근거와 이력을 보관해요', async (t) => {
  const productsDir = temp(t);
  const createDraft = async (stats, { topic, reviews, products }) => {
    assert.equal(stats.source, 'editorial-concept');
    assert.deepEqual(stats.evidence, []);
    assert.equal(reviews, 0);
    assert.equal(products, 0);
    const id = `glowif-${topic.slug}`;
    fs.mkdirSync(path.join(productsDir, id));
    return { id, status: 'created' };
  };
  const first = await runResearch({ productsDir, now: today, makeCards: true, createDraft,
    runCodex: async (_, schema) => schema.properties.products ? response({ products: [product(1)] }) :
      response({ reviews: [row(1, 1)] }),
  });
  const second = await runResearch({ productsDir, now: today, makeCards: true, createDraft,
    runCodex: async () => { throw new Error('Codex 검색이 중단됐어요.'); },
  });
  assert.equal(first.status, 'created');
  assert.equal(first.pending, 1);
  assert.equal(second.status, 'created');
  assert.equal(second.search_interrupted, true);
  assert.notEqual(first.draft_id, second.draft_id);
  assert.equal(readState(productsDir).evidence.length, 1);
  assert.equal(readState(productsDir).generated.length, 0);
  const [latest, previous] = researchHistory(productsDir);
  assert.equal(latest.run_id, second.run_id);
  assert.deepEqual(previous.findings.map((item) => [item.product, item.url, item.issue]), [['제품 1', row(1, 1).url, '용기에서 내용물이 샘']]);
});

test('기존 초안과 같은 불편·상황은 다른 가상 이름으로 만들지 않아요', async (t) => {
  const productsDir = temp(t);
  const topic = topics[0];
  const dir = path.join(productsDir, `glowif-${topic.slug}`);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'glowif.json'), JSON.stringify({ source: 'aihub-71603', topic: topic.id, reviews: 5, products: 3 }));
  const result = await runResearch({
    productsDir, now: today, createDraft: () => assert.fail('중복 초안'),
    runCodex: async (_, schema) => schema.properties.products ? response({ products: [1, 2, 3].map(product) }) :
      response({ reviews: evidencePack().filter((r) => r.issue === 'sticky-finish') }),
  });
  assert.equal(result.status, 'skipped');
  assert.equal(result.pending, 0);
  assert.equal(readState(productsDir).evidence.length, 6);
});
