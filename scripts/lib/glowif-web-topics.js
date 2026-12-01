const { findCautions } = require('./metrics');
const { isIP } = require('node:net');
const { findInstructionLike } = require('./input-form');
const caution = require('../../config/caution-expressions.json');

const ISSUES = Object.freeze({
  'sticky-finish': '끈적이는 마무리',
  'strong-scent': '강하게 느껴지는 향',
  'layer-pilling': '바른 뒤 제형이 밀림',
  'greasy-finish': '번들거리거나 무겁게 남음',
  'uneven-spread': '고르게 펴 바르기 어려움',
  'leaky-pack': '용기에서 내용물이 샘',
  'awkward-dispensing': '필요한 양을 덜기 어려움',
  'leftover-in-pack': '용기에 남은 내용물을 쓰기 어려움',
  'awkward-opening': '뚜껑을 열거나 닫기 어려움',
  'white-cast': '피부에 하얗게 보임',
  'short-feel': '촉촉한 사용감이 오래 남지 않음',
  'messy-storage': '도구나 용기를 보관하기 불편함',
});
const CONTEXTS = Object.freeze({
  general: '일상 사용',
  morning: '아침 또는 메이크업 준비',
  night: '저녁 사용',
  layering: '다른 제품과 겹쳐 바름',
  travel: '이동하거나 휴대함',
  shower: '세안 또는 샤워 직후',
  'end-of-pack': '용기를 거의 다 씀',
  outdoors: '외출하거나 야외 활동을 함',
});

const LEGACY_CONTEXT = { 'sticky-finish': 'morning', 'strong-scent': 'general', 'layer-pilling': 'layering' };
const matchesTopic = (a, b) => a.issue === b.issue && (a.context === b.context || a.context === 'general' || b.context === 'general');

function ideaOf(info) {
  if (!info) return null;
  if (info.source === 'web-search') return { issue: info.concept.issue, context: info.concept.context };
  if (Object.hasOwn(LEGACY_CONTEXT, info.topic)) return { issue: info.topic, context: LEGACY_CONTEXT[info.topic] };
  return null;
}

// 프리미엄 출력 글자 수 기준 안에서 5장 문구 후보를 만들 수 있는 가상 제품 설정만 받아요.
const FIELD_LIMITS = { name: 19, situation: 20, feature: 20, detail: 20, package: 28, closing: 20, closingAnswer: 42, imageBrief: 240 };
function conceptOf(value, { issue, context }) {
  if (!value || !Object.hasOwn(ISSUES, issue) || !Object.hasOwn(CONTEXTS, context)) return null;
  const fields = {};
  for (const [name, max] of Object.entries(FIELD_LIMITS)) {
    const s = clean(value[name], max);
    if (!s) return null;
    fields[name] = s;
  }
  if (fields.name.length + fields.feature.length + 3 > 42 || /[?？!！]/u.test(fields.closing + fields.closingAnswer)) return null;
  if (!Array.isArray(value.steps) || value.steps.length !== 2) return null;
  const steps = value.steps.map((s) => clean(s, 28));
  if (steps.some((s) => !s)) return null;
  const texts = [...Object.values(fields), ...steps];
  if (texts.some((s) => /\d|https?:|[<>\x00-\x1f]/iu.test(s) || findInstructionLike(s).length)) return null;
  if (findCautions({ cards: [{ no: 1, copy: { items: texts } }] }, '', caution).length) return null;
  const id = `${issue}-${context}`;
  return { ...fields, steps, id, slug: `web-${id}`, label: ISSUES[issue], issue, context };
}

function clean(value, max) {
  if (typeof value !== 'string') return null;
  const s = value.normalize('NFC').trim();
  return s.length && s.length <= max && !/[\r\n\x00-\x1f]/u.test(s) ? s : null;
}

function publicUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !url.hostname.includes('.') || isIP(url.hostname) ||
        /\.(local|localhost|internal|test|example|invalid)$/i.test(url.hostname)) return null;
    for (const name of [...url.searchParams.keys()]) {
      if (/^utm_|^(ref|source|trackingCd|fbclid|gclid|cmpid)$/i.test(name)) url.searchParams.delete(name);
    }
    url.searchParams.sort();
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}

module.exports = { ISSUES, CONTEXTS, FIELD_LIMITS, clean, publicUrl, matchesTopic, ideaOf, conceptOf };
