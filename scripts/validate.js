// 데이터 검증: JSON 형식, 필수 필드, 카드 수, 템플릿, 원문 근거, 글자 수, 주의 표현 + 품질 지표
// 사용법: node scripts/validate.js <제품ID> [--no-log]
//   결과는 products/<제품ID>/log.jsonl에 validate_result로 자동 기록되고,
//   품질 지표는 products/<제품ID>/output/quality.json에 저장됩니다.
const fs = require('fs');
const path = require('path');
const {
  paths, loadConfig, loadInput, normalize, countChars,
  createReport, printReport, requireProductId, moodInputOf, resolveDesign, designCatalog,
} = require('./lib/common');
const { computeQuality, formatQuality, findCautions } = require('./lib/metrics');
const { appendEvent, resultFields, shouldLog } = require('./lib/events');
const { BRAND_DESIGN, checkBrandMood } = require('./lib/brand');
const { officePreviewOf } = require('./lib/office-preview');

const STAGES = ['plan', 'copy', 'approved'];
const ROLES = ['cover', 'feature', 'usage', 'detail', 'closing'];
const EVIDENCE_REQUIRED_ROLES = ['feature', 'usage', 'detail'];

const AUTO_DESIGN = '자동 추천';
const DESIGN_SELECTORS = ['claude', 'human'];
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function validate(productId) {
  const report = createReport();
  const file = paths.product(productId, 'cards.json');

  if (!fs.existsSync(file)) {
    report.error('INPUT_MISSING', 'cards.json', '카드 구성 데이터 파일이 없어요');
    return { report, data: null };
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    report.error('PARSE_ERROR', 'cards.json', `JSON을 읽을 수 없어요: ${e.message}`);
    return { report, data: null };
  }

  const input = loadInput(productId);
  const { templates, caution } = loadConfig(input, data);
  if (!input) report.error('INPUT_MISSING', 'input.md', '원문 대조를 위한 input.md가 없어요');
  const sourceText = input ? normalize(input.productText) : '';

  // ── 최상위 필드
  if (data.product_id !== productId) {
    report.error('SCHEMA_ERROR', 'product_id', `폴더 이름(${productId})과 달라요: ${data.product_id}`);
  }
  if (!STAGES.includes(data.stage)) {
    report.error('SCHEMA_ERROR', 'stage', `${STAGES.join(' / ')} 중 하나여야 해요`);
  }
  const needCopy = data.stage === 'copy' || data.stage === 'approved';

  // ── design: 구성안에서 고른 디자인 묶음 (#74, 선택. 입력 무드가 '자동 추천'이면 필수)
  const autoDesign = input && moodInputOf(input).value === AUTO_DESIGN;
  if (data.design !== undefined) {
    const d = data.design;
    const ids = designCatalog().map((x) => x.id);
    if (!d || typeof d !== 'object' || Array.isArray(d)) {
      report.error('SCHEMA_ERROR', 'design', 'design은 { id, selected_by, reason } 객체여야 해요');
    } else {
      if (!ids.includes(d.id)) report.error('SCHEMA_ERROR', 'design.id', `묶음 목록에 없는 이름이에요: ${d.id} (${ids.join(' / ')})`);
      if (!DESIGN_SELECTORS.includes(d.selected_by)) report.error('SCHEMA_ERROR', 'design.selected_by', `${DESIGN_SELECTORS.join(' / ')} 중 하나여야 해요`);
      if (!isNonEmptyString(d.reason)) report.error('SCHEMA_ERROR', 'design.reason', '묶음을 고른 이유가 필요해요');
      const used = resolveDesign({ input, data });
      if (used.source === 'input' && used.id !== d.id) {
        report.warn('design', `입력 무드에 '${used.id}'를 직접 적어서 구성안에서 고른 '${d.id}' 대신 '${used.id}'로 만들어요`);
      }
    }
  } else if (autoDesign) {
    report.error('SCHEMA_ERROR', 'design', `입력 무드가 '${AUTO_DESIGN}'이면 구성안에서 묶음을 골라 design에 적어야 해요 (npm run check 끝의 '디자인 묶음 목록')`);
  }

  // ── brand_mood: 무드 '브랜드'면 필수 (구성안 작업이 브랜드 스냅샷·제품 사진을 보고 정함). 다른 무드에선 있어도 출력에 안 씀
  if (data.brand_mood !== undefined) checkBrandMood(data.brand_mood, report);
  else if (resolveDesign({ input, data }).id === BRAND_DESIGN) {
    report.error('SCHEMA_ERROR', 'brand_mood', `무드가 '${BRAND_DESIGN}'이면 구성안 작업에서 brand_mood(색·장면·근거)를 적어야 해요 (products/${productId}/brand/ 스냅샷, 없으면 제품 사진)`);
  }

  // ── sources: 원문 근거
  const sourceIds = new Set();
  if (!Array.isArray(data.sources) || data.sources.length === 0) {
    report.error('SCHEMA_ERROR', 'sources', '원문 근거가 1개 이상 필요해요');
  } else {
    for (const s of data.sources) {
      const where = `sources ${s.id || '(id 없음)'}`;
      if (!isNonEmptyString(s.id)) { report.error('SCHEMA_ERROR', where, 'id가 없어요'); continue; }
      if (sourceIds.has(s.id)) report.error('SCHEMA_ERROR', where, 'id가 중복돼요');
      sourceIds.add(s.id);
      if (!isNonEmptyString(s.quote)) { report.error('SCHEMA_ERROR', where, 'quote가 비어 있어요'); continue; }
      if (input && !sourceText.includes(normalize(s.quote))) {
        report.error('EVIDENCE_ERROR', where, `원문에 없는 인용이에요: "${s.quote}"`);
      }
    }
  }

  const checkEvidence = (ids, where, required) => {
    if (ids === undefined || ids === null) {
      if (required) report.error('SCHEMA_ERROR', where, '원문 근거(evidence)가 필요해요');
      return;
    }
    if (!Array.isArray(ids)) { report.error('SCHEMA_ERROR', where, 'evidence는 배열이어야 해요'); return; }
    if (required && ids.length === 0) report.error('SCHEMA_ERROR', where, '원문 근거(evidence)가 1개 이상 필요해요');
    for (const id of ids) {
      if (!sourceIds.has(id)) report.error('EVIDENCE_ERROR', where, `sources에 없는 근거 ID예요: ${id}`);
    }
  };

  // ── analysis
  const officePdf = officePreviewOf(paths.product(productId))?.pdf === true;
  const noUsage = officePdf && input && !input.info['사용 방법'];
  const a = data.analysis;
  if (!a || typeof a !== 'object') {
    report.error('SCHEMA_ERROR', 'analysis', '자료 분석 결과가 없어요');
  } else {
    if (!isNonEmptyString(a.core_message)) report.error('SCHEMA_ERROR', 'analysis.core_message', '핵심 메시지가 비어 있어요');
    checkEvidence(a.core_evidence, 'analysis.core_evidence', true);
    for (const key of ['features', 'usage']) {
      if (!Array.isArray(a[key]) || (a[key].length === 0 && !(noUsage && key === 'usage'))) {
        report.error('SCHEMA_ERROR', `analysis.${key}`, '1개 이상 필요해요');
        continue;
      }
      if (noUsage && key === 'usage' && a[key].length) {
        report.error('EVIDENCE_ERROR', 'analysis.usage', '원문에 사용 방법이 없어 비워야 해요');
      }
      a[key].forEach((item, i) => checkEvidence(item.evidence, `analysis.${key}[${i}]`, true));
    }
  }

  // ── cards
  if (!Array.isArray(data.cards) || data.cards.length === 0) {
    report.error('SCHEMA_ERROR', 'cards', '카드가 없어요');
    return { report, data };
  }
  if (input && input.cardCount !== null && data.cards.length !== input.cardCount) {
    report.error('SCHEMA_ERROR', 'cards', `카드 수가 제작 조건(${input.cardCount}장)과 달라요: ${data.cards.length}장`);
  }

  const imageFiles = new Set(input ? input.images.map((i) => i.file) : []);

  // 글자 수: 전체 기준 + 줄바꿈(\n)을 직접 넣었을 때 줄 수·한 줄 기준
  //   자동 줄바꿈은 전체 기준 안이면 maxLines 안에 들어가도록 측정해 둠 (npm run calibrate)
  //   직접 넣은 줄바꿈은 한 줄이 길면 자동으로 한 번 더 꺾여 넘칠 수 있어 따로 확인
  const checkLength = (text, maxChars, rule, fw) => {
    if (countChars(text) > maxChars) {
      report.error('CHAR_LIMIT', fw, `${countChars(text)}자 / 기준 ${maxChars}자`);
      return;
    }
    if (!text.includes('\n')) return;
    const lines = text.split('\n');
    if (rule.maxLines && lines.length > rule.maxLines) {
      report.error('CHAR_LIMIT', fw, `줄바꿈으로 ${lines.length}줄이 됐어요 / 최대 ${rule.maxLines}줄`);
      return;
    }
    lines.forEach((line, i) => {
      if (rule.maxCharsPerLine && countChars(line) > rule.maxCharsPerLine) {
        report.error('CHAR_LIMIT', fw, `${i + 1}번째 줄 ${countChars(line)}자 / 한 줄 기준 ${rule.maxCharsPerLine}자 (줄바꿈 위치를 옮기거나 줄여 주세요)`);
      }
    });
  };

  const officeHeadlines = new Set();
  data.cards.forEach((card, idx) => {
    const where = `${idx + 1}번 카드`;
    if (card.no !== idx + 1) report.error('SCHEMA_ERROR', `${where}.no`, `번호가 ${idx + 1}이어야 해요 (현재: ${card.no})`);
    if (!ROLES.includes(card.role)) report.error('SCHEMA_ERROR', `${where}.role`, `${ROLES.join(' / ')} 중 하나여야 해요`);
    if (noUsage && card.role === 'usage') report.error('EVIDENCE_ERROR', `${where}.role`, '사용 방법이 없는 PDF는 원문에 있는 정보로 카드를 구성해요');
    if (!isNonEmptyString(card.intent)) report.error('SCHEMA_ERROR', `${where}.intent`, '구성안 설명이 비어 있어요');

    const tpl = templates[card.template];
    if (!tpl || card.template.startsWith('_')) {
      report.error('SCHEMA_ERROR', `${where}.template`, `없는 템플릿이에요: ${card.template}`);
      return;
    }

    checkEvidence(card.evidence, `${where}.evidence`, EVIDENCE_REQUIRED_ROLES.includes(card.role));

    // 이미지
    if (tpl.image === 'required' && !card.image) {
      report.error('SCHEMA_ERROR', `${where}.image`, `${tpl.label} 템플릿은 이미지가 필요해요`);
    }
    if (tpl.image === 'none' && card.image) {
      report.warn(`${where}.image`, `${tpl.label} 템플릿은 이미지를 쓰지 않아요 (무시됨)`);
    }
    if (card.image && path.basename(String(card.image)) !== card.image) {
      report.error('SCHEMA_ERROR', `${where}.image`, `파일명만 쓸 수 있어요: ${card.image}`);
    } else if (card.image && input && !imageFiles.has(card.image)) {
      report.error('SCHEMA_ERROR', `${where}.image`, `입력 양식에 없는 이미지예요: ${card.image}`);
    } else if (card.image && input) {
      // 인물 사진(용도 '인물')은 3~4장 사용 장면에만, 사용권이 확인된('가능') 사진만 (초상권·광고 사용 동의)
      const img = input.images.find((i) => i.file === card.image);
      if (img?.kind === '인물') {
        if (![3, 4].includes(card.no) || card.role === 'cover' || card.role === 'closing') {
          report.error('SCHEMA_ERROR', `${where}.image`, '인물 사진은 3~4장 사용 장면 카드에만 쓸 수 있어요');
        } else if (img.usage !== '가능') {
          report.error('SCHEMA_ERROR', `${where}.image`, '인물 사진은 초상권·광고 사용 동의를 확인해 사용 가능 여부가 \'가능\'일 때만 쓸 수 있어요');
        }
      }
    }

    // 문구
    if (!needCopy) return;
    const copy = card.copy;
    if (!copy || typeof copy !== 'object') {
      report.error('SCHEMA_ERROR', `${where}.copy`, '문구가 없어요');
      return;
    }
    if (officePdf && idx > 0 && idx < data.cards.length - 1) {
      const headline = typeof copy.title === 'string' ? copy.title.toLowerCase().replace(/[\s·,:!?]/g, '') : '';
      const editorialLabel = /^(?:전면(?:에적힌|표기된|의)?제품명|한눈에보는제품정보|제품(?:정보|명|소개|상세)|패키지정보|사용방법안내)$/;
      if (editorialLabel.test(headline) || (headline && officeHeadlines.has(headline))) {
        report.error('SCHEMA_ERROR', `${where}.copy.title`, '항목 이름을 쓰거나 제목을 반복하지 말고, 자료의 구체적인 특징을 제목으로 써 주세요');
      }
      if (headline) officeHeadlines.add(headline);
    }
    for (const [field, rule] of Object.entries(tpl.fields)) {
      const v = copy[field];
      const fw = `${where}.copy.${field}`;
      if (field === 'items') {
        if (!Array.isArray(v) || v.length === 0) {
          if (rule.required) report.error('SCHEMA_ERROR', fw, '항목 배열이 필요해요');
          continue;
        }
        if (v.length > rule.maxItems) report.error('CHAR_LIMIT', fw, `항목은 최대 ${rule.maxItems}개예요 (현재 ${v.length}개)`);
        v.forEach((item, i) => {
          if (!isNonEmptyString(item)) report.error('SCHEMA_ERROR', `${fw}[${i}]`, '비어 있어요');
          else checkLength(item, rule.maxCharsPerItem, rule, `${fw}[${i}]`);
        });
        continue;
      }
      if (v === undefined || v === null || v === '') {
        if (rule.required) report.error('SCHEMA_ERROR', fw, '필수 문구가 비어 있어요');
        continue;
      }
      if (typeof v !== 'string') { report.error('SCHEMA_ERROR', fw, '문자열이어야 해요'); continue; }
      checkLength(v, rule.maxChars, rule, fw);
    }
    for (const field of Object.keys(copy)) {
      if (!(field in tpl.fields)) report.error('SCHEMA_ERROR', `${where}.copy.${field}`, `${tpl.label} 템플릿에 없는 필드예요. 출력되지 않으니 필드 이름을 확인해 주세요 (${Object.keys(tpl.fields).join(', ')})`);
    }
  });

  // 주의 표현: 표시만 하고, 그대로 둘지는 원문과 대조해 판단
  if (needCopy) {
    for (const c of findCautions(data, sourceText, caution)) {
      report.caution(`${c.card}번 카드`, `"${c.term}" (${c.category}, ${c.in_source ? '원문에도 있음' : '원문에 없음'})`);
    }
  }

  return { report, data, input };
}

// 품질 지표: JSON을 읽을 수 있고 입력 자료가 있을 때만 계산
function quality({ data, input }) {
  if (!data || !input || !Array.isArray(data.cards)) return null;
  const { templates, caution } = loadConfig(input, data);
  return computeQuality({ data, input, templates, caution });
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  const id = requireProductId(argv);
  const result = validate(id);
  const { report, data } = result;
  printReport(`데이터 검증: ${id}`, report);

  const q = quality(result);
  if (q) {
    console.log(formatQuality(q));
    const outDir = paths.product(id, 'output');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'quality.json'), JSON.stringify({ product_id: id, measured_at: new Date().toISOString(), ...q }, null, 2));
  }
  if (shouldLog(argv) && fs.existsSync(paths.product(id))) {
    const { coverage_detail, ...metrics } = q || {};
    appendEvent(id, 'validate_result', resultFields('data', report, {
      stage: data ? data.stage : null,
      metrics: q ? { ...metrics, missing_items: coverage_detail.missing.length, excluded_items: coverage_detail.excluded.length } : null,
    }));
  }
  process.exit(report.errors.length ? 1 : 0);
}

module.exports = { validate, quality, STAGES, ROLES, EVIDENCE_REQUIRED_ROLES, AUTO_DESIGN };
