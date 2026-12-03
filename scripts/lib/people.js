// 3~4장 인물 사진 (12-02 멘토 피드백): 공용 인물 사진 묶음(people/)에서 카드 색과 어울리는 사진을 골라 3·4번 카드에 얹어요.
// - 사진 파일과 사용권 기록은 저장소에 올리지 않아요(.gitignore). 각자 컴퓨터의 people/ 폴더에만 둬요.
// - people/people.json: [{ "file", "usage": "가능|확인 중|불가", "source": "출처·동의 근거" }]. 목록에 없는 사진은 '확인 중'.
// - '불가'는 쓰지 않고, '가능'이 아니면 카드에는 얹되 게시 점검(publish-check)이 게시를 막아요.
// - 고르기: 사진 대표 색과 카드 색(primary·accent)의 색상 차이가 작은 사진 3장 중 제품ID로 정한 무작위 1장.
//   같은 제품은 다시 출력해도 같은 사진, 3·4번은 서로 다른 사진.
const fs = require('fs');
const path = require('path');
const { paths } = require('./common');
const { hexToRgb, rgbToHsl, representativeColor, readPixels } = require('./color-mood');

const PERSON_CARDS = [3, 4];
// CARDNEWS_PEOPLE_DIR: 다른 폴더를 쓰거나(시험), 없는 경로로 꺼요
const DIR = () => process.env.CARDNEWS_PEOPLE_DIR || path.join(paths.root, 'people');
const MANIFEST = 'people.json';

function readManifest(dir) {
  const file = path.join(dir, MANIFEST);
  if (!fs.existsSync(file)) return [];
  try {
    const list = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** 쓸 수 있는 인물 사진 목록 [{ file, abs, usage, source }] ('불가' 제외) */
function listPeople(dir = DIR()) {
  if (!fs.existsSync(dir)) return [];
  const meta = new Map(readManifest(dir).map((m) => [m.file, m]));
  return fs.readdirSync(dir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .sort()
    .map((file) => ({ file, abs: path.join(dir, file), usage: meta.get(file)?.usage || '확인 중', source: meta.get(file)?.source || '' }))
    .filter((p) => p.usage !== '불가');
}

// 문자열 → 0~1 (같은 제품은 같은 값)
function seeded(text) {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10007) / 10007;
}

const hueOf = (hex) => (hex ? rgbToHsl(hexToRgb(hex))[0] : null);
const hueGap = (a, b) => (a === null || b === null ? 180 : Math.min(Math.abs(a - b), 360 - Math.abs(a - b)));

/**
 * 3·4번 카드에 얹을 사진 고르기 (순수 함수)
 * @param {{ pool: {file:string, hex:string|null}[], color: object, productId: string, cardNos: number[] }} o
 * @returns {Map<number, string>} 카드 번호 → 파일명
 */
function pickPeople({ pool, color, productId, cardNos }) {
  const picks = new Map();
  if (!pool.length) return picks;
  const targets = [hueOf(color?.primary), hueOf(color?.accent)].filter((h) => h !== null);
  const score = (p) => {
    const h = hueOf(p.hex);
    return targets.length ? Math.min(...targets.map((t) => hueGap(h, t))) : 0;
  };
  const ranked = [...pool].sort((a, b) => score(a) - score(b) || a.file.localeCompare(b.file));
  const used = new Set();
  for (const no of cardNos.filter((n) => PERSON_CARDS.includes(n))) {
    const left = ranked.filter((p) => !used.has(p.file));
    const pickFrom = (left.length ? left : ranked).slice(0, 3);
    const choice = pickFrom[Math.floor(seeded(`${productId}#${no}`) * pickFrom.length)];
    used.add(choice.file);
    picks.set(no, choice.file);
  }
  return picks;
}

/** 브라우저로 사진 대표 색을 읽어 pool에 hex를 붙임 */
async function withColors(page, people) {
  const out = [];
  for (const p of people) {
    let hex = null;
    let frame = null;
    try {
      const { pixels, bounds, size } = await readPixels(page, p.abs, { withBounds: true });
      hex = representativeColor(pixels).hex;
      frame = personFrame(bounds, size);
    } catch { hex = null; }
    out.push({ ...p, hex, frame });
  }
  return out;
}

/**
 * 인물 배치 위치 (순수 함수): 누끼의 실제 인물 영역(bounds, 0~1)을 기준으로 카드(1080) 안 크기·위치와 번짐 범위를 정해요.
 * 사진마다 여백이 달라도 인물이 오른쪽 가운데(x≈690)에 오고, 아래는 카드 밖으로 살짝 잘리며, 가장자리는 인물 영역 기준으로 흐려져요.
 * @returns {string} img의 style 값 (영역을 못 재면 '')
 */
function personFrame(bounds, size, { card = 1080, centerX = 690, maxW = 760 } = {}) {
  if (!bounds || !size?.width || !size?.height) return '';
  const visAspect = (bounds.width * size.width) / (bounds.height * size.height);
  const visH = Math.min(card, maxW / visAspect); // 인물 영역 높이(px). 카드 높이까지만 — 머리 위가 잘리지 않게(위 50px 여유)
  const h = visH / bounds.height;
  const w = h * (size.width / size.height);
  const left = centerX - (bounds.left + bounds.width / 2) * w;
  const top = card + 50 - (bounds.top + bounds.height) * h;
  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  return [
    `left:${Math.round(left)}px`, `top:${Math.round(top)}px`, `height:${Math.round(h)}px`,
    `--mx:${pct(bounds.left + bounds.width / 2)}`, `--my:${pct(bounds.top + bounds.height * 0.42)}`,
    `--mw:${pct(bounds.width * 0.53)}`, `--mh:${pct(bounds.height * 0.66)}`,
    `--ft0:${pct(bounds.top)}`, `--ft1:${pct(bounds.top + bounds.height * 0.16)}`,
    `--fl0:${pct(bounds.left)}`, `--fl1:${pct(bounds.left + bounds.width * 0.22)}`,
    `--fr0:${pct(1 - bounds.left - bounds.width)}`, `--fr1:${pct(1 - bounds.left - bounds.width * 0.74)}`,
  ].join(';');
}

module.exports = { PERSON_CARDS, personFrame, MANIFEST, peopleDir: DIR, listPeople, pickPeople, withColors, seeded };
