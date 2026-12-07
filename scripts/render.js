// 카드 출력: cards.json + 템플릿 → HTML → PNG(1080×1080), 렌더링 화면 기준 레이아웃 점검
// 사용법: node scripts/render.js <제품ID> [--card N] [--html-only] [--no-log]
//   --card N     : N번 카드만 다시 출력 (다른 카드 파일은 그대로)
//   --html-only  : PNG 없이 HTML 미리보기만 생성
//   레이아웃 점검 결과는 log.jsonl에 validate_result(check: layout)로 자동 기록됩니다.
// 환경변수 CHROMIUM_PATH : 시스템에 설치된 Chromium을 쓸 때 실행 파일 경로
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { paths, readJson, loadConfig, loadInput, createReport, printReport, requireProductId, designRecord } = require('./lib/common');
const { validate } = require('./validate');
const { appendEvent, resultFields, shouldLog } = require('./lib/events');
const { pad, buildCardHtml, buildIndexHtml, inspectPage, waitForFit, launchBrowser } = require('./lib/card-html');
const { PERSON_CARDS, listPeople, pickPeople, withColors } = require('./lib/people');
const { decideColors, colorModeOf, pickProductImage, readPixels } = require('./lib/color-mood');
const { applyAiCards } = require('./lib/ai-cards');
const { stampProduct } = require('./lib/ai-disclosure');
const { BRAND_DESIGN, brandPalette, bgEntries, brandTemplate, layoutOf } = require('./lib/brand');

// 카드 색 정하기 (#38): 기본 색 또는 제품 사진 대표 색 → 글자 대비 4.5 이상으로 조정
// 제품 색이면 사진 픽셀을 읽으려고 브라우저를 먼저 띄움 (HTML만 만들 때도)
async function colorsFor({ data, input, imageDir, baseColor, browser, pairMin = {} }) {
  const mode = colorModeOf(input, data);
  let pixels = null;
  let image = null;
  let readError = null;
  if (mode === '제품 색') {
    image = pickProductImage({ data, input, imageDir });
    if (image) {
      const page = await browser.newPage();
      try {
        pixels = await readPixels(page, path.join(imageDir, image));
      } catch (e) {
        readError = String(e.message || e).split('\n')[0];
      } finally {
        await page.close();
      }
    }
  }
  return decideColors({ mode, baseColor, pixels, image, readError, pairMin });
}

/**
 * 제품 사진 누끼 (#134). 투명하지 않은 사진만 AI 배경과 같은 방법(ai-card.js PAGE_FNS의 cutout: 테두리에 이어진 배경색 지우기)으로
 * 투명 PNG를 만들어 outDir에 둬요. 원본보다 새 누끼가 있으면 다시 만들지 않아요.
 * @returns {Promise<Map<string, string>>} 사진 파일명 → 카드에 쓸 누끼 파일 (이미 투명하거나 실패하면 빠짐 → 원본 사용)
 */
async function productCutouts({ images, imageDir, outDir, startBrowser }) {
  const out = new Map();
  const todo = images.filter((img) => fs.existsSync(path.join(imageDir, img)));
  if (!todo.length) return out;
  const { PAGE_FNS } = require('./ai-card');
  const page = await (await startBrowser()).newPage();
  try {
    await page.setContent('<!doctype html><title>cutout</title>');
    await page.addScriptTag({ content: PAGE_FNS });
    for (const img of todo) {
      const src = path.join(imageDir, img);
      const file = path.join(outDir, `${img.replace(/\./g, '_')}.png`);
      if (fs.existsSync(file) && fs.statSync(file).mtimeMs >= fs.statSync(src).mtimeMs) { out.set(img, file); continue; }
      const url = `data:${/\.png$/i.test(img) ? 'image/png' : 'image/jpeg'};base64,${fs.readFileSync(src).toString('base64')}`;
      try {
        const cut = await page.evaluate(async (s) => {
          const im = await window.loadImg(s);
          const c = window.canvasOf(im.naturalWidth, im.naturalHeight);
          const g = c.getContext('2d');
          g.drawImage(im, 0, 0);
          const p = g.getImageData(0, 0, c.width, c.height).data;
          for (let i = 3; i < p.length; i += 4) if (p[i] < 250) return null; // 이미 투명한 사진은 그대로 (가장자리를 깎지 않게)
          return window.cutout(s);
        }, url);
        if (!cut) continue;
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(file, Buffer.from(cut.b64, 'base64'));
        out.set(img, file);
        console.log(`제품 사진 누끼: ${img} → ${path.relative(paths.root, file)}`);
      } catch (e) {
        console.log(`제품 사진 누끼를 만들지 못했어요: ${img} (${String(e.message || e).split('\n')[0]}) — 원본 사진을 써요`);
      }
    }
  } finally {
    await page.close();
  }
  return out;
}

function reportColors(report, colors) {
  if (colors.note) report.warn('카드 색', colors.note);
  for (const c of colors.checks.filter((x) => !x.ok)) {
    report.warn(`카드 색 ${c.where}`, `글자 대비가 ${c.ratio}로 기준(4.5)보다 낮아요. 자동 조정으로도 맞추지 못했어요`);
  }
}

// render-report.json에 남기는 카드 색 기록 (docs/card-color.md)
function colorRecord(c) {
  return {
    mode: c.mode,
    source: c.source,
    image: c.image,
    representative: c.representative,
    colored_ratio: c.colored_ratio,
    color: c.color,
    adjustments: c.adjustments,
    contrast: c.checks,
    ok: c.ok,
    note: c.note,
  };
}

function colorSummary(colors) {
  const head = colors.source === 'product'
    ? `카드 색: 제품 색 (${colors.image}의 대표 색 ${colors.representative})`
    : `카드 색: 기본${colors.mode === '제품 색' ? ' (제품 색을 쓰지 못함)' : ''}`;
  const adj = colors.adjustments.length
    ? ` · 대비 조정 ${colors.adjustments.map((a) => `${a.key} ${a.from}→${a.to}`).join(', ')}`
    : '';
  return `${head}${adj}`;
}

function parseArgs(argv) {
  const cardIdx = argv.indexOf('--card');
  const card = cardIdx >= 0 ? Number(argv[cardIdx + 1]) : null;
  const rest = cardIdx >= 0 ? argv.filter((a, i) => i !== cardIdx && i !== cardIdx + 1) : argv;
  return { id: requireProductId(rest), card, htmlOnly: argv.includes('--html-only'), log: shouldLog(argv) };
}

async function main() {
  const { id, card: onlyCard, htmlOnly, log } = parseArgs(process.argv.slice(2));
  const report = createReport();

  // 검증을 통과한 데이터만 출력
  const { report: vReport, data } = validate(id);
  if (vReport.errors.length) {
    printReport(`데이터 검증: ${id}`, vReport);
    console.error('\n검증 오류가 있어 출력을 중단했어요. 오류를 고친 뒤 다시 실행해 주세요.');
    process.exit(1);
  }
  if (data.stage === 'plan') {
    console.error('구성안 단계(stage: plan)는 문구가 없어 출력할 수 없어요.');
    process.exit(1);
  }

  const input = loadInput(id);
  const { templates, theme } = loadConfig(input, data);
  const product = (input.info['제품명'] || id).split('\n')[0];
  const outDir = paths.product(id, 'output');
  const htmlDir = path.join(outDir, 'html');
  const pngDir = path.join(outDir, 'png');
  const imageDir = paths.product(id, 'images');
  fs.mkdirSync(htmlDir, { recursive: true });
  fs.mkdirSync(pngDir, { recursive: true });

  if (onlyCard !== null && !data.cards.some((c) => c.no === onlyCard)) {
    console.error(`${onlyCard}번 카드가 없어요.`);
    process.exit(2);
  }
  const targets = data.cards.filter((c) => onlyCard === null || c.no === onlyCard);

  let browser = null;
  const startBrowser = async () => {
    if (browser) return browser;
    try {
      browser = await launchBrowser();
    } catch (e) {
      console.error(e.message);
      process.exit(1);
    }
    return browser;
  };

  // 카드 색. 무드 '브랜드'면 구성안 작업이 정한 brand_mood.palette가 기본 색 (카드 색 '제품 색'을 고르면 그쪽이 우선)
  const design = designRecord({ input, data });
  const isBrand = design.id === BRAND_DESIGN;
  const brand = isBrand ? brandPalette(theme.color, data.brand_mood) : { color: theme.color, used: false };
  const colorMode = colorModeOf(input, data);
  const colors = await colorsFor({
    data, input, imageDir, baseColor: brand.color, pairMin: theme.contrast || {}, browser: colorMode === '제품 색' ? await startBrowser() : null,
  });
  reportColors(report, colors);
  const DESIGN_FROM = { input: '입력에서 고름', cards: data.design && data.design.selected_by === 'human' ? '구성안에서 사람이 고름' : '구성안에서 Claude가 고름', default: '기본값' };
  console.log(`디자인 묶음: ${design.name} v${design.version ?? '-'} (${DESIGN_FROM[design.source]})`);
  console.log(brand.used && colors.source === 'theme' ? colorSummary(colors).replace('카드 색: 기본', '카드 색: 브랜드 무드 (brand_mood.palette)') : colorSummary(colors));
  const cardTheme = { ...theme, color: colors.color };
  // 무드 '브랜드'의 카드 배치(brand_mood.layout, 레퍼런스에서 고름): 배치 폴더의 템플릿을 씀. 글자 칸 규칙은 같음
  const tplOf = (card) => (isBrand ? brandTemplate(templates[card.template], data.brand_mood, card.template, paths.root) : templates[card.template]);
  if (isBrand) console.log(`카드 배치: ${layoutOf(data.brand_mood)}`);

  // 제품 사진 누끼 (#134): 투명하지 않은 사진(흰·단색 배경)은 테두리에 이어진 배경색을 지운 투명 PNG를
  // output/cutout/에 만들어 카드에 써요. 이미 투명한 사진은 그대로, 원본 파일은 바꾸지 않아요.
  // 이전에는 누끼를 AI 배경 요청에만 써서, 카드에는 흰 사각형째로 얹혔어요.
  const productFiles = await productCutouts({
    images: [...new Set(targets.filter((c) => c.image && tplOf(c).image !== 'none').map((c) => c.image))],
    imageDir, outDir: path.join(paths.product(id), 'output', 'cutout'), startBrowser,
  });
  const fileOf = (img) => productFiles.get(img) || path.join(imageDir, img);

  // 새 묶음의 제품 사진만 투명 여백 계산. 원본 파일은 그대로 둠.
  const imageCrops = new Map();
  if (targets.some(c => templates[c.template].trimImage && c.image)) {
    const cropPage = await (await startBrowser()).newPage();
    try {
      for (const card of targets) {
        if (!templates[card.template].trimImage || !card.image || imageCrops.has(card.image)) continue;
        const sample = await readPixels(cropPage, fileOf(card.image), { withBounds: true });
        imageCrops.set(card.image, sample.bounds);
      }
    } finally { await cropPage.close(); }
  }

  // 용도가 제형·배경인 사진 (#74): 사용 가능하고 파일이 있는 첫 장. 묶음 템플릿이 질감·연출 자리에 씀
  const firstOfKind = (kind) => (input.images || []).find((i) => i.kind === kind && i.usage !== '불가' && fs.existsSync(path.join(imageDir, i.file)))?.file || null;
  const extraImages = { texture: firstOfKind('제형'), scene: firstOfKind('배경') };
  // 무드 '브랜드': 카드마다 GPT 배경(npm run ai-bg). 무드·템플릿이 바뀌어 맞지 않는 배경은 쓰지 않음
  // baked: 배경에 실제 제품이 이미 합성됨(제품 잠금) → 제품 사진을 다시 얹지 않음
  const bgs = isBrand ? bgEntries(paths.product(id), data) : new Map();
  if (isBrand) {
    const missing = targets.filter((c) => !bgs.has(c.no)).map((c) => c.no);
    if (missing.length) console.log(`AI 배경 없음: ${missing.join('·')}번 (브랜드 색 그라데이션으로 출력. npm run ai-bg -- ${id})`);
  }

  // 3~4장 인물 사진 (people/ 폴더, 저장소 밖). 카드 색과 어울리는 사진을 제품마다 고정으로 골라요
  const personTargets = targets.filter((c) => PERSON_CARDS.includes(c.no) && c.template !== 'cover');
  let personPicks = new Map();
  let personPool = [];
  const people = personTargets.length ? listPeople() : [];
  if (people.length) {
    const colorPage = await (await startBrowser()).newPage();
    try {
      const pool = await withColors(colorPage, people);
      personPool = pool;
      personPicks = pickPeople({ pool, color: cardTheme.color, productId: id, cardNos: data.cards.filter((c) => PERSON_CARDS.includes(c.no) && c.template !== 'cover').map((c) => c.no) }); // 한 장만 다시 출력해도 3·4번이 같은 사진이 되지 않게 전체 기준으로 골라요
    } finally { await colorPage.close(); }
    const unsure = [...new Set(personPicks.values())].filter((f) => people.find((p) => p.file === f)?.usage !== '가능');
    console.log(`인물 사진: ${[...personPicks].map(([no, f]) => `${no}번 ${f}`).join(' · ')}${unsure.length ? ' (사용권 확인 중 — 게시 점검에서 막혀요)' : ''}`);
  }
  // 브랜드 무드 배치(에디토리얼·몰입형)의 글꼴·밝기를 인물 배치에도 맞춤
  const personClassOf = () => {
    if (!isBrand) return '';
    const layout = layoutOf(data.brand_mood);
    return layout === 'immersive' ? 'person--serif person--dark' : layout === 'editorial' ? 'person--serif' : '';
  };
  const personOf = (no) => (personPicks.has(no) ? people.find((p) => p.file === personPicks.get(no)).abs : null);
  // 인물 전용 배치(templates/person/<템플릿>.html): 인물이 오른쪽을 크게 차지하고 바탕에 번지듯 사라짐. 글자 칸 규칙은 원래 템플릿 그대로
  const personTpl = (card) => {
    const file = `templates/person/${card.template}.html`;
    return personPicks.has(card.no) && fs.existsSync(path.join(paths.root, file)) ? { ...tplOf(card), file } : null;
  };
  const htmlFor = (card, withPerson) => buildCardHtml({
    card, cards: data.cards, total: data.cards.length, product, tpl: (withPerson && personTpl(card)) || tplOf(card), theme: cardTheme, htmlDir, imageDir, imageCrop: imageCrops.get(card.image),
    imageFile: card.image ? fileOf(card.image) : null,
    extraImages: { ...(bgs.has(card.no) ? { ...extraImages, sceneFile: bgs.get(card.no).file, bakedProduct: bgs.get(card.no).baked } : extraImages), person: withPerson ? personOf(card.no) : null, personStyle: withPerson ? (personPool.find((p) => p.file === personPicks.get(card.no))?.frame || '') : '', personClass: withPerson ? personClassOf() : '' },
  });

  // HTML 생성
  for (const card of targets) {
    fs.writeFileSync(path.join(htmlDir, `card-${pad(card.no)}.html`), htmlFor(card, Boolean(personTpl(card))));
  }
  fs.writeFileSync(path.join(htmlDir, 'index.html'), buildIndexHtml(product, data.cards));
  console.log(`HTML ${targets.length}장 생성: ${path.relative(paths.root, htmlDir)}`);
  if (htmlOnly) {
    if (browser) await browser.close();
    printReport(`카드 색: ${id}`, report);
    return;
  }

  // PNG 출력 + 점검
  await startBrowser();
  const page = await browser.newPage({ viewport: theme.size, deviceScaleFactor: 1 });
  const results = [];
  try {
    for (const card of targets) {
      const htmlFile = path.join(htmlDir, `card-${pad(card.no)}.html`);
      const load = async () => {
        await page.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await waitForFit(page);
        return inspectPage(page);
      };
      let checked = await load();
      let personPlaced = Boolean(personTpl(card));
      // 인물 배치에서 글이 넘치거나 겹치면 그 카드만 원래 템플릿으로 되돌림
      if (personPlaced && (checked.issues.length || checked.textOverlaps.length)) {
        fs.writeFileSync(htmlFile, htmlFor(card, false));
        checked = await load();
        personPlaced = false;
        console.log(`${card.no}번 카드: 인물 배치에 글이 다 들어가지 않아 원래 배치로 출력했어요`);
      }
      const { issues, overlaps, textOverlaps, fontOk } = checked;
      const pngFile = path.join(pngDir, `card-${pad(card.no)}.png`);
      await page.screenshot({ path: pngFile, clip: { x: 0, y: 0, ...theme.size } });

      const where = `${card.no}번 카드`;
      if (!fontOk) report.warn(where, `웹폰트(${theme.font.family})를 불러오지 못했어요. npm install을 확인해 주세요`);
      for (const o of overlaps) report.warn(`${where} ${o.target}`, `글자가 제품 이미지와 ${o.px}px 겹쳐요. 이미지 여백을 확인해 주세요`);
      for (const o of textOverlaps) report.warn(`${where} ${o.target}`, `글자 칸끼리 ${o.px}px 겹쳐요. 문구를 줄여 주세요`);
      for (const it of issues) {
        report.error(it.code, `${where} ${it.target}`, it.code === 'OVERFLOW' ? `글자가 영역을 넘쳐요: "${it.text}…"` : `이미지를 불러오지 못했어요: ${it.text}`);
      }
      results.push({ no: card.no, png: path.relative(paths.root, pngFile), issues, overlaps, textOverlaps, fontOk, ...(personPlaced ? { person: { file: personPicks.get(card.no), layout: `person/${card.template}` } } : {}) });
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(
    path.join(outDir, onlyCard === null ? 'render-report.json' : `render-report-card-${pad(onlyCard)}.json`),
    JSON.stringify({ product_id: id, rendered_at: new Date().toISOString(), design, colors: colorRecord(colors), results }, null, 2),
  );
  console.log(`PNG ${targets.length}장 저장: ${path.relative(paths.root, pngDir)}`);
  // 첫·마지막 카드는 AI 디자인 카드가 있고 문구가 그대로면 최종 카드에 다시 넣음 (문구가 바뀌었으면 템플릿 출력 유지 → 작업실이 다시 만듦)
  // 무드 '브랜드'는 글자를 코드가 얹으므로(A안) GPT가 글자를 그린 AI 디자인 카드를 넣지 않음
  const ai = isBrand ? { applied: [] } : applyAiCards(paths.product(id), data.cards, { only: targets.map((c) => c.no) });
  if (ai.applied.length) console.log(`AI 디자인 카드 유지: ${ai.applied.join('·')}번`);
  // AI 활용 표시(AI 기본법 제31조): 최종 PNG에 XMP 메타데이터. GPT 이미지가 들어간 카드(AI 디자인 카드·브랜드 배경)는 따로 표시
  const stamped = stampProduct(paths.product(id), {
    productId: id,
    cards: data.cards,
    imageCards: [...ai.applied, ...bgs.keys()],
    skillVersion: readJson(paths.config('skill-version.json')).version,
    only: targets.map((c) => c.no),
  });
  console.log(`AI 활용 표시(메타데이터): ${stamped.length}장`);
  printReport(`레이아웃 점검: ${id}`, report);
  if (log) {
    appendEvent(id, 'validate_result', resultFields('layout', report, {
      stage: data.stage,
      rendered_cards: targets.map((c) => c.no),
    }));
  }
  process.exit(report.errors.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
