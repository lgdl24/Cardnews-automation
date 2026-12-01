// 공개 후기 검색 → 제품 누끼와 검토 대기 구성안. (AI-Hub ZIP 입력은 2026-12-01에 뺐어요. 그때 만든 aihub-71603 초안은 glowif-product.js가 계속 인식해요)
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { MARKER, glowifInfo, glowifPlan } = require('./lib/glowif-product');
const { paths, printReport, inheritGroup } = require('./lib/common');
const { appendEvent } = require('./lib/events');
const { checkInput } = require('./check-input');
const { validate } = require('./validate');
const { launchBrowser } = require('./lib/card-html');
const { runCodex, generatedPath, codexImageEnv } = require('./ai-card');
const { runResearch, researchStatus } = require('./lib/glowif-web');

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function cutoutPrompt(topic) {
  return `$imagegen Create one fictional GLOWIF Korean skincare product image. Packaging brief: ${topic.imageBrief}
Save a square PNG at ./out.png with a genuine transparent background. One complete product, centered, with room around all sides. Contemporary skincare photography, crisp Korean beauty brand design. The package is a new fictional design. Do not add another product, people, hands, scenes, cast shadows, ingredient or performance claims, or certification badges. Use the image generation tool, with transparency enabled. Reply with only ./out.png.`;
}

// Codex가 실패한 이유를 한 줄로 (#129). 작업 폴더(잠금)는 끝나면 지워져서, 서버에서 혼자 돌 때는 이 줄이 기록에 남는 유일한 단서예요
function codexFailure(out = '') {
  const text = String(out);
  if (/usage limit/i.test(text)) {
    const at = text.match(/try again at ([^.\n]+)/i);
    return `Codex 이미지 생성 사용량 한도에 걸렸어요${at ? ` (다시 가능: ${at[1].trim()})` : ''}. 다음 실행 때 다시 만들어요.`;
  }
  if (/not logged in|please log ?in|unauthorized|401/i.test(text)) return 'Codex 로그인이 풀렸어요. 서버에서 작업실 계정으로 codex login을 다시 해 주세요.';
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  // 정해 둔 오류 낱말이 없으면 Codex의 마지막 말이라도 남겨요 (#140: "sandbox blocked saving"처럼)
  const last = (lines.filter((l) => /error|fail|denied|blocked|timed? ?out/i.test(l)).slice(-2).join(' / ')) || lines.at(-1) || '';
  return `GPT 제품 누끼를 만들지 못했어요. Codex 로그인과 이미지 생성 사용량을 확인해 주세요.${last ? ` (Codex: ${last.slice(0, 300)})` : ''}`;
}

async function checkCutout(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(PNG) || bytes.length > 12 * 1024 * 1024) {
    throw new Error('12MB 이하의 투명 제품 PNG를 사용해 주세요.');
  }
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    const ok = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      if (image.width < 256 || image.height < 256 || image.width > 4096 || image.height > 4096) return false;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, 128, 128);
      const { data } = ctx.getImageData(0, 0, 128, 128);
      let empty = 0;
      let opaque = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 0) empty++;
        if (data[i] >= 240) opaque++;
      }
      return empty >= 164 && opaque >= 164 && [3, 511, 65027, 65535].every((i) => data[i] === 0);
    }, `data:image/png;base64,${bytes.toString('base64')}`).catch(() => false);
    if (!ok) throw new Error('제품과 투명 배경이 모두 있는 256~4096px PNG가 필요해요.');
  } finally {
    await browser.close();
  }
}

async function createDraft(stats, candidate, { image, productsDir = path.dirname(paths.product(candidate.topic.slug)) } = {}) {
  const { topic, reviews, products } = candidate;
  const editorial = stats.source === 'editorial-concept';
  const plan = glowifPlan(topic, { editorial });
  const id = plan.cards.product_id;
  const target = path.join(productsDir, id);
  if (fs.existsSync(target)) {
    if (!glowifInfo(target)) throw new Error(`${id} 이름을 다른 제품이 이미 쓰고 있어요.`);
    return { id, status: 'existing' };
  }
  fs.mkdirSync(productsDir, { recursive: true });
  const lock = path.join(productsDir, `.${id}.lock`);
  try {
    fs.mkdirSync(lock);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('같은 Glowif 초안을 준비하는 작업이 있어요.');
    throw error;
  }
  try {
    if (fs.existsSync(target)) {
      if (!glowifInfo(target)) throw new Error(`${id} 이름을 다른 제품이 이미 쓰고 있어요.`);
      return { id, status: 'existing' };
    }
    const staged = path.join(lock, id);
    const images = path.join(staged, 'images');
    fs.mkdirSync(images, { recursive: true });
    let file = image;
    if (!file) {
      const env = codexImageEnv();
      const generation = await runCodex(lock, cutoutPrompt(topic), 360, { image: null, env });
      // 서버에선 Codex가 저장 명령을 못 돌려도 생성 폴더에 이미지가 남아요 (#140)
      file = generatedPath(generation.out, lock, { since: generation.started, env });
      if (!file) throw new Error(codexFailure(generation.out));
    }
    await checkCutout(file);
    fs.copyFileSync(file, path.join(images, 'main.png'));
    fs.writeFileSync(path.join(staged, 'input.md'), plan.input);
    fs.writeFileSync(path.join(staged, 'cards.json'), JSON.stringify(plan.cards, null, 2) + '\n');
    const marker = { source: stats.source, topic: topic.id, reviews, products, from: stats.from, to: stats.to };
    if (stats.source === 'web-search' || editorial) Object.assign(marker, { concept: topic, evidence: stats.evidence, run_id: stats.run_id });
    fs.writeFileSync(path.join(staged, MARKER), JSON.stringify(marker, null, 2) + '\n');
    const previous = process.env.CARDNEWS_PRODUCTS_DIR;
    process.env.CARDNEWS_PRODUCTS_DIR = lock;
    try {
      const inputReport = checkInput(id);
      const { report } = validate(id);
      if (inputReport.errors.length || report.errors.length) {
        printReport('제품 입력 확인', inputReport);
        printReport('구성안 검증', report);
        throw new Error('기존 프로젝트 검사에서 오류가 있어 초안을 저장하지 않았어요.');
      }
      appendEvent(id, 'input_submitted', { source: 'glowif' });
    } finally {
      if (previous === undefined) delete process.env.CARDNEWS_PRODUCTS_DIR;
      else process.env.CARDNEWS_PRODUCTS_DIR = previous;
    }
    fs.renameSync(staged, target);
    inheritGroup(target); // GPT 누끼(Codex 출력) 그룹이 따라오지 않게 (#136)
    return { id, status: 'created' };
  } finally {
    fs.rmSync(lock, { recursive: true, force: true });
  }
}

const productsRoot = () => path.dirname(paths.product('glowif-x'));

async function main() {
  const { values } = parseArgs({
    options: { daily: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, web: { type: 'boolean' }, 'make-cards': { type: 'boolean' } },
  });
  if (!values.web && !values.daily) throw new Error('사용법: npm run glowif -- --web | --daily [--dry-run] [--make-cards]');
  if (values['make-cards'] && !values.web) throw new Error('--make-cards는 --web과 함께 써요.');
  const productsDir = productsRoot();
  if (values['dry-run']) {
    console.log(JSON.stringify(researchStatus(productsDir)));
    return;
  }
  const result = await runResearch({ productsDir, createDraft, log: console.log, makeCards: values['make-cards'] });
  if (result.status === 'busy') console.log('진행 중인 Glowif 검색이 있어요.');
  if (result.status === 'failed') process.exitCode = 1;
}

if (require.main === module) main().catch((err) => { console.error(err.message); process.exitCode = 1; });

module.exports = { createDraft, cutoutPrompt, codexFailure };
