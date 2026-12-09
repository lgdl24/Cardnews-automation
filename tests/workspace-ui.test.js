// User flows use intercepted APIs; no real product saves or Claude jobs are run.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const ROOT=path.resolve(__dirname,'..');
const index=JSON.parse(fs.readFileSync(path.join(ROOT,'web/public/data/index.json')));
const sample=JSON.parse(fs.readFileSync(path.join(ROOT,'web/public/data/projects/toneup-sunscreen-r1/project.json')));
let server,browser,origin;
test.before(async()=>{
 process.env.CARDNEWS_STUDIO='0';
 const {createServer}=await import(pathToFileURL(path.join(ROOT,'web/node_modules/vite/dist/node/index.js')).href);
 server=await createServer({root:path.join(ROOT,'web'),logLevel:'error',server:{host:'127.0.0.1',port:0,fs:{allow:[ROOT,fs.realpathSync(path.join(ROOT,'web/node_modules'))]}}});
 await server.listen(); origin=`http://127.0.0.1:${server.httpServer.address().port}`;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
});
test.after(async()=>{await browser?.close();await server?.close();});
async function open(t,url='/',options={}){
 const context=await browser.newContext({viewport:{width:options.width??1440,height:1000},colorScheme:options.scheme??'light',reducedMotion:'reduce'});t.after(()=>context.close());
 const page=await context.newPage();page.setDefaultTimeout(7000);const errors=[];page.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
 // These workflows exercise the real 2D switch, not WebGL startup on the CI runner.
 if(options.stubOfficeScene)await page.route('**/src/screens/office/OfficeScene.tsx*',r=>r.fulfill({
  contentType:'text/javascript',body:'export default function OfficeScene() { return null; }',
 }));
 if(options.studio)await page.route('**/api/studio/**',options.studio);
 else await page.route('**/api/studio/**',r=>r.fulfill({status:404,json:{error:'Unavailable'}}));
 await page.goto(origin+url,{waitUntil:'networkidle',timeout:30000});await page.evaluate(()=>document.fonts.ready);return page;
}
async function capture(page,name){if(process.env.CARDNEWS_UI_CAPTURE_DIR){fs.mkdirSync(process.env.CARDNEWS_UI_CAPTURE_DIR,{recursive:true});await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});await page.screenshot({path:path.join(process.env.CARDNEWS_UI_CAPTURE_DIR,name+'.png'),fullPage:true});}}
async function noOverflow(page){
 // 넘치면 원인 요소를 함께 알려 줌 (스크롤 상자 안쪽은 제외)
 const r=await page.evaluate(()=>{const W=innerWidth;if(document.documentElement.scrollWidth<=W)return null;const out=[];for(const el of document.querySelectorAll('body *')){const b=el.getBoundingClientRect();if(b.right>W+1){let p=el.parentElement,clipped=false;while(p){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'){clipped=true;break;}p=p.parentElement;}if(!clipped)out.push(`${el.tagName.toLowerCase()}.${el.getAttribute('class')??''} ${Math.round(b.right)}px`);}}return{scrollWidth:document.documentElement.scrollWidth,W,out:out.slice(0,8)};});
 assert.equal(r,null,JSON.stringify(r));
}
async function controlContrast(control) {
 return control.evaluate((element) => {
  const colors = [getComputedStyle(element).color, getComputedStyle(element).backgroundColor];
  const luminance = (value) => value.match(/\d+/g).slice(0, 3).map(Number)
   .map((n) => n / 255).map((n) => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
   .reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
  const [a, b] = colors.map(luminance).sort((x, y) => y - x);
  return (a + .05) / (b + .05);
 });
}
const summary=id=>({...index.projects[0],id,product_name:id==='alpha'?'Alpha serum':'Beta cream',thumbnail:index.projects[0].thumbnail});

test('theme follows system, can be overridden, and survives navigation and reload',async t=>{
 const page=await open(t,'/',{scheme:'dark'});assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 await capture(page,'library-dark');await page.getByLabel('화면 테마').selectOption('light');
 await page.getByRole('link',{name:'이용 가이드',exact:true}).click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.reload();assert.equal(await page.getByLabel('화면 테마').inputValue(),'light');
 await page.getByLabel('화면 테마').selectOption('system');assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
});
test('library search and kind filters survive reload; empty results can be reset',async t=>{
 const page=await open(t);
 await page.getByRole('searchbox',{name:'프로젝트 검색'}).fill('no-such-product');
 await page.getByText('검색 조건에 맞는 프로젝트가 없어요').waitFor();assert.equal(new URL(page.url()).searchParams.get('q'),'no-such-product');
 await page.reload();assert.equal(await page.getByRole('searchbox',{name:'프로젝트 검색'}).inputValue(),'no-such-product');
 await page.getByRole('button',{name:'검색·필터 초기화'}).click();await page.locator('.project-card').first().waitFor();assert.equal(await page.locator('.project-card').count(),index.projects.length);
 await capture(page,'library-light');await noOverflow(page);
});
test('comparison loads real project-relative PNG paths, detects same selection, and works on mobile',async t=>{
 const page=await open(t,'/compare',{width:390});
 await page.route('**/data/index.json',r=>r.fulfill({json:{...index,projects:[summary('alpha'),summary('beta')]}}));
 for(const id of ['alpha','beta'])await page.route(`**/data/projects/${id}/project.json`,r=>r.fulfill({json:{...sample,id}}));
 await page.reload();await page.getByLabel('비교할 첫 번째 결과').selectOption('alpha');
 await page.waitForURL(url=>url.searchParams.get('a')==='alpha');
 await page.getByLabel('비교할 두 번째 결과').selectOption('beta');
 await page.waitForURL(url=>url.searchParams.get('a')==='alpha'&&url.searchParams.get('b')==='beta');
 const img=page.getByAltText(`${sample.product.name} 1번 카드`).first();await img.waitFor();assert.ok((await img.getAttribute('src')).includes('/data/projects/alpha/png/'));
 await page.getByText('자유 비교입니다.',{exact:false}).waitFor();await noOverflow(page);await capture(page,'compare-mobile');
 await page.getByLabel('비교할 두 번째 결과').selectOption('alpha');await page.getByText('서로 다른 두 결과를 선택해주세요').waitFor();
});
test('guide, evaluation and project review routes work in dark mode at 320px',async t=>{
 const page=await open(t,'/guide',{width:320,scheme:'dark'});await noOverflow(page);
 for(const url of ['/eval','/studio','/projects/toneup-sunscreen-r1','/projects/toneup-sunscreen-r1/plan','/projects/toneup-sunscreen-r1/timeline']){
  await page.goto(origin+url,{waitUntil:'networkidle'});await noOverflow(page);assert.equal(await page.getByText('화면을 그리다 오류가 났어요').count(),0);
 }
 await page.goto(origin+'/',{waitUntil:'networkidle'});await capture(page,'library-mobile-dark');
});

async function openOffice2D(t, options) {
 const page = await open(t, '/office', { ...options, stubOfficeScene: true });
 await page.getByLabel('보기 설정').click();
 await page.getByRole('button', { name: '2D로 보기', exact: true }).click();
 await page.getByLabel('2D 사무실').waitFor();
 return page;
}

async function openOfficeDesk(page, name, room) {
 const dock = page.getByRole('navigation', { name: '오피스 공간 이동' });
 await dock.getByRole('button', { name, exact: true }).click();
 assert.equal(await page.getByRole('region', { name: '사무실 장면' }).getAttribute('data-room'), room);
 await page.getByLabel('2D 사무실').getByRole('button', { name: new RegExp(name) }).click();
 const dialog = page.getByRole('dialog', { name });
 await dialog.waitFor();
 return dialog;
}

test('office roles show only active work and the full viewport is preserved', async (t) => {
 const old = { ...product, name: '이전 완성 작업', card_count: 5, png_count: 5, thumb: { file: 'card-01.png', v: 1 } };
 const fromPdf = { ...old, id: 'from-pdf', name: 'PDF로 만든 완성 작업', office_preview: { pdf: true, notice: null } };
 const running = { ...product, id: 'active', name: '현재 진행 중', stage: 'input', running: true };
 const page = await openOffice2D(t, { width: 320, scheme: 'dark', studio: async (route) => {
  const endpoint = new URL(route.request().url()).pathname;
  if (endpoint.endsWith('/products')) return route.fulfill({ json: { products: [old, fromPdf, running] } });
  if (endpoint.endsWith('/review')) return route.fulfill({ status: 404, json: { error: 'Unavailable' } });
  return studioMock(route);
 } });
 assert.equal(await page.locator('.sidebar, .footer, .header').count(), 0);
 const review = await openOfficeDesk(page, '표현 검토', 'compliance');
 await review.getByText('현재 진행 중').waitFor();
 assert.equal(await review.getByText('이전 완성 작업').count(), 0);
 await page.keyboard.press('Escape');
 await page.getByRole('button', { name: '결과물', exact: true }).click();
 const results = page.getByRole('dialog', { name: '결과물' });
 await results.getByRole('button', { name: /이전 완성 작업/ }).waitFor();
 assert.equal(await results.getByText('현재 진행 중').count(), 0);
 await results.getByRole('button', { name: 'PDF로 시작', exact: true }).click();
 await results.getByRole('button', { name: /PDF로 만든 완성 작업/ }).waitFor();
 assert.equal(await results.getByText('이전 완성 작업').count(), 0);
 await results.getByRole('button', { name: '직접 입력', exact: true }).click();
 await results.getByRole('button', { name: /이전 완성 작업/ }).waitFor();
 assert.equal(await results.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1), true);
 await noOverflow(page);
 await capture(page, 'office-results-mobile');
});

test('후기 시작 창에서 카테고리를 골라 TOP10 찾기를 시작하고, 최근 분석은 작업실의 캡처·제안 화면으로 연결해요', async (t) => {
 const bodies = [];
 const categories = [{ id: 'toner', label: '스킨·토너' }, { id: 'cream', label: '크림' }];
 const latest = { run_id: 'abcdef012345', category: 'cream', category_label: '크림', created_at: '2026-12-01T03:00:00Z', status: 'done', message: '제품 3개의 리뉴얼 제안을 만들었어요.', products: 10, captured: 3, proposals: 3 };
 const page = await openOffice2D(t, { width: 320, studio: async (route) => {
  const request = route.request();
  const pathname = new URL(request.url()).pathname;
  if (pathname.endsWith('/review/runs') && request.method() === 'POST') {
   bodies.push(request.postDataJSON());
   return route.fulfill({ status: 202, json: { ...latest, run_id: 'abcdef012399', status: 'searching', products: [] } });
  }
  if (!pathname.endsWith('/review')) return studioMock(route);
  return route.fulfill({ json: { categories, sorts: [], per_sort: 5, files_per_slot: 2, busy: bodies.length ? 'search' : null,
   runs: bodies.length ? [{ ...latest, run_id: 'abcdef012399', status: 'searching', message: '크림 판매 상위 제품을 찾고 있어요.', products: 0 }, latest] : [latest] } });
 } });
 await page.locator('.office-entry').getByRole('button', { name: '후기로 시작' }).click();
 const research = page.getByRole('dialog', { name: '후기로 시작' });
 await research.getByText('최근 분석: 크림 · 제품 10개 · 제안 3개', { exact: false }).waitFor();
 assert.equal(await research.getByRole('link', { name: '작업실에서 캡처 올리기·제안 보기' }).getAttribute('href'), '/review?run=abcdef012345');
 await research.getByRole('radio', { name: '크림' }).check();
 const contrast = await controlContrast(research.locator('.review-chip.is-on'));
 assert.ok(contrast >= 4.5, `selected chip contrast: ${contrast}`);
 await research.getByRole('button', { name: 'TOP10 찾기' }).click();
 await page.locator('.office-speech').getByText('크림 판매 상위 제품을 찾고 있어요', { exact: false }).waitFor();
 assert.deepEqual(bodies, [{ category: 'cream' }]);
 assert.equal(await page.locator('.office-handoff-note[data-from="research"][data-to="production"]').count(), 0, '리뉴얼 제안은 카드 제작으로 넘기지 않아요');
 await noOverflow(page);
});

const status={ok:true,mode:'web',claude:{installed:true,version:'test',logged_in:true},form:require('../config/input-form.json'),revision_types:[{code:'LEN',label:'길이',example:'짧게'}],job:null,jobs:{running:null,queue:[]}};
const product={id:'review',name:'검토 제품',brand:'Sample',stage:'copy',updated_at:'2026-11-03T00:00:00Z',running:false,input:{values:{},images:[],card_count:5},check:{errors:[],warnings:[],cautions:[]},cards:{...sample,stage:'copy'},validation:null,pngs:[],events:[],job:null,export:{listed:false,exported_at:null},actions:{running:false,can_revise_final:true,can_approve_final:true}};
async function studioMock(route){
 const url=new URL(route.request().url());
 assert.equal(route.request().method(),'GET');
 const json=url.pathname.endsWith('/status')?status:url.pathname.endsWith('/jobs')?status.jobs:url.pathname.endsWith('/products')?{products:[product]}:product;
 await route.fulfill({json});
}
test('selecting one PDF hands off the actual stages and sends five images to results without another action', async (t) => {
 const photo = fs.readFileSync(path.join(ROOT, 'products/toneup-sunscreen-r1/images/main.png')).toString('base64');
 const doc = await browser.newPage();
 await doc.setContent(`<p>시험용 제품 소개</p><img src="data:image/png;base64,${photo}" style="width:240px;height:auto">`);
 const pdf = await doc.pdf();
 await doc.close();
 const writes = [];
 const values = { 제품명: 'PDF 자동 제작 제품', '주요 특징': ['시험 자료에 있는 특징'] };
 const done = Array.from({ length: 5 }, (_, i) => ({ file: `card-0${i + 1}.png`, v: 1 }));
 let phase = 'input';
 let release;
 const readGate = new Promise(resolve => { release = resolve; });
 t.after(release);
 const page = await openOffice2D(t, { width: 390, studio: async (route) => {
  const req = route.request();
  const endpoint = new URL(req.url()).pathname;
  if (endpoint.endsWith('/review')) return route.fulfill({ status: 404, json: { error: 'Unavailable' } });
  if (endpoint.endsWith('/extract')) {
   assert.equal(req.postDataJSON().office_pdf, true);
   await readGate;
   return route.fulfill({ json: { values, missing: ['사용 방법'], warnings: [] } });
  }
  if (endpoint.includes('/files/png/')) return route.fulfill({ contentType: 'image/png', body: Buffer.from(photo, 'base64') });
  if (endpoint.endsWith('/products') && req.method() === 'POST') writes.push(req.postDataJSON());
  const current = writes.length ? { ...product, id: writes[0].id, name: values.제품명, stage: phase, running: phase !== 'copy',
   card_count: 5, png_count: phase === 'copy' ? 5 : 0, thumb: phase === 'copy' ? done[0] : null, office_preview: { pdf: true, notice: null } } : null;
  if (endpoint.endsWith('/products')) return route.fulfill({ status: req.method() === 'POST' ? 201 : 200,
   json: req.method() === 'POST' ? current : { products: current ? [current] : [] } });
  if (current && endpoint.endsWith(`/products/${current.id}`)) return route.fulfill({ json: { ...current, pngs: done } });
  return studioMock(route);
 } });
 const materials = await openOfficeDesk(page, 'PDF로 시작', 'materials');
 await materials.locator('input[type=file]').setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: pdf });
 await materials.waitFor({ state: 'hidden' });
 await page.locator('.office-speech').getByText('PDF에서 제품 설명과 사진을 읽고 있어요.').waitFor();
 release();
 await page.locator('.office-handoff [aria-current]').getByText('표현 검토').waitFor();
 await page.locator('.office-handoff-note[data-from="materials"][data-to="compliance"]').waitFor();
 phase = 'plan';
 await page.locator('.office-handoff [aria-current]').getByText('카드 제작').waitFor();
 await page.locator('.office-handoff-note[data-from="compliance"][data-to="production"]').waitFor();
 phase = 'copy';
 await page.getByText('카드 이미지를 결과물에 보냈어요.').waitFor();
 assert.equal(await page.getByRole('dialog').count(), 0);
 assert.equal(new URL(page.url()).pathname, '/office');
 assert.equal(writes.length, 1);
 assert.equal(writes[0].office_preview, true);
 assert.equal(writes[0].values['사용 방법'], '');
 assert.equal(writes[0].images[0].source, 'sample.pdf');
 assert.equal(writes[0].images[0].file, 'pdf-product.png');
 await page.getByRole('button', { name: '결과물', exact: true }).click();
 const results = page.getByRole('dialog', { name: '결과물' });
 await results.getByRole('button', { name: /PDF 자동 제작 제품/ }).click();
 await results.getByAltText('5번 카드', { exact: true }).waitFor();
 assert.equal(await results.locator('.office-result-grid img').count(), 5);
 await results.getByRole('button', { name: '2번 카드 크게 보기' }).click();
 await results.getByAltText('2번 카드 큰 미리보기').waitFor();
 await results.getByRole('button', { name: '다음', exact: true }).click();
 await results.getByAltText('3번 카드 큰 미리보기').waitFor();
 const [png] = await Promise.all([page.waitForEvent('download'), results.getByRole('link', { name: 'PNG 다운로드' }).click()]);
 assert.match(png.suggestedFilename(), /-card-03\.png$/);
 const [zip] = await Promise.all([page.waitForEvent('download'), results.getByRole('button', { name: '전체 ZIP 다운로드' }).click()]);
 assert.match(zip.suggestedFilename(), /-cards\.zip$/);
 await noOverflow(page);
});

test('오피스에서 멈춘 PDF를 보완하고 결과물에서 인스타 게시를 확인해요', async (t) => {
 const { officePdfIdeas } = require('../scripts/lib/office-pdf-planning');
 const input = { values: { 제품명: '보완할 PDF 제품', '주요 특징': ['청록색 용기'], '사용 방법': '손에 덜어요.' }, images: [], card_count: 5 };
 const pngs = Array.from({ length: 5 }, (_, i) => ({ file: `card-0${i + 1}.png`, v: 1 }));
 const image = fs.readFileSync(path.join(ROOT, 'products/toneup-sunscreen-r1/images/main.png'));
 const writes = [];
 let phase = 'input';
 const page = await openOffice2D(t, { width: 320, studio: async (route) => {
  const request = route.request();
  const endpoint = new URL(request.url()).pathname;
  if (request.method() !== 'GET') {
   writes.push({ path: endpoint.split('/').at(-1), body: request.postDataJSON() });
   if (endpoint.endsWith('/office-resume')) phase = 'copy';
   if (endpoint.endsWith('/approve')) phase = 'approved';
  }
  if (endpoint.endsWith('/status')) return route.fulfill({ json: status });
  if (endpoint.endsWith('/review')) return route.fulfill({ status: 404, json: { error: 'Unavailable' } });
  if (endpoint.endsWith('/instagram/account')) return route.fulfill({ json: { ok: true, username: 'test_only', total: 100 } });
  if (endpoint.endsWith('/instagram') || endpoint.endsWith('/publish')) return route.fulfill({ json: {
   configured: true, approved: true, version: 'test-version', caption: 'AI 표시 · 시험용',
   cards: pngs.map(({ file }, index) => ({ file, no: index + 1 })),
   check: { ready: true, checks: [] }, blockers: [], can_publish: true, can_schedule: true,
  } });
  if (endpoint.includes('/files/png/')) return route.fulfill({ contentType: 'image/png', body: image });
  const result = { ...product, id: 'office-paused', name: input.values.제품명, stage: phase, input, office_ideas: officePdfIdeas(input.values),
   ...(phase === 'input' ? { office_attention: '주요 특징을 확인해 주세요.' } : { thumb: pngs[0], card_count: 5, png_count: 5, pngs }),
   office_preview: { pdf: true, notice: phase === 'input' ? 'PDF 입력 근거를 확인해 주세요.' : null },
   actions: { ...product.actions, can_edit_input: phase === 'input', can_approve_final: phase === 'copy' },
  };
  return route.fulfill({ json: endpoint.endsWith('/products') ? { products: [result] } : result });
 } });
 const production = await openOfficeDesk(page, '카드 제작', 'production');
 for (const name of ['결과물 보기', '제작 관리']) {
  const button = production.getByRole('button', { name, exact: true });
  assert.ok(await controlContrast(button) >= 4.5);
  await button.hover();
  await page.waitForTimeout(170);
  assert.ok(await controlContrast(button) >= 4.5);
 }
 await production.getByRole('button', { name: '제작 관리', exact: true }).click();
 const management = page.getByRole('dialog', { name: '제작 관리' });
 await management.getByText('주요 특징을 확인해 주세요.').waitFor();
 await management.getByRole('button', { name: 'PDF 내용 확인·수정' }).click();
 const review = page.getByRole('dialog', { name: 'PDF 내용 확인' });
 await review.getByText('카드 기획 후보 보기').click();
 assert.equal(await review.locator('.office-ideas-grid li').count(), 6);
 await review.getByLabel(/주요 특징/).fill('자료에서 확인한 청록색 반투명 용기');
 await review.getByRole('button', { name: '확인하고 제작 시작' }).click();
 await review.waitFor({ state: 'hidden' });
 assert.equal(writes[0].path, 'office-resume');
 assert.deepEqual(writes[0].body.values['주요 특징'], ['자료에서 확인한 청록색 반투명 용기']);
 await page.getByRole('button', { name: '결과물', exact: true }).click();
 const results = page.getByRole('dialog', { name: '결과물' });
 await results.getByRole('button', { name: /보완할 PDF 제품/ }).click();
 await results.getByRole('button', { name: '전체 ZIP 다운로드' }).waitFor();
 await results.getByRole('button', { name: '인스타 게시', exact: true }).click();
 const approve = results.getByRole('button', { name: '카드 최종 승인' });
 assert.equal(await approve.isDisabled(), true);
 await results.getByLabel('이미지에 적힌 글과 제품 사진을 확인했어요.').check();
 await approve.click();
 const publish = results.getByRole('button', { name: '지금 게시' });
 await publish.waitFor();
 await results.getByRole('button', { name: '예약 게시' }).waitFor();
 assert.ok(await controlContrast(publish) >= 4.5);
 await publish.click();
 const confirm = page.getByRole('dialog', { name: '인스타에 지금 공개 게시할까요?' });
 await confirm.waitFor();
 await page.keyboard.press('Escape');
 await confirm.waitFor({ state: 'hidden' });
 assert.ok(await results.isVisible());
 assert.deepEqual(writes.map(({ path }) => path), ['office-resume', 'approve']);
 await publish.click();
 await confirm.getByRole('button', { name: '게시하기', exact: true }).click();
 await confirm.waitFor({ state: 'hidden' });
 assert.deepEqual(writes.map(({ path }) => path), ['office-resume', 'approve', 'publish']);
 assert.deepEqual(writes.at(-1).body, { version: 'test-version' });
 await noOverflow(page);
});

test('studio filters reveal review work and selected cards expose evidence; failed revision keeps input',async t=>{
 const page=await open(t,'/studio',{studio:studioMock});await page.getByRole('button',{name:'검토 필요',exact:true}).click();
 await page.getByRole('link',{name:/검토 제품/}).click();await page.getByRole('button',{name:'2번 카드',exact:true}).click();
 await page.getByText('이 카드의 원문 근거',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'2번 카드',exact:true}).getAttribute('aria-pressed'),'true');
 await capture(page,'studio-review-light');
 await page.getByRole('button',{name:'카드 수정 요청',exact:true}).click();await page.getByLabel('길이',{exact:true}).check();
 await page.getByRole('textbox',{name:'요청 내용'}).fill('제목을 더 짧게');
 await page.route('**/api/studio/products/review/revisions',r=>r.fulfill({status:500,json:{error:'시험용 요청 실패'}}));
 await page.getByRole('button',{name:'수정 요청 보내기'}).click();await page.getByText('시험용 요청 실패',{exact:true}).waitFor();
 assert.equal(await page.getByRole('textbox',{name:'요청 내용'}).inputValue(),'제목을 더 짧게');
 await page.getByLabel('화면 테마').selectOption('dark');await page.setViewportSize({width:390,height:900});await noOverflow(page);await capture(page,'studio-review-mobile-dark');
});
test('제품 삭제는 목록과 상세에서 확인을 받아 실행하고 삭제 후 목록을 갱신해요', async t => {
 const items=[{...product,id:'delete-list',name:'목록 삭제 제품'},{...product,id:'delete-detail',name:'상세 삭제 제품'}];
 let attempts=0;
 const page=await open(t,'/studio',{width:320,scheme:'dark',studio:async route=>{
  const req=route.request();const url=new URL(req.url()).pathname;
  if(req.method()==='DELETE'){
   attempts++;
   if(attempts===1)return route.fulfill({status:409,json:{error:'시험용 게시 작업 중'}});
   const id=url.split('/').at(-1);items.splice(items.findIndex(p=>p.id===id),1);
   return route.fulfill({json:{id,deleted:true}});
  }
  if(url.endsWith('/products'))return route.fulfill({json:{products:items}});
  if(items.some(p=>url.endsWith('/products/'+p.id)))return route.fulfill({json:items.find(p=>url.endsWith('/products/'+p.id))});
  return studioMock(route);
 }});
 await page.getByRole('button',{name:'목록 삭제 제품 삭제',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'제품을 삭제할까요?'});
 await dialog.getByRole('button',{name:'취소',exact:true}).click();
 assert.equal(attempts,0);
 await page.getByRole('button',{name:'목록 삭제 제품 삭제',exact:true}).click();
 const confirm=dialog.getByRole('button',{name:'제품 영구 삭제'});
 await confirm.hover();assert.ok(await controlContrast(confirm)>=4.5);
 await confirm.click();await dialog.getByRole('alert').getByText('시험용 게시 작업 중').waitFor();
 await confirm.click();await page.getByRole('button',{name:'목록 삭제 제품 삭제',exact:true}).waitFor({state:'hidden'});
 await page.getByRole('link',{name:/상세 삭제 제품/}).click();
 await page.getByRole('button',{name:'제품 삭제',exact:true}).click();
 await dialog.getByRole('button',{name:'제품 영구 삭제'}).click();
 await page.getByText('아직 만든 제품이 없어요').waitFor();
 assert.equal(attempts,3);
 await noOverflow(page);
});
test('form validates file sizes and required defaults, and protects unsaved input',async t=>{
 const page=await open(t,'/studio/new',{width:390,studio:studioMock});
 // All required choices shown on screen must have a non-empty value in React state.
 const required=page.locator('select[required]');for(let i=0;i<await required.count();i++)assert.ok(await required.nth(i).inputValue());
 await page.locator('input[type=file][accept^=".png"]').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('test')});await page.getByText('PNG 또는 JPG 이미지, 파일당 10MB 이하로 선택해주세요.').waitFor();
 await page.getByRole('link',{name:/채운 내용 확인/}).click();await noOverflow(page);await capture(page,'studio-form-mobile');
 await page.getByRole('link',{name:'이용 가이드',exact:true}).click();await page.getByRole('dialog').waitFor();
 await page.getByRole('button',{name:'계속 입력하기'}).click();assert.ok(page.url().includes('/studio/new'));
 await page.getByRole('link',{name:'이용 가이드',exact:true}).click();await page.getByRole('button',{name:'저장하지 않고 나가기'}).click();await page.getByRole('heading',{name:'첫 카드뉴스, 이렇게 시작하세요.'}).waitFor();
});
