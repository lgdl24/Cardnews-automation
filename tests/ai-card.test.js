// AI 디자인 카드(scripts/ai-card.js): 요청문에 승인 문구가 그대로 들어가고, 제품 잠금 점수가 어긋남을 잡는지 (브라우저·Codex 없이)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
// 이 PC에 닥터멜락신 참고 폴더(~/cardnews-refs/drmelaxin)가 있어도 기존 동작(첫·마지막 장)으로 시험. 참고 5장은 아래 따로 확인
process.env.AI_STYLE_REFS = 'off';
const { buildPrompt, buildOfficePrompt, buildStylePrompt, productMood, materialSources, styleRefOf, movedOk, productBox, lockScore, generatedPath, defaultCodexBin, LOCK } = require('../scripts/ai-card');
const { styleRefsDir, brandSeries } = require('../scripts/lib/style-refs');
const { materialPages, writeMaterialPages } = require('../scripts/lib/product-material');

test('닥터멜락신 참고: 폴더가 있고 묶음이 실무거나 미정이면 5장, 입력 무드·브랜드 URL이면 아님', () => {
  const refs = fs.mkdtempSync(path.join(os.tmpdir(), 'refs-'));
  fs.writeFileSync(path.join(refs, 'office-3.png'), 'x');
  const env = { AI_STYLE_REFS: refs };
  assert.equal(styleRefsDir({ AI_STYLE_REFS: 'off' }), null);
  assert.equal(styleRefsDir(env), refs);
  assert.equal(styleRefOf('office-3', refs), path.join(refs, 'office-3.png'), '폴더의 kind 이름 파일이 먼저');
  assert.equal(styleRefOf('office-4', refs), null);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prod-'));
  const input = (cond) => fs.writeFileSync(path.join(dir, 'input.md'), `# 제품 정보\n\n## 제품명\n시험\n\n# 제작 조건\n\n${cond}`);
  const cards = (design) => fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify({ stage: 'copy', ...(design ? { design: { id: design, selected_by: 'claude', reason: '시험' } } : {}), cards: [] }));
  input(''); cards('실무');
  assert.equal(brandSeries(dir, env), true, '실무 묶음');
  cards(null);
  assert.equal(brandSeries(dir, env), true, '묶음 미정(기본)');
  assert.equal(brandSeries(dir, { AI_STYLE_REFS: 'off' }), false, '참고 폴더 없음');
  cards('프리미엄');
  assert.equal(brandSeries(dir, env), false, '사람이 다른 묶음을 고름');
  input('## 브랜드 URL\nhttps://example.com\n'); cards(null);
  assert.equal(brandSeries(dir, env), false, '브랜드 URL은 브랜드 무드');
});

test('참고 이미지 기본 폴더: 5장 세트 판단(brandSeries)과 같은 폴더 규칙으로 찾음', () => {
  const refs = fs.mkdtempSync(path.join(os.tmpdir(), 'refs-default-'));
  fs.writeFileSync(path.join(refs, 'reel-DfzDROCPWGT.png'), 'x');
  const previous = process.env.AI_STYLE_REFS;
  try {
    process.env.AI_STYLE_REFS = refs;
    assert.equal(styleRefOf('office-1'), path.join(refs, 'reel-DfzDROCPWGT.png'), '폴더를 따로 넘기지 않아도 찾음');
    process.env.AI_STYLE_REFS = 'off';
    assert.equal(styleRefOf('office-1'), null, "'off'면 끔");
    delete process.env.AI_STYLE_REFS;
    const dir = styleRefsDir();
    const expected = dir && fs.existsSync(path.join(dir, 'reel-DfzDROCPWGT.png')) ? path.join(dir, 'reel-DfzDROCPWGT.png') : null;
    assert.equal(styleRefOf('office-1'), expected, '환경변수가 없으면 기본 폴더(~/cardnews-refs/drmelaxin)');
  } finally {
    process.env.AI_STYLE_REFS = previous;
  }
});

test('닥터멜락신 참고 요청문: 첨부 순서·꽉 찬 실사 장면·승인 문구만', () => {
  const p = buildStylePrompt('office-2', { title: '보라빛으로\n화사하게' }, true, true);
  assert.match(p, /Attachment 1 is the locked product photo\. Attachment 2 is the brand style reference\. Attachment 3 is the cover/);
  assert.match(p, /never look like an empty white page/);
  assert.match(p, /Do not copy its words, product, logo, people, props or colors/);
  assert.match(p, /do not use bubbles, spheres or beads unless/);
  assert.match(p, /headline \(2 lines\):\n {4}보라빛으로\n {4}화사하게/);
  assert.doesNotMatch(buildStylePrompt('office-3', { title: 'a' }, false, false), /Attachment 2|locked product/);
  assert.match(buildOfficePrompt('office-3', { title: 'a' }, false, false, true), /brand style reference/);
  assert.doesNotMatch(buildOfficePrompt('office-3', { title: 'a' }, false, false, false), /brand style reference/);
});

test('제품 무드: 입력의 카테고리·설명·특징·제품 사진 설명으로 장면을 고르게 함', () => {
  const input = {
    info: { 제품명: '시험 클렌징 오일', 카테고리: '클렌징', '제품 설명': '카모마일 오일이 메이크업을 녹여요', '주요 특징': '- 물에 닿으면 유화' },
    images: [{ file: 'a.jpg', desc: '투명 병 오일', kind: '제품' }, { file: 'b.jpg', desc: '모델 사진', kind: '분위기' }],
  };
  const mood = productMood(input);
  assert.match(mood, /- product: 시험 클렌징 오일/);
  assert.match(mood, /- category: 클렌징/);
  assert.match(mood, /- key selling point: 물에 닿으면 유화/, '주요 특징 첫 줄이 핵심 소구점');
  const cover = buildStylePrompt('office-1', { title: 'a' }, true, false, mood);
  assert.match(cover, /Art direction: decide it fresh for this product/);
  assert.doesNotMatch(cover, /morning → |shower → /, '단어별 고정 장면 대응표 없음');
  assert.match(cover, /Everyday props \(a towel, a basin, a mirror, a shelf\) are not a default: use one only when it genuinely belongs/, '생활 소품은 기본값이 아니라 어울릴 때만');
  const second = buildStylePrompt('office-2', { title: 'a' }, true, true, mood);
  assert.match(second, /Use the cover of this series only for its palette/);
  assert.match(second, /Do not repeat its composition, set, camera distance or text position/, '장마다 다른 형식');
  assert.match(second, /Format: color field\. .*as strong as the product material itself uses it/, '색 세기는 제품 자료를 따름');
  assert.match(buildStylePrompt('office-4', { title: 'a' }, false, true, mood), /Format: steps on formula\. .*No panels or boxes/);
  const proof = buildStylePrompt('office-3', { title: 'a' }, false, true, mood);
  assert.match(proof, /Format: split frame/);
  assert.match(proof, /Picture and words must tell the same thing/, '사진이 그 장 문구를 보여 줌');
  assert.match(proof, /A callout line must point at the very thing its label names/);
  assert.match(proof, /built on a contrast or a pair .* both sides must be visible/, '대비 제목은 양쪽 다 보여 줌');
  assert.match(proof, /names a part of the package .* sharp macro copied from the product photo/);
  assert.doesNotMatch(buildStylePrompt('office-2', { title: 'a' }, true, true, mood), /Art direction: decide/, '2~5장은 표지를 따름');
  assert.match(mood, /- key facts: - 물에 닿으면 유화/);
  assert.match(mood, /- product photo: 투명 병 오일/);
  assert.doesNotMatch(mood, /모델 사진/);
  assert.equal(productMood(null), '');
  const p = buildOfficePrompt('office-3', { title: 'a' }, false, false, true, mood);
  assert.match(p, /Product mood[^\n]*\n- product: 시험 클렌징 오일/);
  assert.match(buildStylePrompt('office-3', { title: 'a' }, false, false), /not given: read the mood from the product photo/);
});

test('제품 자료판: PDF 페이지 저장·읽기, 요청문은 자료판이 무드·브랜드 참고는 문법만', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mat-'));
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
  writeMaterialPages(dir, [jpg, jpg]);
  assert.deepEqual(materialPages(dir).map((f) => path.basename(f)), ['page-01.jpg', 'page-02.jpg']);
  writeMaterialPages(dir, [jpg]);
  assert.equal(materialPages(dir).length, 1, '새로 받으면 이전 페이지를 바꿈');
  assert.throws(() => writeMaterialPages(dir, [Buffer.from('nope').toString('base64')]), /PNG·JPG/);
  assert.throws(() => writeMaterialPages(dir, [jpg, jpg, jpg, jpg]), /3장까지/);
  writeMaterialPages(dir, []);
  assert.deepEqual(materialPages(dir), []);

  fs.mkdirSync(path.join(dir, 'images'));
  fs.writeFileSync(path.join(dir, 'images', 'main.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  writeMaterialPages(dir, [jpg]);
  const srcs = materialSources(dir, 'main.png');
  assert.equal(srcs.length, 2);
  assert.match(srcs[0], /^data:image\/png;base64,/);
  assert.match(srcs[1], /^data:image\/jpeg;base64,/);
  assert.deepEqual(materialSources(fs.mkdtempSync(path.join(os.tmpdir(), 'none-')), null), []);

  const p = buildStylePrompt('office-1', { title: 'a' }, true, false, '', true);
  assert.match(p, /Attachment 1 is the locked product photo\. Attachment 2 is the product material board[^.]*\. Attachment 3 is the brand style reference\./);
  assert.match(p, /product material board decides the mood/);
  assert.match(p, /gives only the card-news grammar, not the mood/);
  assert.match(p, /palette from the product material board/);
  assert.doesNotMatch(buildStylePrompt('office-1', { title: 'a' }, true, false), /material board/);
});

test('옮겨진 제품: 모양·색이 같고 검사 범위 안쪽 이동이면 허용, 가장자리·색 차이는 거절', () => {
  assert.equal(movedOk({ diff: 7.4, shift: [-8, -2] }), true);
  assert.equal(movedOk({ diff: 7.4, shift: [-12, -LOCK.search] }), false, '검사 범위 끝이면 더 멀리 갔을 수 있음');
  assert.equal(movedOk({ diff: LOCK.maxDiff + 1, shift: [0, 0] }), false);
});

test('요청문: cards.json 문구를 그대로(줄 나눔 유지) 넣고, 제품 잠금·스크립트 금지 문장이 있음', () => {
  const p = buildPrompt('cover', { badge: 'SPF50+', title: '노란 톤은 잡고\n화사한 쿨톤으로', subtitle: '3중 기능성 워터풀 톤업 선크림(퍼플)' });
  assert.match(p, /- small rounded badge: SPF50\+/);
  assert.match(p, /headline \(2 lines\):\n {4}노란 톤은 잡고\n {4}화사한 쿨톤으로/);
  assert.match(p, /- subtitle: 3중 기능성 워터풀 톤업 선크림\(퍼플\)/);
  assert.match(p, /THE PRODUCT IS LOCKED/);
  assert.match(p, /Do not write or run any code or scripts/);
  assert.match(p, /no doctors, pharmacists or experts, no white coats/, '가상 전문가 이미지 금지 (개정 화장품법 제13조①4)');
  const c = buildPrompt('closing', { title: '매일 부담 없이', subtitle: '줄\n바꿈' });
  assert.doesNotMatch(c, /badge/);
  assert.match(c, /left 50% of the image/);
  assert.match(c, /- subtitle: 줄 바꿈/);
});

test('제품 상자: 세로로 긴 제품은 높이 기준, 넓적한 제품은 폭 기준으로 줄이고 바닥선은 같음', () => {
  const tall = productBox('cover', 200, 600);
  assert.equal(tall.h, 512);
  assert.equal(tall.y + tall.h, Math.round(1024 * 0.92));
  const wide = productBox('cover', 600, 400);
  assert.ok(wide.w <= Math.round(1024 * 0.52));
  assert.ok(wide.h < 512);
  const closing = productBox('closing', 200, 600);
  assert.ok(closing.x + closing.w / 2 > 1024 * 0.65, '마무리 카드는 제품이 오른쪽');
});

// 가짜 픽셀: 원본 제품(w×h, 줄무늬)과 AI 결과(주변 pad만큼 넓게)
function fixture({ shift = [0, 0], noise = 0 }) {
  const w = 20; const h = 30; const P = LOCK.search; const aw = w + 2 * P; const ah = h + 2 * P;
  const orig = new Uint8Array(w * h * 4);
  const color = (x, y) => [(x * 37 + y * 11) % 256, (x * 5 + y * 53) % 256, (x * 19 + y * 7) % 256];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) orig.set([...color(x, y), 255], (y * w + x) * 4);
  const ai = new Uint8Array(aw * ah * 4).fill(200);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const X = x + P + shift[0]; const Y = y + P + shift[1];
      ai.set(color(x, y).map((v) => Math.min(255, v + noise)).concat(255), (Y * aw + X) * 4);
    }
  }
  return { ai, aw, orig, mask: new Uint8Array(w * h).fill(1), w, h, pad: P };
}

test('제품 잠금 점수: 그대로면 유지, 크게 옮기거나 색을 바꾸면 어긋남', () => {
  assert.deepEqual(lockScore(fixture({})), { ok: true, diff: 0, shift: [0, 0] });
  assert.equal(lockScore(fixture({ shift: [2, 0] })).ok, true, '2px는 허용');
  const moved = lockScore(fixture({ shift: [12, -8] }));
  assert.equal(moved.ok, false);
  assert.deepEqual(moved.shift, [12, -8]);
  assert.equal(lockScore(fixture({ noise: 60 })).ok, false, '색이 바뀌면 어긋남');
});

test('codex 출력에서 AI 원본 이미지 경로를 찾고, 없으면 out.png', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-card-'));
  const gen = path.join(dir, 'generated_images', 'x', 'exec-1.png');
  fs.mkdirSync(path.dirname(gen), { recursive: true });
  fs.writeFileSync(gen, 'x');
  assert.equal(generatedPath(`copy '${gen}' ./out.png`, dir), gen);
  assert.equal(generatedPath('없음', dir), null);
  fs.writeFileSync(path.join(dir, 'out.png'), 'x');
  assert.equal(generatedPath('없음', dir), path.join(dir, 'out.png'));
});

test('경로도 out.png도 없으면 Codex 생성 이미지 폴더에서 이번 실행 이미지를 찾아요 (#140)', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-card-home-'));
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-card-cwd-'));
  const env = { HOME: home };
  const root = path.join(home, '.codex', 'generated_images');
  const old = path.join(root, 'old-session', 'exec-old.png');
  const sid = '01a20f02-a16a-7bd2-bf4c-681cf763658e';
  const mine = path.join(root, sid, 'exec-new.png');
  const other = path.join(root, 'other-session', 'exec-other.png');
  for (const file of [old, mine, other]) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'x');
  }
  const since = Date.now() - 1000;
  fs.utimesSync(old, new Date(since - 60_000), new Date(since - 60_000));
  fs.utimesSync(mine, new Date(since + 100), new Date(since + 100));
  fs.utimesSync(other, new Date(since + 500), new Date(since + 500));
  const blocked = 'The image was generated, but the workspace sandbox blocked saving it as `./out.png`.';
  // 세션 폴더를 알면 그 폴더만 (더 새 이미지가 다른 세션에 있어도)
  assert.equal(generatedPath(`session id: ${sid}\n${blocked}`, cwd, { since, env }), mine);
  // 세션을 모르면 시작 뒤에 생긴 가장 새 이미지, 시작 전 이미지는 무시
  assert.equal(generatedPath(blocked, cwd, { since, env }), other);
  assert.equal(generatedPath(blocked, cwd, { since: since + 1000, env }), null);
  // 시작 시각을 안 주면 예전처럼 폴더를 뒤지지 않아요
  assert.equal(generatedPath(blocked, cwd, { env }), null);
});

test('codex 실행 파일: CODEX_BIN 우선, Windows는 npm 설치 위치의 codex.js, 없으면 codex', () => {
  const js = path.win32.join('C:\\AppData', 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
  assert.equal(defaultCodexBin({ CODEX_BIN: 'my-codex', APPDATA: 'C:\\AppData' }, 'win32', () => true), 'my-codex');
  assert.equal(defaultCodexBin({ APPDATA: 'C:\\AppData' }, 'win32', (p) => p === js), js);
  assert.equal(defaultCodexBin({ APPDATA: 'C:\\AppData' }, 'win32', () => false), 'codex');
  assert.equal(defaultCodexBin({ APPDATA: 'C:\\AppData' }, 'darwin', () => true), 'codex');
});

// 작업실 API: AI 디자인 카드 시작(202) → 상태 → 결과 파일. 실제 Codex 대신 aiCardFn으로 결과를 흉내냄
test('작업실: AI 디자인 카드를 뒤에서 만들고 상태·결과 카드를 보여줌', async () => {
  const http = require('http');
  const { createStudio } = require('../scripts/lib/studio-api');
  const ROOT = path.join(__dirname, '..');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardnews-ai-'));
  const productsDir = path.join(dir, 'products');
  const id = 'ai-test';
  fs.mkdirSync(path.join(productsDir, id), { recursive: true });
  for (const f of ['input.md', 'cards.json']) fs.copyFileSync(path.join(ROOT, 'products', 'toneup-sunscreen-r1', f), path.join(productsDir, id, f));
  fs.writeFileSync(path.join(dir, 'export.json'), JSON.stringify({ out_dir: path.join(dir, 'web'), projects: [] }));
  const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a3d8b1a40000000049454e44ae426082', 'hex');
  let release;
  const calls = [];
  const studio = createStudio({
    productsDir,
    reportsDir: path.join(dir, 'reports'),
    exportConfigFile: path.join(dir, 'export.json'),
    webIndexFile: path.join(dir, 'web', 'index.json'),
    aiCardFn: (pid, { card, onLine }) => {
      calls.push([pid, card]);
      onLine('  1번 1차 생성 중… (보통 1~2분)');
      return new Promise((resolve) => {
        release = () => {
          const out = path.join(productsDir, pid, 'output', 'ai-card');
          fs.mkdirSync(out, { recursive: true });
          fs.writeFileSync(path.join(out, 'card-01.png'), PNG);
          fs.writeFileSync(path.join(out, 'ai-card.json'), JSON.stringify({ made_at: 'now', cards: [{ no: 1, kind: 'cover', ok: true, file: 'card-01.png', text_checked: false, tries: [{ try: 1, ok: true, diff: 5, shift: [0, 0] }] }] }));
          onLine('1번: 완료 → output/ai-card/card-01.png (시도 1번)');
          resolve({ ok: true });
        };
      });
    },
  });
  const server = http.createServer(async (req, res) => { if (!(await studio.handle(req, res))) { res.statusCode = 404; res.end(); } });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/api/studio`;
  const call = async (method, p, body) => {
    const res = await fetch(base + p, { method, headers: { 'x-studio': '1', 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const type = res.headers.get('content-type') || '';
    return { status: res.status, body: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
  try {
    let r = await call('GET', `/products/${id}`);
    assert.equal(r.body.actions.can_ai_card, true);
    assert.deepEqual(r.body.ai_card.cards, []);
    r = await call('POST', `/products/${id}/ai-card`, { card: 3 });
    assert.equal(r.status, 400, '가운데 카드는 안 됨');
    r = await call('POST', `/products/${id}/ai-card`, {});
    assert.equal(r.status, 202);
    assert.equal(r.body.ai_card.running, true);
    assert.equal(r.body.actions.can_ai_card, false);
    r = await call('POST', `/products/${id}/ai-card`, {});
    assert.equal(r.status, 409, '만드는 중에는 다시 못 누름');
    release();
    await new Promise((res) => setTimeout(res, 20));
    r = await call('GET', `/products/${id}`);
    assert.equal(r.body.ai_card.running, false);
    assert.equal(r.body.ai_card.run.ok, true);
    assert.match(r.body.ai_card.run.progress.at(-1), /완료/);
    assert.equal(r.body.ai_card.cards[0].file, 'card-01.png');
    assert.ok(r.body.ai_card.cards[0].v > 0);
    r = await call('GET', `/products/${id}/files/ai-card/card-01.png`);
    assert.equal(r.status, 200);
    r = await call('POST', `/products/${id}/ai-card`, { card: 1 });
    assert.equal(r.status, 202, '한 장만 다시 만들기');
    assert.deepEqual(calls, [[id, null], [id, 1]]);
    release();
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('최종 카드 반영: 문구가 그대로인 AI 카드만 output/png에 넣고 템플릿은 보관, 문구가 바뀌면 다시 만들 대상', () => {
  const { cardKey, staleTargets, applyAiCards, appliedNumbers } = require('../scripts/lib/ai-cards');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-apply-'));
  const png = path.join(dir, 'output', 'png');
  const ai = path.join(dir, 'output', 'ai-card');
  fs.mkdirSync(png, { recursive: true });
  fs.mkdirSync(ai, { recursive: true });
  const cards = [1, 2, 3].map((no) => ({ no, template: 'cover', image: 'a.png', copy: { title: `제목 ${no}` } }));
  for (const c of cards) fs.writeFileSync(path.join(png, `card-0${c.no}.png`), `template-${c.no}`);
  assert.deepEqual(staleTargets(dir, cards), [1, 3], '처음엔 첫·마지막 카드 모두 만들 대상');
  fs.writeFileSync(path.join(ai, 'card-01.png'), 'ai-1');
  fs.writeFileSync(path.join(ai, 'card-03.png'), 'ai-3');
  fs.writeFileSync(path.join(ai, 'ai-card.json'), JSON.stringify({ cards: [
    { no: 1, ok: true, file: 'card-01.png', key: cardKey(cards[0]) },
    { no: 3, ok: true, file: 'card-03.png', key: 'old-copy' },
  ] }));
  assert.deepEqual(staleTargets(dir, cards), [3], '3번은 문구가 바뀌어 다시 만들 대상');
  assert.deepEqual(applyAiCards(dir, cards), { applied: [1], stale: [3] });
  assert.equal(fs.readFileSync(path.join(png, 'card-01.png'), 'utf8'), 'ai-1');
  assert.equal(fs.readFileSync(path.join(ai, 'template-card-01.png'), 'utf8'), 'template-1');
  assert.equal(fs.readFileSync(path.join(png, 'card-03.png'), 'utf8'), 'template-3', '오래된 AI 카드는 안 넣음');
  assert.deepEqual(appliedNumbers(dir, cards), [1]);
  // 다시 출력(render)해서 템플릿으로 덮여도 다시 넣음, 두 번 넣어도 템플릿 보관본은 그대로
  fs.writeFileSync(path.join(png, 'card-01.png'), 'template-1b');
  applyAiCards(dir, cards);
  applyAiCards(dir, cards);
  assert.equal(fs.readFileSync(path.join(png, 'card-01.png'), 'utf8'), 'ai-1');
  assert.equal(fs.readFileSync(path.join(ai, 'template-card-01.png'), 'utf8'), 'template-1b');
});

test('오피스 2–4장은 표지의 색·글꼴을 공유하고 다른 구도를 사용해요', () => {
  const feature = buildOfficePrompt('office-2', { title: '은빛 위에 노란 포인트' }, true, true);
  const detail = buildOfficePrompt('office-3', { title: '모닝 세럼의 이름' }, false, true);
  assert.match(feature, /locked original product photo/);
  assert.match(feature, /reference cover only for the palette/);
  assert.match(feature, /headline right-aligned/);
  assert.match(feature, /은빛 위에 노란 포인트/);
  assert.match(detail, /abstract material or color study/);
  assert.match(detail, /Do not draw a bottle/);
});

test('브랜드 생성 지침: 참고 유무 모두 승인 문구·작은 키커·재질 방향을 유지하고 장별 구도를 달리한다', () => {
  const { buildStylePrompt } = require('../scripts/ai-card');
  const copy = { badge: '매일의 케어', title: '테스트\n크림', items: ['성분명\n원문 설명'] };
  for (const style of [false, true]) {
    const prompts = [1, 2, 3, 4, 5].map(n => buildOfficePrompt(`office-${n}`, copy, n < 3, n > 1, style));
    for (const p of prompts) {
      assert.match(p, /small unboxed kicker: 매일의 케어/);
      assert.match(p, /    테스트\n    크림/);
      assert.match(p, /text item: 성분명\n원문 설명/);
      assert.match(p, /Do not tint a cream or liquid/);
      assert.match(p, /Reference imagery supplies art direction only/);
      assert.doesNotMatch(p, /small rounded badge:/);
    }
  }
  assert.match(buildStylePrompt('office-1', copy, true, false), /locked product photo/);
  assert.match(buildStylePrompt('office-4', copy, false, true), /Do not draw the whole bottle, jar, tube or package/);
  assert.match(buildStylePrompt('office-5', copy, false, true), /only when they appear in the attached style reference/);
});

test('참고 이미지 신선도: 같은 내용의 경로 이동은 유지, 내용 교체·삭제는 해당 카드 재생성 대상', () => {
  const { cardKey, freshRecord } = require('../scripts/lib/ai-cards');
  const { styleRefOf } = require('../scripts/lib/ai-style-reference');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-style-key-'));
  const previous = process.env.AI_STYLE_REFS;
  try {
    const a = path.join(dir, 'refs-a'), b = path.join(dir, 'refs-b');
    fs.mkdirSync(a); fs.mkdirSync(b);
    fs.writeFileSync(path.join(a, 'office-1.png'), 'style-a');
    fs.writeFileSync(path.join(b, 'office-1.png'), 'style-a');
    const card = { no: 1, role: 'cover', template: 'cover', copy: { title: '제목' } };
    fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify({ cards: [card] }));
    fs.writeFileSync(path.join(dir, '.office-preview.json'), '{"pdf":true}');
    const out = path.join(dir, 'output', 'ai-card');
    fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'card-01.png'), 'generated');
    process.env.AI_STYLE_REFS = a;
    const key = cardKey(card, dir);
    const report = { cards: [{ no: 1, ok: true, file: 'card-01.png', key }] };
    assert.ok(freshRecord(dir, card, report));
    const materialDir = path.join(dir, 'reference');
    fs.mkdirSync(materialDir);
    const material = path.join(materialDir, 'page-01.jpg');
    fs.writeFileSync(material, 'material-a');
    const materialKey = cardKey(card, dir);
    assert.notEqual(materialKey, key, 'PDF 자료가 추가되면 다시 생성');
    fs.writeFileSync(material, 'material-b');
    assert.notEqual(cardKey(card, dir), materialKey, 'PDF 자료 내용이 바뀌면 다시 생성');
    fs.unlinkSync(material);
    assert.equal(cardKey(card, dir), key, '기존 자료를 제거하면 원래 키로 복귀');
    process.env.AI_STYLE_REFS = b;
    assert.equal(cardKey(card, dir), key);
    fs.writeFileSync(path.join(b, 'office-1.png'), 'style-b');
    assert.equal(freshRecord(dir, card, report), null);
    fs.unlinkSync(path.join(b, 'office-1.png'));
    assert.equal(styleRefOf('office-1'), null);
    assert.notEqual(cardKey(card, dir), key);
    assert.equal(fs.readFileSync(path.join(out, 'card-01.png'), 'utf8'), 'generated');
  } finally {
    if (previous === undefined) delete process.env.AI_STYLE_REFS; else process.env.AI_STYLE_REFS = previous;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('오피스 카드 세트는 전부 최신일 때 적용하고, 중간 카드가 바뀌면 전체를 템플릿으로 돌려요', (t) => {
  const { aiTargets, cardKey, applyAiCards, appliedNumbers } = require('../scripts/lib/ai-cards');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-series-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const png = path.join(dir, 'output', 'png');
  const ai = path.join(dir, 'output', 'ai-card');
  fs.mkdirSync(png, { recursive: true });
  fs.mkdirSync(ai, { recursive: true });
  const cards = [1, 2, 3, 4, 5].map((no) => ({ no, template: 'cover', copy: { title: `제목 ${no}` } }));
  fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify({ cards }));
  fs.writeFileSync(path.join(dir, '.office-preview.json'), JSON.stringify({ pdf: true, notice: null }));
  assert.deepEqual(aiTargets(cards, dir), [1, 2, 3, 4, 5]);
  const records = cards.map((card) => {
    const file = `card-0${card.no}.png`;
    fs.writeFileSync(path.join(png, file), `template-${card.no}`);
    fs.writeFileSync(path.join(ai, file), `ai-${card.no}`);
    return { no: card.no, ok: true, file, key: cardKey(card, dir) };
  });
  const report = (selected) => fs.writeFileSync(path.join(ai, 'ai-card.json'), JSON.stringify({ cards: selected }));
  report([records[0], records[4]]);
  assert.deepEqual(applyAiCards(dir, cards), { applied: [], stale: [2, 3, 4] });
  report(records);
  assert.deepEqual(applyAiCards(dir, cards).applied, [1, 2, 3, 4, 5]);
  assert.deepEqual(appliedNumbers(dir, cards), [1, 2, 3, 4, 5]);
  cards[2].copy.title = '바뀐 제목';
  assert.deepEqual(applyAiCards(dir, cards, { only: [3] }), { applied: [], stale: [3] });
  for (const card of cards) assert.equal(fs.readFileSync(path.join(png, `card-0${card.no}.png`), 'utf8'), `template-${card.no}`);
  fs.writeFileSync(path.join(ai, 'card-01.png'), '새 표지');
  assert.deepEqual(applyAiCards(dir, cards), { applied: [], stale: [2, 3, 4, 5] });
});
