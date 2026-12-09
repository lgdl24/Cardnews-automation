// AI 디자인 카드를 최종 카드에 넣는 공통 규칙 (브라우저 없이)
//   - 기본은 첫·마지막 카드, 오피스 PDF 제작은 전체 (aiTargets)
//   - 신선도: 카드 문구·사진·템플릿으로 만든 key가 AI 카드를 만들 때와 같아야 씀 (문구를 고치면 다시 만들어야 함)
//   - 적용: output/png/card-NN.png 를 AI 카드로 바꾸고, 템플릿 출력은 output/ai-card/template-card-NN.png 로 보관
//   render.js(다시 출력해도 AI 카드 유지), ai-card.js(만든 뒤 바로 적용), 작업실이 같이 씀
const { officePreviewOf } = require('./office-preview');
const { inheritGroup } = require('./common');
const crypto = require('crypto');
const { samePng } = require('./ai-disclosure');
const fs = require('fs');
const path = require('path');

const { brandSeries } = require('./style-refs');
const { materialPages } = require('./product-material');

const pad = (n) => String(n).padStart(2, '0');

// 전체 장을 한 세트로 GPT가 그리는지: 오피스 PDF 제작, 또는 닥터멜락신 참고 5장(style-refs.js)
function fullSeries(productDir) {
  return Boolean(productDir) && (officePreviewOf(productDir)?.pdf === true || brandSeries(productDir));
}

function aiTargets(cards, productDir) {
  const list = cards || [];
  if (fullSeries(productDir)) return list.map((c) => c.no);
  const first = list[0];
  const last = list[list.length - 1];
  return [first, last].filter((c, i, arr) => c && arr.indexOf(c) === i).map((c) => c.no);
}

function cardKey(card, productDir) {
  const body = JSON.stringify({ copy: card.copy || {}, image: card.image || null, template: card.template || null });
  const hash = crypto.createHash('sha1').update(body);
  if (fullSeries(productDir)) {
    hash.update(`office-series-v1:${card.no}:${card.role}`);
    // 아트 디렉션·실제 참고 이미지가 바뀌면 --stale도 재생성 대상으로 인식. 기존 파일·승인은 지우지 않음.
    hash.update(fs.readFileSync(path.join(__dirname, '..', 'ai-card.js')));
    hash.update(fs.readFileSync(path.join(__dirname, 'ai-style-reference.js')));
    const { styleRefOf } = require('./ai-style-reference');
    const style = styleRefOf(`office-${card.no}`);
    if (style) hash.update(fs.readFileSync(style));
    if (brandSeries(productDir)) hash.update('drmx-style-v9'); // v2: 장면을 제품 무드에서 고름, v3: 제품 자료판(제품 컷·PDF 페이지) 첨부, v4: 소구점에서 아트 디렉션·글자 자리, v5: 고정 예시 없이 자료에서 장면을 새로 정하고 생활 소품 대신 연출 세트, v6: 장마다 다른 카드 형식, v7: 사진이 그 장 문구를 보여 줌, v8: 대비 제목은 양쪽 다, 패키지 부분은 접사로, v9: 밝은 기본 톤·색 세기는 제품 자료 따름·4장 패널 대신 제형 위 단계
    for (const page of materialPages(productDir)) hash.update(fs.readFileSync(page));
    const cover = JSON.parse(fs.readFileSync(path.join(productDir, 'cards.json'), 'utf8')).cards[0];
    hash.update(JSON.stringify(cover?.copy || {}));
    if (cover && cover.no !== card.no) {
      const reference = path.join(aiDirOf(productDir), `card-${pad(cover.no)}.png`);
      if (fs.existsSync(reference)) hash.update(fs.readFileSync(reference));
    }
    const photo = path.join(productDir, 'images', 'pdf-product.png');
    if (fs.existsSync(photo)) hash.update(fs.readFileSync(photo));
  }
  return hash.digest('hex').slice(0, 12);
}

const aiDirOf = (productDir) => path.join(productDir, 'output', 'ai-card');

function readReport(productDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(aiDirOf(productDir), 'ai-card.json'), 'utf8'));
  } catch {
    return null;
  }
}

// 지금 문구와 맞는 AI 카드 기록 (없으면 null)
function freshRecord(productDir, card, report = readReport(productDir)) {
  if (!report || !Array.isArray(report.cards)) return null;
  const r = report.cards.find((c) => c.no === card.no);
  if (!r || !r.ok || !r.file || r.key !== cardKey(card, productDir)) return null;
  return fs.existsSync(path.join(aiDirOf(productDir), r.file)) ? r : null;
}

// 아직 AI 카드가 없거나 문구가 바뀐 대상 카드 번호
function staleTargets(productDir, cards) {
  const report = readReport(productDir);
  return aiTargets(cards, productDir).filter((no) => !freshRecord(productDir, cards.find((c) => c.no === no), report));
}

// 출력 PNG에는 AI 표시 메타데이터(XMP)를 넣으므로 그림만 비교
const sameFile = samePng;

function restoreOfficeTemplates(productDir, report = readReport(productDir)) {
  const dir = aiDirOf(productDir);
  const pngDir = path.join(productDir, 'output', 'png');
  for (const rec of report?.cards || []) {
    if (!rec.ok || !/^card-\d{2}\.png$/.test(rec.file || '')) continue;
    const final = path.join(pngDir, rec.file);
    const backup = path.join(dir, `template-${rec.file}`);
    if (fs.existsSync(backup) && sameFile(final, path.join(dir, rec.file))) {
      fs.copyFileSync(backup, final);
      inheritGroup(final);
    }
  }
}

// output/png 에 AI 카드 넣기. only: 이 번호들만 (render.js --card N)
function applyAiCards(productDir, cards, { only = null } = {}) {
  const pngDir = path.join(productDir, 'output', 'png');
  const dir = aiDirOf(productDir);
  const report = readReport(productDir);
  const applied = [];
  const stale = [];
  const office = Boolean(officePreviewOf(productDir));
  const numbers = aiTargets(cards, productDir);
  if (office) {
    const incomplete = cards.filter((card) => !freshRecord(productDir, card, report) ||
      !fs.existsSync(path.join(pngDir, `card-${pad(card.no)}.png`))).map(({ no }) => no);
    if (incomplete.length) {
      restoreOfficeTemplates(productDir, report);
      return { applied, stale: incomplete };
    }
  }
  for (const no of numbers) {
    if (!office && only && !only.includes(no)) continue;
    const card = cards.find((c) => c.no === no);
    const rec = freshRecord(productDir, card, report);
    if (!rec) { stale.push(no); continue; }
    const target = path.join(pngDir, `card-${pad(no)}.png`);
    const ai = path.join(dir, rec.file);
    if (!fs.existsSync(target)) continue; // 템플릿 출력이 먼저 있어야 함 (비교·되돌리기용)
    if (!sameFile(target, ai)) {
      fs.copyFileSync(target, path.join(dir, `template-card-${pad(no)}.png`));
      fs.copyFileSync(ai, target);
      inheritGroup(target); // GPT 이미지(Codex 작업 폴더) 그룹이 따라오지 않게 (#136)
      inheritGroup(path.join(dir, `template-card-${pad(no)}.png`));
    }
    applied.push(no);
  }
  return { applied, stale };
}

// output/png 에 지금 AI 카드가 들어가 있는 번호 (화면 표시)
function appliedNumbers(productDir, cards) {
  const report = readReport(productDir);
  return aiTargets(cards, productDir).filter((no) => {
    const rec = freshRecord(productDir, cards.find((c) => c.no === no), report);
    return rec && sameFile(path.join(productDir, 'output', 'png', `card-${pad(no)}.png`), path.join(aiDirOf(productDir), rec.file));
  });
}

module.exports = { fullSeries, aiTargets, cardKey, readReport, freshRecord, staleTargets, applyAiCards, appliedNumbers, restoreOfficeTemplates };
