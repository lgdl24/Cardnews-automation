// 로컬 제작 API 테스트: 실제 HTTP 서버 + 작업 실행기 + 가짜 claude로 웹 제작 흐름 전체를 확인
// 입력 → 구성안 → 구성안 수정 요청 → 승인(→ 문구·출력) → 카드 수정 요청 → 최종 승인 → 내보내기
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { ROOT } = require('./helpers');
const { createStudio } = require('../scripts/lib/studio-api');

const SRC = 'toneup-sunscreen-r1';
const FAKE = path.join(__dirname, 'fixtures', 'fake-claude.js');
const PNG_DIR = path.join(ROOT, 'docs/examples/web-data/projects', SRC, 'png');

async function startServer({ sparsePdf = false, ...studioOptions } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardnews-studio-'));
  const productsDir = path.join(dir, 'products');
  fs.mkdirSync(productsDir);
  const exportConfigFile = path.join(dir, 'export.json');
  fs.writeFileSync(exportConfigFile, JSON.stringify({ out_dir: path.join(dir, 'web'), projects: [] }));
  const exported = [];
  const source = path.join(ROOT, 'products', SRC, 'cards.json');
  process.env.FAKE_CLAUDE_SOURCE = source;
  if (sparsePdf) {
    const cards = JSON.parse(fs.readFileSync(source, 'utf8'));
    cards.sources = cards.sources.filter((item) => item.section !== '사용 방법');
    cards.analysis.usage = [];
    for (const card of cards.cards) card.image = null;
    Object.assign(cards.cards[1], { template: 'description', copy: { title: '톤업 선크림', items: ['SPF50+ PA++++'] } });
    Object.assign(cards.cards[3], { role: 'detail', evidence: ['S4'], copy: { title: '핑크 베이지', items: ['핑크 베이지 컬러'] } });
    process.env.FAKE_CLAUDE_SOURCE = path.join(dir, 'office-cards.json');
    fs.writeFileSync(process.env.FAKE_CLAUDE_SOURCE, JSON.stringify(cards));
  }
  process.env.FAKE_CLAUDE_PNG_DIR = PNG_DIR;
  const studio = createStudio({
    productsDir,
    bin: FAKE,
    reportsDir: path.join(dir, 'reports'),
    exportConfigFile,
    webIndexFile: path.join(dir, 'web', 'index.json'),
    peopleDir: path.join(dir, 'people'), // 저장소의 people/을 건드리지 않게
    aiAuto: false, // AI 디자인 카드 자동 생성은 tests/ai-card.test.js에서 따로 봄
    exportFn: (id) => {
      exported.push(id);
      return { ok: true, output: [], excluded: [] };
    },
    ...studioOptions,
  });
  const server = http.createServer(async (req, res) => {
    if (!(await studio.handle(req, res))) {
      res.statusCode = 404;
      res.end('not studio');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/api/studio`;
  const call = async (method, p, body, headers = {}) => {
    const res = await fetch(base + p, {
      method,
      headers: { 'content-type': 'application/json', ...(method === 'GET' ? {} : { 'x-studio': '1' }), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const type = res.headers.get('content-type') || '';
    return { status: res.status, body: type.includes('json') ? await res.json() : await res.arrayBuffer() };
  };
  const waitJob = async () => {
    for (let i = 0; i < 200; i++) {
      const r = await call('GET', '/job');
      if (r.body.job && r.body.job.status === 'done') return r.body.job;
      await new Promise((ok) => setTimeout(ok, 50));
    }
    throw new Error('작업이 끝나지 않았어요');
  };
  // 진행 중 작업과 대기열이 모두 빌 때까지
  const waitIdle = async () => {
    for (let i = 0; i < 400; i++) {
      const r = await call('GET', '/jobs');
      if (!r.body.running && r.body.queue.length === 0) return;
      await new Promise((ok) => setTimeout(ok, 50));
    }
    throw new Error('대기열이 비지 않았어요');
  };
  // Host 헤더를 직접 정해 보내기 (fetch는 Host를 바꿀 수 없음)
  const rawStatus = (host) => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.address().port, path: '/api/studio/status', headers: { host } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error', reject);
    req.end();
  });
  const close = () => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  };
  return { call, waitJob, waitIdle, close, rawStatus, productsDir, exportConfigFile, exported, peopleDir: path.join(dir, 'people') };
}

// toneup 입력을 웹 폼 값으로
function formValues() {
  return {
    values: {
      제품명: '데일리 글로우 톤업 선크림',
      // 입력 양식 v1.6: 제품 설명은 주요 특징 첫 줄로 합침, 브랜드·카테고리·주의사항·강조 정보 칸 없음
      '주요 특징': ['피부 톤을 자연스럽게 밝혀 주는 톤업 선크림이에요. 가벼운 로션 제형이라 끈적임 없이 펴 발리고, 메이크업 전 단계에 사용하기 좋아요.', 'SPF50+ PA++++ 자외선 차단', '핑크 베이지 컬러로 피부 톤을 자연스럽게 보정', '가벼운 로션 제형으로 백탁 없이 밀착', '피부 결 정돈에 도움을 주는 판테놀 함유'],
      '사용 방법': '스킨케어 마지막 단계에서 적당량을 덜어 얼굴 전체에 결을 따라 펴 바릅니다. 외출 30분 전에 바르고, 땀을 흘린 뒤에는 덧발라 줍니다.',
      '콘텐츠 목적': '신제품 소개',
      '카드 수': '5',
    },
    images: [{
      file: 'main.png', desc: '제품 단독 컷 (가상 일러스트)', source: '직접 제작', usage: '가능',
      data: fs.readFileSync(path.join(ROOT, 'products', SRC, 'images', 'main.png')).toString('base64'),
    }],
  };
}

test('외부 편집 연결을 제거해도 제품 조회는 동작하고 이전 전송·플러그인 경로는 열리지 않아요', async () => {
  const s = await startServer();
  try {
    const id = 'without-external-editor';
    const created = await s.call('POST', '/products', { id, ...formValues() });
    assert.equal(created.status, 201);
    const detail = await s.call('GET', `/products/${id}`);
    assert.equal(detail.status, 200);
    assert.equal(Object.hasOwn(detail.body, 'figma'), false, '제품 응답에 외부 연결 코드·상태를 보내지 않음');
    assert.equal((await s.call('POST', `/products/${id}/figma`, {})).status, 404);
    assert.equal((await s.call('GET', '/figma/products')).status, 404);
    assert.equal((await s.call('GET', `/figma/products/${id}/layers`)).status, 404);
    assert.equal((await s.call('POST', `/figma/products/${id}/edited`, {}, { origin: 'https://www.figma.com' })).status, 403);
    assert.equal((await s.call('OPTIONS', '/figma/products', undefined, { origin: 'https://www.figma.com' })).status, 403);
  } finally {
    s.close();
  }
});

test('제품 삭제는 전체 폴더·웹 내보내기·해당 작업 보고서를 제거하고 다른 제품을 보존해요', async () => {
  const s = await startServer();
  try {
    const id = 'delete-one';
    for (const product of [id, 'keep-one']) assert.equal((await s.call('POST', '/products', { id: product, ...formValues() })).status, 201);
    const root = path.dirname(s.productsDir);
    const product = path.join(s.productsDir, id);
    const web = path.join(root, 'web');
    const entries = [{ id, kind: 'production' }, { id: 'keep-one', kind: 'production' }];
    fs.mkdirSync(path.join(product, 'output', 'ai-card', 'work'), { recursive: true });
    fs.writeFileSync(path.join(product, 'output', 'ai-card', 'work', 'prompt.txt'), '시험');
    fs.mkdirSync(path.join(web, 'projects', id), { recursive: true });
    fs.mkdirSync(path.join(web, 'projects', 'keep-one'), { recursive: true });
    fs.writeFileSync(path.join(web, 'index.json'), JSON.stringify({ projects: entries }));
    fs.writeFileSync(s.exportConfigFile, JSON.stringify({ projects: entries }));
    fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
    fs.writeFileSync(path.join(root, 'reports', 'delete.json'), JSON.stringify({ product_id: id }));
    fs.writeFileSync(path.join(root, 'reports', 'keep.json'), JSON.stringify({ product_id: 'keep-one' }));
    assert.equal((await s.call('DELETE', `/products/${id}`, undefined, { 'x-studio': '' })).status, 403);
    assert.deepEqual((await s.call('DELETE', `/products/${id}`)).body, { id, deleted: true });
    for (const file of [product, path.join(web, 'projects', id), path.join(root, 'reports', 'delete.json')]) assert.equal(fs.existsSync(file), false);
    for (const file of [s.exportConfigFile, path.join(web, 'index.json')]) assert.deepEqual(JSON.parse(fs.readFileSync(file)).projects, [entries[1]]);
    assert.equal(fs.existsSync(path.join(root, 'reports', 'keep.json')), true);
    assert.equal(fs.existsSync(path.join(web, 'projects', 'keep-one')), true);
    assert.deepEqual((await s.call('GET', '/products')).body.products.map(p => p.id), ['keep-one']);
    assert.equal((await s.call('GET', `/products/${id}`)).status, 404);
    assert.equal((await s.call('GET', `/products/${id}/files/images/main.png`)).status, 404);
    assert.equal((await s.call('POST', '/products', { id, ...formValues() })).body.job, null, '같은 제품ID로 다시 만들 때 삭제된 작업 기록이 나타나지 않음');
  } finally { s.close(); }
});

test('제품 삭제는 제작·예약·미확인 게시와 다른 프로세스의 게시 잠금 중에 거부해요', async () => {
  const s = await startServer({ igSchedule: false });
  try {
    const id = 'delete-busy';
    const route = `/products/${id}`;
    await s.call('POST', '/products', { id, ...formValues() });
    const dir = path.join(s.productsDir, id);
    const marker = path.join(dir, '.job.json');
    fs.writeFileSync(marker, '{}');
    assert.equal((await s.call('DELETE', route)).status, 409);
    fs.unlinkSync(marker);
    const stateFile = path.join(dir, 'output', 'instagram', 'ig-publish.json');
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    const writeState = (current, schedule) => fs.writeFileSync(stateFile, JSON.stringify({ current, schedule, published: [], history: [] }));
    for (const [current, schedule] of [[null, { state: 'scheduled' }], [{ state: 'publishing' }, null], [{ state: 'unknown' }, null]]) {
      writeState(current, schedule);
      assert.equal((await s.call('DELETE', route)).status, 409);
      assert.equal(fs.existsSync(dir), true);
    }
    writeState(null, null);
    const release = require('../scripts/lib/ig-publish-lock').createPublishLock(s.productsDir).acquire({ id, operation: 'publish' });
    try { assert.equal((await s.call('DELETE', route)).status, 409); } finally { release(); }
    assert.equal((await s.call('DELETE', route)).status, 200);
  } finally { s.close(); }
});

test('제품 삭제 전에 내보내기 목록을 읽지 못하면 원본 폴더를 보존해요', async () => {
  const s = await startServer();
  try {
    const id = 'delete-failed';
    await s.call('POST', '/products', { id, ...formValues() });
    fs.writeFileSync(s.exportConfigFile, '{');
    assert.equal((await s.call('DELETE', `/products/${id}`)).status, 500);
    assert.equal(fs.existsSync(path.join(s.productsDir, id, 'input.md')), true);
  } finally { s.close(); }
});

test('웹 제작 중이거나 대기열에 있는 제품은 삭제할 수 없어요', async () => {
  let finish;
  const gate = new Promise(resolve => { finish = resolve; });
  const s = await startServer({ runJob: async () => { await gate; return { ok: false }; } });
  try {
    for (const id of ['delete-running', 'delete-queued']) {
      assert.equal((await s.call('POST', '/products', { id, ...formValues() })).status, 201);
      assert.equal((await s.call('POST', `/products/${id}/jobs`, { kind: 'plan' })).status, 202);
    }
    for (const id of ['delete-running', 'delete-queued']) {
      assert.equal((await s.call('DELETE', `/products/${id}`)).status, 409);
      assert.equal(fs.existsSync(path.join(s.productsDir, id, 'input.md')), true);
    }
    finish();
    await s.waitIdle();
    assert.equal((await s.call('DELETE', '/products/delete-running')).status, 200);
    assert.equal((await s.call('DELETE', '/products/delete-queued')).status, 200);
  } finally { finish(); s.close(); }
});

test('입력 저장: Mac 한글 이미지 이름(자모를 푼 NFD)도 완성형 이름으로 저장해요 (#132)', async () => {
  const s = await startServer();
  try {
    const v = formValues();
    const nfd = '제품사진.png'.normalize('NFD');
    v.images[0].file = nfd;
    const r = await s.call('POST', '/products', { id: 'nfd-name', ...v });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.deepEqual(r.body.input.images.map((i) => i.file), ['제품사진.png']);
    assert.ok(fs.readdirSync(path.join(s.productsDir, 'nfd-name', 'images')).includes('제품사진.png'));
    assert.deepEqual(r.body.check.errors, []);
  } finally {
    s.close();
  }
});

test('오피스 PDF 자동 제작은 구성안·카드 PNG까지 이어지고 최종 승인은 기다려요', async () => {
  const s = await startServer();
  try {
    const id = 'office-pdf-test';
    const result = await s.call('POST', '/products', { id, ...formValues(), office_preview: true });
    assert.equal(result.status, 201);
    assert.deepEqual(result.body.office_preview, { pdf: true, notice: null });
    await s.waitIdle();
    const { body } = await s.call('GET', `/products/${id}`);
    assert.equal(body.stage, 'copy', JSON.stringify({ job: body.job?.error_code, check: body.check, validation: body.validation, preview: body.office_preview }));
    assert.equal(body.pngs.length, 5);
    assert.equal(body.events.find((event) => event.event === 'plan_approved')?.approved_by, 'automation');
    assert.equal(body.events.some((event) => event.event === 'final_approved'), false);
    assert.equal(body.actions.can_export, false);
  } finally {
    s.close();
  }
});

test('오피스는 사용법과 사진 없는 PDF도 원문만으로 5장을 만들어요', async () => {
  const s = await startServer({ sparsePdf: true });
  try {
    const fields = formValues();
    delete fields.values['사용 방법'];
    fields.images = [];
    const id = 'office-pdf-sparse';
    const { body: started } = await s.call('POST', '/products', { id, ...fields, office_preview: true });
    assert.equal(started.office_preview.notice, null);
    await s.waitIdle();
    const { body: result } = await s.call('GET', `/products/${id}`);
    assert.equal(result.stage, 'copy', JSON.stringify({ job: result.job?.error_code, validation: result.validation, preview: result.office_preview }));
    assert.equal(result.pngs.length, 5);
    assert.deepEqual(result.cards.analysis.usage, []);
    assert.ok(result.cards.cards.every((card) => card.role !== 'usage' && !card.image));
    assert.equal(result.office_preview.notice, null);

    const { body: manual } = await s.call('POST', '/products', { id: 'manual-sparse', ...fields });
    assert.ok(manual.check.errors.some((error) => error.where.includes('사용 방법')));
    assert.equal(manual.actions.can_plan, false);
  } finally {
    s.close();
  }
});

test('오피스는 주의 표현을 자동으로 한 번 수정한 뒤 카드 이미지를 공개 대기 상태에 둬요', async () => {
  const s = await startServer();
  const previous = process.env.FAKE_CLAUDE_SCENARIO;
  process.env.FAKE_CLAUDE_SCENARIO = 'office-caution';
  try {
    const id = 'office-pdf-caution';
    await s.call('POST', '/products', { id, ...formValues(), office_preview: true });
    await s.waitIdle();
    const { body } = await s.call('GET', `/products/${id}`);
    assert.equal(body.office_preview.notice, null);
    assert.equal(body.stage, 'copy');
    assert.equal(body.pngs.length, 5);
    assert.equal(body.events.filter((event) => event.event === 'revision_requested').length, 1);
    assert.deepEqual(body.validation.cautions, []);
    assert.equal(body.actions.can_export, false);
  } finally {
    if (previous === undefined) delete process.env.FAKE_CLAUDE_SCENARIO;
    else process.env.FAKE_CLAUDE_SCENARIO = previous;
    s.close();
  }
});

test('오피스 PDF 추출은 특징·사용법의 기획을 세 개씩 만들고, 사용법이 없으면 확인된 특징으로 대체해요', async () => {
  const calls = [];
  const s = await startServer({ extractFn: ({ officePdf }) => {
    calls.push(officePdf);
    return { values: { 제품명: '테스트', '주요 특징': ['청록색 용기'], '사용 방법': calls.length === 1 ? '' : '손에 덜어요.' }, warnings: [], missing: [], files: [] };
  } });
  try {
    const empty = await s.call('POST', '/extract', { office_pdf: true });
    assert.equal(empty.body.office_ideas.features.length, 3);
    assert.equal(empty.body.office_ideas.usage.length, 3);
    assert.equal(empty.body.office_ideas.usage_missing, true);
    assert.ok(empty.body.office_ideas.usage.every(({ evidence }) => evidence === '청록색 용기'));
    const present = await s.call('POST', '/extract', { office_pdf: true });
    assert.equal(present.body.office_ideas.usage_missing, false);
    assert.ok(present.body.office_ideas.usage.every(({ evidence }) => evidence === '손에 덜어요.'));
    assert.deepEqual(calls, [true, true]);
  } finally {
    s.close();
  }
});

test('오피스 PDF는 불충분한 입력으로 멈췄다가 같은 제품에서 수정하고 자동 제작을 이어가요', async () => {
  const s = await startServer();
  const id = 'office-resume-pdf';
  const fields = formValues();
  try {
    const paused = await s.call('POST', '/products', { id, ...fields, values: { ...fields.values, '주요 특징': [] }, office_preview: true });
    assert.equal(paused.body.stage, 'input');
    assert.ok(paused.body.office_attention);
    assert.equal(paused.body.actions.can_edit_input, true);
    const started = await s.call('POST', `/products/${id}/office-resume`, fields);
    assert.equal(started.status, 202);
    assert.equal(started.body.office_preview.notice, null);
    await s.waitIdle();
    const { body: complete } = await s.call('GET', `/products/${id}`);
    assert.equal(complete.png_count, 5);
    assert.equal(complete.office_attention, undefined);
    assert.equal(complete.actions.can_approve_final, true);
    assert.equal((await s.call('POST', `/products/${id}/office-resume`, {})).status, 409);
  } finally {
    s.close();
  }
});

test('GPT 디자인 일부 완료를 최종 승인으로 넘기지 않고 멈춘 상태를 남겨요', async () => {
  const s = await startServer({ aiAuto: true, aiCardFn: async () => ({ ok: true }) });
  const id = 'office-stop-design';
  try {
    await s.call('POST', '/products', { id, ...formValues(), office_preview: true });
    await s.waitIdle();
    const { body: result } = await s.call('GET', `/products/${id}`);
    assert.equal(result.png_count, 5);
    assert.match(result.office_attention, /GPT 카드 디자인/);
    assert.equal(result.actions.can_approve_final, false);
    assert.equal((await s.call('POST', `/products/${id}/approve`, { stage: 'final' })).status, 409);
  } finally {
    s.close();
  }
});

test('웹 제작 흐름: 입력 → 구성안 → 수정 요청 → 승인·문구 → 카드 수정 → 최종 승인 → 내보내기', async () => {
  const s = await startServer();
  try {
    const status = await s.call('GET', '/status');
    assert.equal(status.status, 200);
    assert.equal(status.body.claude.installed, true);
    assert.ok(status.body.form.groups.length === 2 && status.body.revision_types.some((t) => t.code === 'LEN'));

    // 새 제작
    let r = await s.call('POST', '/products', { id: 'toneup-web', ...formValues() });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.deepEqual(r.body.check.errors, []);
    assert.equal(r.body.stage, 'input');
    assert.equal(r.body.actions.can_plan, true);
    assert.equal(r.body.input.values['제품명'], '데일리 글로우 톤업 선크림');
    assert.ok(fs.existsSync(path.join(s.productsDir, 'toneup-web', 'images', 'main.png')));

    // 구성안
    r = await s.call('POST', '/products/toneup-web/jobs', { kind: 'plan' });
    assert.equal(r.status, 202);
    assert.equal((await s.call('POST', '/products/toneup-web/jobs', { kind: 'plan' })).status, 409, '작업은 한 번에 하나');
    let job = await s.waitJob();
    assert.equal(job.ok, true, JSON.stringify(job));
    r = await s.call('GET', '/products/toneup-web');
    assert.equal(r.body.stage, 'plan');
    assert.equal(r.body.actions.can_approve_plan, true);
    assert.equal(r.body.actions.can_copy, false);
    assert.equal(r.body.actions.can_edit_input, false);

    // 구성안 수정 요청 → 수정 작업
    assert.equal((await s.call('POST', '/products/toneup-web/revisions', { stage: 'plan', types: [], memo: 'x' })).status, 400, '유형 필수');
    r = await s.call('POST', '/products/toneup-web/revisions', { stage: 'plan', types: ['ORDER'], memo: '1번 카드 담을 내용을 더 분명하게' });
    assert.equal(r.status, 202);
    job = await s.waitJob();
    assert.equal(job.ok, true, JSON.stringify(job));
    assert.equal(job.kind, 'revise');

    // 승인 → 문구·출력 자동 시작
    r = await s.call('POST', '/products/toneup-web/approve', { stage: 'plan' });
    assert.equal(r.status, 200);
    job = await s.waitJob();
    assert.equal(job.kind, 'copy');
    assert.equal(job.ok, true, JSON.stringify(job));
    r = await s.call('GET', '/products/toneup-web');
    assert.equal(r.body.stage, 'copy');
    assert.equal(r.body.pngs.length, 5);
    assert.equal(r.body.actions.can_approve_final, true);
    const png = await s.call('GET', '/products/toneup-web/files/png/card-01.png');
    assert.equal(png.status, 200);
    assert.ok(png.body.byteLength > 1000);

    // 카드 수정 요청 (3번 카드)
    r = await s.call('POST', '/products/toneup-web/revisions', { stage: 'final', cards: [3, 99], types: ['LEN'], memo: '3번 제목 짧게' });
    assert.equal(r.status, 202);
    job = await s.waitJob();
    assert.equal(job.ok, true, JSON.stringify(job));
    assert.deepEqual(job.revision.cards, [3], '없는 카드 번호는 빠짐');

    // 최종 승인 → 내보내기
    assert.equal((await s.call('POST', '/products/toneup-web/export')).status, 409, '승인 전에는 내보낼 수 없음');
    r = await s.call('POST', '/products/toneup-web/approve', { stage: 'final' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.stage, 'approved');
    assert.equal(r.body.actions.can_export, true);
    r = await s.call('POST', '/products/toneup-web/export');
    assert.equal(r.status, 200);
    assert.deepEqual(s.exported, ['toneup-web']);
    assert.ok(JSON.parse(fs.readFileSync(s.exportConfigFile, 'utf8')).projects.some((p) => p.id === 'toneup-web' && p.kind === 'production'));

    // 기록: 사람 승인으로 남음
    const events = r.body.product.events;
    const names = events.map((e) => e.event);
    for (const e of ['input_submitted', 'job_started', 'job_finished', 'validate_result', 'revision_requested', 'plan_approved', 'final_approved']) assert.ok(names.includes(e), e);
    assert.ok(events.filter((e) => e.event.endsWith('_approved')).every((e) => e.approved_by === 'human'));
    assert.equal(r.body.product.timeline.complete, true);

    // 목록
    const list = await s.call('GET', '/products');
    assert.deepEqual(list.body.products.map((p) => [p.id, p.stage]), [['toneup-web', 'approved']]);
    // 목록 화면용 대표 카드·카드 수·마지막 작업 결과 (읽기 전용 요약)
    const item = list.body.products[0];
    assert.equal(item.thumb.file, 'card-01.png');
    assert.ok(item.thumb.v > 0);
    assert.equal(item.png_count, 5);
    assert.equal(item.card_count, 5);
    assert.equal(item.last_job.ok, true);
    assert.equal(item.last_job.kind, 'revise');
  } finally {
    s.close();
  }
});

test('입력 확인 오류가 있으면 구성안 작업을 시작하지 않고, 입력을 고치면 시작할 수 있다', async () => {
  const s = await startServer();
  try {
    const body = formValues();
    delete body.values['사용 방법'];
    let r = await s.call('POST', '/products', { id: 'missing-usage', ...body });
    assert.equal(r.status, 201);
    assert.ok(r.body.check.errors.some((e) => e.code === 'INPUT_MISSING' && e.where === '## 사용 방법'));
    assert.equal(r.body.actions.can_plan, false);
    assert.equal((await s.call('POST', '/products/missing-usage/jobs', { kind: 'plan' })).status, 409);

    const fixed = formValues();
    delete fixed.images[0].data; // 이미 올린 이미지는 다시 보내지 않아도 됨
    r = await s.call('PUT', '/products/missing-usage/input', fixed);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body.check.errors, []);
    assert.equal(r.body.actions.can_plan, true);
  } finally {
    s.close();
  }
});

test('보안: 다른 호스트·헤더 없는 쓰기·잘못된 ID·파일명·이미지는 거부한다', async () => {
  const s = await startServer();
  try {
    assert.equal(await s.rawStatus('evil.example.com'), 403, '다른 호스트 이름(DNS 리바인딩)');
    assert.equal(await s.rawStatus('localhost:5173'), 200);
    assert.equal((await s.call('POST', '/products', { id: 'x' }, { 'x-studio': '' })).status, 403, 'X-Studio 헤더 필요');
    assert.equal((await s.call('POST', '/products', { id: 'ok-id', ...formValues() }, { origin: 'https://evil.example.com' })).status, 403, '다른 사이트');
    assert.equal((await s.call('POST', '/products', { id: '../etc', ...formValues() })).status, 400);
    assert.equal((await s.call('POST', '/products', { id: 'Upper', ...formValues() })).status, 400);
    const badName = formValues();
    badName.images[0].file = '../../evil.png';
    assert.equal((await s.call('POST', '/products', { id: 'bad-name', ...badName })).status, 400);
    assert.ok(!fs.existsSync(path.join(s.productsDir, 'bad-name')), '실패하면 폴더를 남기지 않음');
    const notImage = formValues();
    notImage.images[0].data = Buffer.from('<script>alert(1)</script>').toString('base64');
    assert.equal((await s.call('POST', '/products', { id: 'not-image', ...notImage })).status, 400);
    assert.equal((await s.call('GET', '/products/nope')).status, 404);
    assert.equal((await s.call('GET', '/products/../../etc/passwd')).status, 404);
  } finally {
    s.close();
  }
});

test('대기열: 한 제품 작업 중에 다른 제품 작업을 누르면 차례를 기다렸다가 자동으로 시작, 취소 가능, 수정 요청은 시작할 때 기록', async () => {
  process.env.FAKE_CLAUDE_DELAY_MS = '700';
  const s = await startServer();
  try {
    for (const id of ['queue-a', 'queue-b', 'queue-c']) assert.equal((await s.call('POST', '/products', { id, ...formValues() })).status, 201);

    // A 시작 → B는 대기 1번째, C는 대기 2번째
    let r = await s.call('POST', '/products/queue-a/jobs', { kind: 'plan' });
    assert.equal(r.body.job.status, 'running');
    r = await s.call('GET', '/products/queue-b');
    assert.equal(r.body.actions.can_plan, true, '다른 제품이 돌아도 누를 수 있음');
    assert.equal(r.body.actions.wait_ahead, 1);
    r = await s.call('POST', '/products/queue-b/jobs', { kind: 'plan' });
    assert.equal(r.status, 202);
    assert.equal(r.body.job.status, 'queued');
    assert.equal(r.body.job.position, 1);
    assert.equal(r.body.job.ahead.product_id, 'queue-a');
    assert.equal((await s.call('POST', '/products/queue-b/jobs', { kind: 'plan' })).status, 409, '같은 제품은 한 번만');
    r = await s.call('POST', '/products/queue-c/jobs', { kind: 'plan' });
    assert.equal(r.body.job.position, 2);

    r = await s.call('GET', '/jobs');
    assert.equal(r.body.running.product_id, 'queue-a');
    assert.equal(r.body.running.name, '데일리 글로우 톤업 선크림');
    assert.deepEqual(r.body.queue.map((q) => [q.product_id, q.position]), [['queue-b', 1], ['queue-c', 2]]);
    r = await s.call('GET', '/products');
    const byId = Object.fromEntries(r.body.products.map((p) => [p.id, p]));
    assert.equal(byId['queue-a'].running, true);
    assert.equal(byId['queue-c'].queued, true);
    assert.equal(byId['queue-c'].queue_position, 2);
    r = await s.call('GET', '/products/queue-c');
    assert.equal(r.body.job.status, 'queued');
    assert.equal(r.body.actions.job_state, 'queued');
    assert.equal(r.body.actions.can_edit_input, false, '대기 중에는 입력을 고칠 수 없음');

    // C 취소 → 대기에서 빠지고 다시 시작할 수 있음
    assert.equal((await s.call('DELETE', '/products/queue-c/queue')).status, 200);
    assert.equal((await s.call('DELETE', '/products/queue-c/queue')).status, 409);
    r = await s.call('GET', '/products/queue-c');
    assert.equal(r.body.actions.job_state, null);
    assert.equal(r.body.actions.can_plan, true);

    // A가 끝나면 B가 자동으로 시작해서 끝남
    await s.waitIdle();
    for (const id of ['queue-a', 'queue-b']) {
      r = await s.call('GET', `/products/${id}`);
      assert.equal(r.body.stage, 'plan', id);
      assert.equal(r.body.job.ok, true, `${id} ${JSON.stringify(r.body.job)}`);
    }
    assert.equal((await s.call('GET', '/products/queue-c')).body.stage, 'input', '취소한 제품은 그대로');

    // 수정 요청이 대기 중이면 아직 기록하지 않고, 취소하면 기록이 남지 않음
    assert.equal((await s.call('POST', '/products/queue-a/revisions', { stage: 'plan', types: ['ORDER'], memo: '순서 바꿔 줘요' })).body.job.status, 'running');
    r = await s.call('POST', '/products/queue-b/revisions', { stage: 'plan', types: ['LEN'], memo: '취소할 요청' });
    assert.equal(r.body.job.status, 'queued');
    const revs = async (id) => (await s.call('GET', `/products/${id}`)).body.events.filter((e) => e.event === 'revision_requested').length;
    assert.equal(await revs('queue-b'), 0);
    await s.call('DELETE', '/products/queue-b/queue');
    r = await s.call('POST', '/products/queue-b/revisions', { stage: 'plan', types: ['LEN'], memo: '실제 요청' });
    assert.equal(r.body.job.status, 'queued');
    await s.waitIdle();
    const events = (await s.call('GET', '/products/queue-b')).body.events;
    const rev = events.filter((e) => e.event === 'revision_requested');
    assert.deepEqual(rev.map((e) => e.memo), ['실제 요청']);
    const started = events.filter((e) => e.event === 'job_started' && e.kind === 'revise');
    assert.ok(started.length === 1 && rev[0].ts <= started[0].ts, '수정 요청 기록 → 작업 시작 순서');
  } finally {
    delete process.env.FAKE_CLAUDE_DELAY_MS;
    s.close();
  }
});

test('인물 사진: 작업실에서 올리고, 사용 상태를 바꾸고, 지워요 (배포 서버에 SSH 없이 넣기)', async () => {
  const s = await startServer();
  try {
    const png = fs.readFileSync(path.join(PNG_DIR, fs.readdirSync(PNG_DIR).find((f) => f.endsWith('.png'))));
    assert.deepEqual((await s.call('GET', '/people')).body.people, []);
    assert.equal(process.env.CARDNEWS_PEOPLE_DIR, s.peopleDir, '작업 폴더의 claude -p·출력도 같은 폴더를 써요');

    const up = await s.call('POST', '/people', { name: '모델 사진 1.png', data: `data:image/png;base64,${png.toString('base64')}` });
    assert.equal(up.status, 201);
    assert.equal(up.body.person.file, '모델-사진-1.png', '공백·특수문자는 -로');
    assert.equal(up.body.person.usage, '가능');
    assert.match(up.body.person.source, /작업실에서 올림/);
    const again = await s.call('POST', '/people', { name: '모델 사진 1.png', data: png.toString('base64') });
    assert.equal(again.body.person.file, '모델-사진-1-2.png', '같은 이름은 덮어쓰지 않아요');

    const img = await s.call('GET', '/people/files/' + encodeURIComponent('모델-사진-1.png'));
    assert.equal(img.status, 200);
    assert.equal(Buffer.from(img.body).length, png.length);

    const put = await s.call('PUT', '/people/' + encodeURIComponent('모델-사진-1-2.png'), { usage: '불가' });
    assert.equal(put.status, 200);
    assert.equal(put.body.people.find((p) => p.file === '모델-사진-1-2.png').usage, '불가');
    assert.equal((await s.call('PUT', '/people/' + encodeURIComponent('모델-사진-1.png'), { usage: '아무거나' })).status, 400);
    const { listPeople } = require('../scripts/lib/people');
    assert.deepEqual(listPeople(s.peopleDir).map((p) => p.file), ['모델-사진-1.png'], "'불가'는 카드에 쓰지 않아요");

    const del = await s.call('DELETE', '/people/' + encodeURIComponent('모델-사진-1-2.png'));
    assert.equal(del.status, 200);
    assert.deepEqual(del.body.people.map((p) => p.file), ['모델-사진-1.png']);
    assert.ok(!fs.existsSync(path.join(s.peopleDir, '모델-사진-1-2.png')));
    const manifest = JSON.parse(fs.readFileSync(path.join(s.peopleDir, 'people.json'), 'utf8'));
    assert.deepEqual(manifest.map((m) => m.file), ['모델-사진-1.png'], '목록에서도 빠져요');

    // 보안: 그림이 아닌 파일·경로 넘기기·헤더 없는 쓰기는 거부
    assert.equal((await s.call('POST', '/people', { name: 'x.png', data: Buffer.from('<svg onload=alert(1)>').toString('base64') })).status, 400);
    assert.equal((await s.call('POST', '/people', { name: 'x.png', data: '' })).status, 400);
    assert.equal((await s.call('DELETE', '/people/' + encodeURIComponent('../products.png'))).status, 404);
    assert.equal((await s.call('GET', '/people/files/' + encodeURIComponent('../people.json'))).status, 404);
    assert.equal((await s.call('DELETE', '/people/' + encodeURIComponent('모델-사진-1.png'), null, { 'x-studio': '' })).status, 403);
    assert.ok(fs.existsSync(path.join(s.peopleDir, '모델-사진-1.png')));
  } finally {
    s.close();
  }
});
