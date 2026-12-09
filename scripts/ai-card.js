// AI 디자인 카드 (기본은 첫·마지막, 오피스 PDF 제작은 전체): GPT 이미지로 디자인하고 제품은 원본 사진을 잠금
// 사용법: node scripts/ai-card.js <제품ID> [--card N] [--stale] [--tries 3]   (npm run ai-card -- <제품ID>)
//   --stale : 아직 없거나 문구가 바뀐 카드만 (작업실이 문구·출력 작업 뒤 자동으로 부름)
//
// 흐름 (카드마다)
//   1. 제품 사진 누끼(투명 PNG면 알파, 아니면 테두리 단색 배경 제거)를 정해진 자리에 놓은 바탕(base.png)과 요청문을 만듦
//   2. 로컬 Codex CLI로 이미지 편집: `codex exec -i base.png` ($imagegen, ChatGPT 로그인 사용량 — API 키 불필요)
//   3. 제품 잠금 검사: AI 결과의 제품 자리를 원본과 비교 (색 차이·이동량). 어긋나면 다시 생성 (--tries까지)
//   4. 원본 제품 픽셀을 같은 자리에 다시 덮어 1080px PNG 저장 → 최종본의 제품은 항상 원본 사진
// 출력: products/<id>/output/ai-card/card-NN.png, ai-card.json(카드별 시도·점수·문구 key), work/(바탕·요청문·AI 원본)
//       성공한 카드는 output/png/card-NN.png(최종 카드)에 넣고, 템플릿 출력은 ai-card/template-card-NN.png로 보관
// 문구는 cards.json의 승인 문구만 넣음. AI가 그린 글자가 정확한지는 사람(또는 다음 단계 검사)이 확인해야 함 → text_checked=false
// 환경변수: CODEX_BIN(기본 codex), CHROMIUM_PATH, AI_CARD_TIMEOUT(초, 기본 360)
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { paths, loadInput, readJson, requireProductId, inheritGroup } = require('./lib/common');
const { officePreviewOf } = require('./lib/office-preview');
const { pad, launchBrowser } = require('./lib/card-html');
const { cardKey, staleTargets, applyAiCards, aiTargets, freshRecord, restoreOfficeTemplates, fullSeries } = require('./lib/ai-cards');
const { materialPages } = require('./lib/product-material');
const { stampProduct } = require('./lib/ai-disclosure');

const BASE = 1024; // AI에 주는 바탕 크기
const FINAL = 1080;
// 판정 기준: 제품 안쪽 평균 색 차이 ≤ 18, 이동 ≤ 4px (시험 12장: 4~13점·최대 2px, 어긋난 경우 28점·24px)
const LOCK = { maxDiff: 18, maxShift: 4, search: 24, step: 2 };
const LAYOUT = {
  cover: { h: 0.5, cx: 0.5, bottom: 0.92, maxw: 0.52, text: 'top 38% of the image, centered', role: 'card-news cover' },
  closing: { h: 0.56, cx: 0.7, bottom: 0.9, maxw: 0.42, text: 'left 50% of the image, left-aligned, vertically centered', role: 'closing card of a card-news set' },
  'office-1': { h: .53, cx: .73, bottom: .92, maxw: .35, text: 'hero cover with the headline on the left and a sculpted light field on the right' },
  'office-2': { h: .43, cx: .31, bottom: .80, maxw: .34, text: 'feature spread with the headline right-aligned, and a cropped architectural plane on the left' },
  'office-3': { text: 'asymmetrical editorial spread, with the title upper left and an abstract material or color study filling the bottom right' },
  'office-4': { text: 'two-step or two-detail composition with large type and distinct zones, using non-literal shapes only as needed' },
  'office-5': { text: 'typographic closing with a wide accent plane, a single clear statement, and an echo of the cover lighting' },
};

function textLines(copy, { kicker = false } = {}) {
  const out = [];
  if (copy.badge) out.push(`- ${kicker ? 'small unboxed kicker' : 'small rounded badge'}: ${copy.badge}`);
  const t = String(copy.title || '').split('\n').filter(Boolean);
  if (t.length) out.push(`- headline (${t.length} line${t.length > 1 ? 's' : ''}):\n${t.map((x) => `    ${x}`).join('\n')}`);
  if (copy.subtitle) out.push(`- subtitle: ${copy.subtitle.replace(/\n/g, ' ')}`);
  if (copy.caption) out.push(`- caption: ${copy.caption.replace(/\n/g, ' ')}`);
  if (Array.isArray(copy.items)) copy.items.forEach((item) => out.push(`- text item: ${item}`));
  return out.join('\n');
}

// 3~4장(사용 장면)은 얼굴 없는 손·피부 장면만 허용해요. 실제 인물·연예인 닮은꼴·전문가·의료 연출은 금지 (개정 화장품법 13조①4, 초상권)
const HANDS_SCENE = new Set(['office-3', 'office-4']);
const HANDS_RULE = 'You may show one cropped close-up of hands or a small skin area (back of the hand, cheek edge) gently applying or holding a neutral texture to suggest the moment of use. Never show a face, eyes or an identifiable person, never imitate a real person or celebrity, and never show doctors, white coats, clinics, needles, skin conditions or before/after comparisons.';

// 브랜드 실제 카드 참고 (AI_STYLE_REFS 폴더, 저장소 밖). 장마다 가까운 실제 카드 한 장을 첨부해 사진·글자 문법을 맞춤
// 폴더에 kind 이름 파일(office-1.png …)이 있으면 그걸, 없으면 아래 기본 이름을 씀 (닥터멜락신 공식 인스타, 2026-12-07)
// 공유 도우미는 카드별 명시 파일과 기존 이름을 같은 우선순위로 찾습니다.
const { STYLE_FILES, styleRefOf } = require('./lib/ai-style-reference');
const STYLE_BOX = {
  'office-1': { h: 0.8, cx: 0.64, bottom: 0.96, maxw: 0.5 },
  // main의 제품 잠금 실험에서 안정적으로 통과한 위치를 유지합니다.
  'office-2': { h: 0.8, cx: 0.64, bottom: 0.96, maxw: 0.5 },
};

// 장마다 다른 카드 형식 (닥터멜락신 캐러셀처럼: 제품 히어로 → 색 면 → 나눠 찍은 근거 컷 → 정보 패널 → 색 면 마무리)
//   색·포인트 색·글꼴·빛의 질감은 표지와 같게, 형식·카메라 거리·글자 자리는 장마다 다르게 (2026-12-09 피드백: 5장이 비슷한 컷의 연속)
//   장면 내용은 제품 핵심 소구점에서 정한 아트 디렉션 (예전엔 버블·구슬, 글자 자리까지 고정 → 2026-12-08 피드백)
//   형식은 장 역할의 기본값이고, 장면에 무엇을 찍을지는 그 장 문구가 정함 (2026-12-09 피드백: 문구와 사진이 따로 놂)
const STYLE_LAYOUT = {
  'office-1': 'cover. Format: product hero. The big product stands on the set built from the art direction, with a real soft shadow. The scene shows the situation or contrast this card\'s headline asks about. Text block in the lower left or upper left, whichever is calmer. This card sets the palette, point color, light quality and type for the whole series.',
  'office-2': 'answer card. Format: color field. The same big product against a seamless backdrop in the point color, as strong as the product material itself uses it (a full saturated field only when the package or PDF pages show that color boldly; otherwise a light tint, or a bold color block over part of a light frame), with a crisp cast shadow and a single touch of its formula on the floor plane. Shape the light and the touch of formula so they visibly carry this card\'s answer. Text block in the upper left, in white or a light tint if the field is dark. It must read as a clearly different photograph from the cover. Never place anything in front of the product.',
  'office-3': 'proof card. Format: split frame, two photographs stacked edge to edge (top and bottom halves), one per group of items. Each half is an extreme macro of exactly what its items name: the formula texture, the key ingredient, or a tight detail of this product\'s package (cap, pump, nozzle, tube tip) copied from the product photo when an item names that part. Thin dark callout lines ending in a small dot link each item to the thing it names.',
  'office-4': 'how-to card. Format: steps on formula. A clean, bright full-bleed macro of the formula in motion (a pour, a drip, a fold, or swatches laid in the order of the steps), with the list typeset directly on the calm part of the photo, each item on its own line with its first words bold, like step captions. No panels or boxes, no product package, no people.',
  'office-5': 'closing card. Format: color statement. A full-bleed field of the point color, in the strength the product material uses it, with one sweeping ribbon of the formula crossing it, in light that echoes the cover, shaped to echo this card\'s last line. Headline in white or a light tint, a little larger than on the other cards, in the upper left or top center. No product package, no props.',
};

const MATERIAL_DIRECTION = `Art direction from the observed Dr.Melaxin carousel and reel frames:
- Visual richness comes from one large photographic subject, edge cropping, directional light, contact shadows and near/far focus, not extra UI ornaments. Give each card a different visual weight while keeping the same family of light and type.
- Keep a quiet area behind text within the scene, rather than a detached white label pasted over it. White studio scenes can be rich through scale and shadow; do not fill every card with the same saturated bubbles.
- Material highlights should be broad and physically coherent, with subtle irregularity and a believable meniscus. Avoid chrome-like plastic cream, cartoon foam, floating stock props, radial halos and confetti.
- Use the reference's balance of neutral tones and one line accent. Keep actual package colors unchanged. Do not tint a cream or liquid to match the accent or claim its generated appearance is the real product texture.
- Separate an unboxed small kicker, a compact bold Korean sans-serif headline and a lighter supporting line. Give only one key phrase visual emphasis; never invent a new claim, name, number or decorative word.
- Use beads or capsules only when they appear in the attached style reference and the product material supports them.
- Reference imagery supplies art direction only. Do not transfer its text, logo, product, person, before/after, ingredient or scientific claims into this card.`;


// 사진과 문구 맞추기: 사진에 나오는 것마다 이 장 문구의 근거가 있어야 하고, 콜아웃 선은 이름 붙인 바로 그것을 가리킴
const PICTURE_MATCH = `Picture and words must tell the same thing. Read this card's approved words below before you plan the picture, and make the picture show what they say:
- If a word names something that can be seen (a texture, an ingredient, a part of the package such as a cap or a pump, a time of day, a contrast such as night and morning, a step of use), show that thing.
- Every main subject in the picture must be explained by a word on this card. Do not add a subject the words do not mention, even if it fits the product's world.
- If the headline is built on a contrast or a pair (two times, two states, two ingredients, before and after), both sides must be visible in the picture, for example two clearly different lights, colors or materials meeting across the frame, with the product or formula on the side the answer belongs to. A single mood with only one side shown is wrong.
- If an item names a part of the package (a pump, a cap, a dropper, a tube tip), that part must appear as a sharp macro copied from the product photo, and its line points at it.
- A callout line must point at the very thing its label names. A label that names something that cannot be photographed (a volume, a plan, a goal, a number) gets no line and sits as plain text.`;

// 아트 디렉션: 정해 둔 대응표(아침 → 욕실 등) 없이, 매번 이 제품의 PDF 소구점·제품 컷에서 새로 정함 (2026-12-09 피드백)
//   닥터멜락신 카드에서는 완성도·연출 방식만 따름
const ART_DIRECTION = `Art direction: decide it fresh for this product. Do not reach for a stock scene associated with a word in the brief (a morning, a shower, a bathroom, a routine).
1. Find the key selling point in the attached product photo, the PDF pages when they are attached, and the facts below: what the PDF pages put first, the visual they already show (a background color, a set, a texture styling, an ingredient), and what the product cut looks like (package color, material, finish, shape).
2. Invent one visual idea that only this product could have: show that specific selling point through its own texture, its own key ingredient, its own package color and finish, and the light that suits them. Two products with similar words in their briefs must still end up with clearly different sets, palettes and compositions.
3. Shoot it with the finish of the brand style reference: premium commercial beauty photography, mostly bright and clean (white or a light tint of the product palette, soft light with real shadows and highlights), one big hero subject, color coming from the product and its formula, nothing cheap or homely. Use a darker or more dramatic set only when the product cut or the PDF pages themselves look that way; the product material wins over the reference whenever they disagree. Keep the set minimal (a seamless backdrop, a surface, the formula); build a bigger set only when the material shows one.
4. The palette, point color, light quality and type you choose here carry through the whole series; the later cards each use their own format and composition, so do not rely on one set for everything.`;

// 제품 무드: 카테고리·설명·특징·사진 설명 (원문 그대로, 장면 소품을 고르는 데만 씀. 카드 글자로 쓰지 않음)
function keyPoint(info) {
  const first = [].concat(info['주요 특징'] || []).flatMap((x) => String(x).split('\n')).map((x) => x.replace(/^\s*[-*]\s*/, '').trim()).find(Boolean);
  return first || '';
}

function productMood(input) {
  if (!input) return '';
  const info = input.info || {};
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const lines = [
    info['제품명'] && `- product: ${clip(info['제품명'], 60)}`,
    info['카테고리'] && `- category: ${clip(info['카테고리'], 40)}`,
    // 자료 읽기가 '주요 특징' 맨 위에 자료가 가장 앞세우는 문장(핵심 소구점)을 둠 (extract-input.js)
    keyPoint(info) && `- key selling point: ${clip(keyPoint(info), 160)}`,
    info['제품 설명'] && `- description: ${clip(info['제품 설명'], 200)}`,
    info['주요 특징'] && `- key facts: ${clip(info['주요 특징'], 300)}`,
    ...(input.images || []).filter((i) => i.kind === '제품' && i.desc).slice(0, 2).map((i) => `- product photo: ${clip(i.desc, 80)}`),
  ].filter(Boolean);
  return lines.join('\n');
}

// 두 참고의 역할을 나눔: 제품 자료판(제품 컷·PDF 페이지) = 이 제품만의 무드, 닥터멜락신 실제 카드 = 카드뉴스 문법·완성도
function buildStylePrompt(kind, copy, withProduct, hasReference, mood = '', hasMaterial = false) {
  const order = [withProduct && 'the locked product photo', hasMaterial && 'the product material board (this product\'s own photo and the pages of its PDF)', 'the brand style reference', hasReference && 'the cover of this series'].filter(Boolean);
  const files = order.map((name, i) => `Attachment ${i + 1} is ${name}.`).join(' ');
  const product = withProduct
    ? 'Keep the product exactly where it is in the product photo: same position, size, silhouette, colors and label. Do not redraw, duplicate, move or cover it, and keep text and props away from it.'
    : 'Do not draw the whole bottle, jar, tube or package, any logo, or any person. A tight macro of one part of the package is allowed only when this card\'s words name that part, and then it must match the product photo exactly.';
  const cover = hasReference ? 'Use the cover of this series only for its palette, point color, light quality and type style, so the five cards read as one brand. Do not repeat its composition, set, camera distance or text position: this card has its own format, described above, like a different page of the same magazine story.' : ART_DIRECTION;
  const source = hasMaterial
    ? 'The product material board decides the mood. Study the product cut and the PDF pages: the package colors, the brand accent color, any photos, and what the pages say about the product concept, its key ingredient, its texture and the scene or moment the brand wants to show. Build every scene from that, so this series clearly belongs to this product and could not be mistaken for another brand\'s. If the material has a signature look (a background color, a set, a light quality, a styling of the formula), carry it into the card. The pages are source material only: never copy their text, logos, layout boxes or white document look, and never show the pages themselves.'
    : 'Read the mood from the product photo and the product facts below.';
  return `$imagegen Create one square card for a five-card skincare Instagram carousel. Save only ./out.png.
${files}
${product}
${source}
${MATERIAL_DIRECTION}
Product mood (source material, for choosing the scene only; never write these words on the card):
${mood || '- not given: read the mood from the product photo and the approved words'}
Build the scene from this product's own world: its real formula texture (oil, lotion, cream, gel, foam, powder…), its key ingredients in natural form (flowers, seeds, fruit, leaves…), the feel of its package (color, material, finish) and the moment it is used. Choose props that fit this product; do not use bubbles, spheres or beads unless the product material or facts point to them. Everyday props (a towel, a basin, a mirror, a shelf) are not a default: use one only when it genuinely belongs to this product's moment and makes the picture better, styled like a premium editorial set, never as clutter or a home snapshot.
The brand style reference gives only the card-news grammar, not the mood: high-end commercial photography, a frame full from edge to edge, one bold point color, small precise type and a compact text block. It must never look like an empty white page or a plain template. Do not copy its words, product, logo, people, props or colors.
Color: take the palette from ${hasMaterial ? 'the product material board (package and PDF pages)' : 'the product\'s package'}. Its main color is the single point color; the rest stays in harmonious tones of that material. No unrelated colors.
This card is the ${STYLE_LAYOUT[kind]}
${PICTURE_MATCH}
${cover}
Typography like the reference: small and precise, never poster-sized. A small kicker line, a bold modern Korean sans-serif headline where only the key word is in the point color, and a small line under it. Keep the whole text block compact, under a third of the card, in the place this card's format gives, never over the product.
It must look photographed, not generated: no illustrations, no flat vector shapes, no cartoon 3D, no icons, no frames or boxes beyond what this card's format asks for, no other products or packages, no people or hands.
Typeset only these exact approved words. Preserve spelling and do not add claims, numbers, people, healthcare imagery, logos or other text:
${textLines(copy, { kicker: true })}
Use the image tool for the image and reply only with ./out.png.`;
}

function buildOfficePrompt(kind, copy, withProduct, hasReference, hasStyle = false, mood = '', hasMaterial = false) {
  if (hasStyle && STYLE_LAYOUT[kind]) return buildStylePrompt(kind, copy, withProduct, hasReference, mood, hasMaterial);
  const hands = HANDS_SCENE.has(kind);
  const source = withProduct
    ? 'The first attachment is the locked original product photo. Preserve its exact position, size, silhouette, material color and label; keep text and effects away from it.'
    : hands
      ? `Use abstract materials and typography. Do not draw a bottle, jar, package or visual that implies an unverified product attribute. ${HANDS_RULE}`
      : 'Use abstract materials and typography. Do not draw a bottle, jar, package, person or visual that implies an unverified product attribute.';
  const reference = hasReference
    ? 'Use the reference cover only for the palette, typography family, visual contrast and lighting. Ignore its layout, product content and text.'
    : 'Establish a restrained premium skincare editorial identity using the visible package colors when supplied, luminous neutral lighting and one strong accent.';
  return `$imagegen Create a square slide for one coordinated five-card skincare editorial. Save only ./out.png.
${source}
${reference}
Use the same bold modern Korean sans-serif, clear hierarchy, accent and lighting throughout the series. For this individual slide, use this composition: ${LAYOUT[kind].text}. Use designed negative space and simple depth rather than repeated boxes or a plain text sheet.
${MATERIAL_DIRECTION}
Typeset only these exact approved words. Preserve spelling and do not add claims, ${hands ? 'faces, endorsements' : 'people'}, healthcare imagery, logos or other text:
${textLines(copy, { kicker: true })}
Use the image tool for the image and reply only with ./out.png.`;
}

function buildPrompt(kind, copy) {
  const L = LAYOUT[kind];
  return `$imagegen Edit the attached image and save the result as ./out.png in the current folder (square, 1:1).

THE PRODUCT IS LOCKED. The attached image already contains the real product photo. Keep it EXACTLY as it is:
same position, same size, same angle, same shape, same colors, same label and printed text.
Do NOT redraw, retouch, recolor, relight, rotate, scale, move, crop or duplicate the product.
Do NOT place any text, objects, hands, liquid, flowers or effects in front of or overlapping the product.
Only change what is around it.

Replace the plain gray background with a premium skincare ad scene (${L.role}) whose colors harmonize with the product's own packaging colors.
Add a soft natural contact shadow under the product so it sits on a surface. The scene must not contain any other product, bottle, tube or packaging.

Add this Korean text EXACTLY, spelled exactly as written, nothing more, in the ${L.text}:
${textLines(copy)}
Typography: clean modern Korean sans-serif, bold headline, high contrast and easy to read. The text must not touch the product.
Do not add any other words, numbers, claims, logos, watermarks or people.
Nothing medical: no doctors, pharmacists or experts, no white coats, clinics, hospitals, pharmacies or medical equipment.

Use ONLY the built-in image generation tool, in a single generation. Do not write or run any code or scripts, do not draw text or composite images yourself, and do not post-process the generated image. Just copy the generated file to ./out.png.

When done, reply with only: ./out.png`;
}

// 제품 상자(바탕 기준): 높이 비율로 맞추고 넓으면 폭 기준으로 줄임
function productBox(kind, w, h, size = BASE, L = LAYOUT[kind]) {
  let ph = Math.round(size * L.h);
  let pw = Math.round((w * ph) / h);
  if (pw > size * L.maxw) { pw = Math.round(size * L.maxw); ph = Math.round((h * pw) / w); }
  return { x: Math.round(size * L.cx - pw / 2), y: Math.round(size * L.bottom - ph), w: pw, h: ph };
}

// 제품 잠금 점수: ai·orig는 같은 크기(w×h) RGBA, mask는 w×h (1=제품 안쪽). ai는 상자 주변 pad만큼 넓게(aw×ah) 받음
function lockScore({ ai, aw, orig, mask, w, h, pad: P }) {
  let best = null;
  const at = (dx, dy) => {
    let sum = 0;
    let n = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        const o = (y * w + x) * 4;
        const a = ((y + P + dy) * aw + (x + P + dx)) * 4;
        sum += Math.abs(ai[a] - orig[o]) + Math.abs(ai[a + 1] - orig[o + 1]) + Math.abs(ai[a + 2] - orig[o + 2]);
        n += 3;
      }
    }
    return n ? sum / n : 255;
  };
  for (let dy = -P; dy <= P; dy += LOCK.step) {
    for (let dx = -P; dx <= P; dx += LOCK.step) {
      const d = at(dx, dy);
      if (!best || d < best.diff) best = { diff: d, dx, dy };
    }
  }
  const diff = Math.round(best.diff * 10) / 10;
  const ok = diff <= LOCK.maxDiff && Math.abs(best.dx) <= LOCK.maxShift && Math.abs(best.dy) <= LOCK.maxShift;
  return { ok, diff, shift: [best.dx, best.dy] };
}

// 옮겨진 제품 허용: 모양·색은 같고(차이 기준 그대로) 이동이 검사 범위 안쪽(가장자리 값이면 더 멀리 갔을 수 있어 제외)
function movedOk({ diff, shift }) {
  return diff <= LOCK.maxDiff && Math.abs(shift[0]) < LOCK.search && Math.abs(shift[1]) < LOCK.search;
}

// codex 출력에서 생성된 이미지 경로 (Codex가 결과를 따로 손대도 AI 원본으로 검사)
// 찾는 순서: 출력에 적힌 경로 → 작업 폴더 out.png → Codex 생성 이미지 폴더
// 서버 격리 실행(bwrap)이 막히면 Codex가 경로도 out.png도 못 남겨서, 이미지는 생성 폴더에만 있어요
function generatedPath(output, cwd, { since, env = process.env } = {}) {
  // Windows 경로(C:\...\generated_images\...)도 찾음
  const text = String(output);
  const m = text.match(/(?:[A-Za-z]:)?[\\/][^\s"'`]*generated_images[\\/][^\s"'`]*\.png/);
  if (m && fs.existsSync(m[0])) return m[0];
  const out = path.join(cwd, 'out.png');
  if (fs.existsSync(out)) return out;
  const home = env.CODEX_HOME || (env.HOME && path.join(env.HOME, '.codex'));
  if (!home) return null;
  const root = path.join(home, 'generated_images');
  const pngsIn = (dir) => {
    try {
      return fs.readdirSync(dir).filter((name) => /\.png$/i.test(name)).map((name) => path.join(dir, name));
    } catch {
      return [];
    }
  };
  const newest = (files) => files
    .map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
    .filter((hit) => since === undefined || hit.mtime >= since)
    .sort((a, b) => b.mtime - a.mtime)[0]?.file || null;
  // 이번 실행의 세션 폴더가 출력에 있으면 그 폴더만 봐요 (동시에 도는 다른 작업 이미지를 집지 않게)
  const session = text.match(/session id:\s*([0-9a-f-]{36})/i);
  if (session) {
    const hit = newest(pngsIn(path.join(root, session[1])));
    if (hit) return hit;
  }
  if (since === undefined) return null;
  let dirs = [];
  try {
    dirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(root, d.name));
  } catch {
    return null;
  }
  return newest(dirs.flatMap(pngsIn));
}

// 기본 codex 실행 파일: CODEX_BIN → (Windows) npm 설치 위치의 codex.js → 'codex'
// Windows는 npm 설치가 codex.cmd라 spawn이 'codex'를 못 찾음(ENOENT)
function defaultCodexBin(env = process.env, platform = process.platform, exists = fs.existsSync) {
  if (env.CODEX_BIN) return env.CODEX_BIN;
  if (platform === 'win32' && env.APPDATA) {
    const js = path.win32.join(env.APPDATA, 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
    if (exists(js)) return js;
  }
  return 'codex';
}

// image: 함께 넘길 바탕 그림(작업 폴더 기준). null이면 그림 없이 새로 만듦 (ai-bg.js 배경)
function codexImageEnv(env = process.env) {
  const allow = ['HOME', 'PATH', 'TMPDIR', 'TMP', 'TEMP', 'USER', 'LOGNAME', 'LANG', 'LC_ALL', 'CODEX_HOME', 'CODEX_BIN', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot'];
  return Object.fromEntries(allow.filter((key) => env[key] !== undefined).map((key) => [key, env[key]]));
}

function runCodex(cwd, prompt, timeoutSec, { image = 'base.png', material = null, style = null, reference = null, env = process.env } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const bin = defaultCodexBin(env);
    const args = ['exec', '--skip-git-repo-check', '-s', 'workspace-write', ...[image, material, style, reference].filter(Boolean).flatMap((file) => ['-i', file])];
    // .js면 node로 실행 (Windows는 .js를 직접 실행하지 못함)
    const [cmd, cmdArgs] = /\.[cm]?js$/i.test(bin) ? [process.execPath, [bin, ...args]] : [bin, args];
    const child = spawn(cmd, cmdArgs, { cwd, env });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutSec * 1000);
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out: String(e.message), sec: 0 }); });
    child.on('close', (code) => {
      clearTimeout(timer);
      fs.writeFileSync(path.join(cwd, 'codex.log'), out);
      resolve({ code, out, started, sec: Math.round((Date.now() - started) / 1000) });
    });
    child.stdin.end(prompt);
  });
}

// 브라우저 안 그림 작업 (누끼·바탕·잠금 검사용 픽셀·최종 합성)
const PAGE_FNS = `
window.loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('이미지를 못 읽었어요')); i.src = src; });
window.canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
window.toB64 = (c) => c.toDataURL('image/png').split(',')[1];
window.cutout = async (src) => {
  const img = await loadImg(src);
  const c = canvasOf(img.naturalWidth, img.naturalHeight); const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height); const p = d.data; const W = c.width, H = c.height;
  let transparent = false;
  for (let i = 3; i < p.length; i += 4) if (p[i] < 250) { transparent = true; break; }
  if (transparent) { for (let i = 3; i < p.length; i += 4) p[i] = p[i] >= 200 ? 255 : 0; }
  else {
    // 테두리에서 시작해 배경색과 비슷한 픽셀만 지움 (흰·단색 배경 제품 사진)
    const bg = [p[0], p[1], p[2]]; const seen = new Uint8Array(W * H); const st = [];
    const near = (k) => Math.abs(p[k*4]-bg[0]) + Math.abs(p[k*4+1]-bg[1]) + Math.abs(p[k*4+2]-bg[2]) < 36;
    for (let x = 0; x < W; x++) { st.push(x, (H-1)*W + x); } for (let y = 0; y < H; y++) { st.push(y*W, y*W + W-1); }
    while (st.length) { const k = st.pop(); if (seen[k] || !near(k)) continue; seen[k] = 1; p[k*4+3] = 0;
      const x = k % W, y = (k / W) | 0; if (x > 0) st.push(k-1); if (x < W-1) st.push(k+1); if (y > 0) st.push(k-W); if (y < H-1) st.push(k+W); }
  }
  g.putImageData(d, 0, 0);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p[(y*W+x)*4+3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error('제품 사진에서 제품을 찾지 못했어요');
  const o = canvasOf(x1-x0+1, y1-y0+1); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return { b64: toB64(o), w: o.width, h: o.height };
};
window.makeBase = async (cut, box, size) => {
  const c = canvasOf(size, size); const g = c.getContext('2d'); g.fillStyle = 'rgb(226,226,230)'; g.fillRect(0, 0, size, size);
  g.drawImage(await loadImg('data:image/png;base64,' + cut), box.x, box.y, box.w, box.h); return toB64(c);
};
window.lockData = async (cut, gen, box, pad) => {
  const F = ${FINAL};
  const ai = canvasOf(F, F); ai.getContext('2d').drawImage(await loadImg(gen), 0, 0, F, F);
  const prod = canvasOf(box.w, box.h); const pg = prod.getContext('2d'); pg.drawImage(await loadImg('data:image/png;base64,' + cut), 0, 0, box.w, box.h);
  const pd = pg.getImageData(0, 0, box.w, box.h).data;
  // 가장자리를 4px 깎은 제품 안쪽만 비교
  const m = new Uint8Array(box.w * box.h); const A = (x, y) => x >= 0 && y >= 0 && x < box.w && y < box.h && pd[(y*box.w+x)*4+3] > 200;
  for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) m[y*box.w+x] = A(x,y) && A(x-4,y) && A(x+4,y) && A(x,y-4) && A(x,y+4) ? 1 : 0;
  const region = ai.getContext('2d').getImageData(box.x - pad, box.y - pad, box.w + 2*pad, box.h + 2*pad).data;
  const enc = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  return { ai: enc(new Uint8Array(region.buffer)), orig: enc(new Uint8Array(pd.buffer)), mask: enc(m) };
};
// 제품 자료판: 제품 컷과 PDF 페이지를 높이 맞춰 한 줄로 (흰 여백). AI가 이 제품만의 색·배경·소품을 보게 함
window.makeBoard = async (srcs) => {
  const H = 900, G = 24; const imgs = []; for (const s of srcs) imgs.push(await loadImg(s));
  const ws = imgs.map((i) => Math.round(i.naturalWidth * H / i.naturalHeight));
  let W = ws.reduce((a, b) => a + b, 0) + G * (imgs.length + 1); const k = Math.min(1, 2400 / W);
  const c = canvasOf(Math.round(W * k), Math.round((H + 2 * G) * k)); const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  let x = G; imgs.forEach((i, n) => { g.drawImage(i, x * k, G * k, ws[n] * k, H * k); x += ws[n] + G; });
  return toB64(c);
};
window.finalize = async (cut, gen, box) => {
  const F = ${FINAL}; const c = canvasOf(F, F); const g = c.getContext('2d');
  g.drawImage(await loadImg(gen), 0, 0, F, F);
  if (cut) g.drawImage(await loadImg('data:image/png;base64,' + cut), box.x, box.y, box.w, box.h);
  return toB64(c);
};`;

function scaleBox(b, k) {
  return { x: Math.round(b.x * k), y: Math.round(b.y * k), w: Math.round(b.w * k), h: Math.round(b.h * k) };
}

async function makeCard({ page, card, kind, cut, dir, pdir, office, reference, mood = '', material = null, tries, timeoutSec, log }) {
  const style = office ? styleRefOf(kind) : null;
  if (!style) material = null; // 자료판은 브랜드 참고 요청문만 설명함
  const box = cut && productBox(kind, cut.w, cut.h, BASE, (style && STYLE_BOX[kind]) || LAYOUT[kind]);
  const finalBox = box && scaleBox(box, FINAL / BASE);
  const prompt = office ? buildOfficePrompt(kind, card.copy || {}, Boolean(cut), Boolean(reference), Boolean(style), mood, Boolean(material)) : buildPrompt(kind, card.copy || {});
  const record = { no: card.no, kind, key: cardKey(card, pdir), ok: false, file: null, text_checked: false, tries: [] };
  for (let t = 1; t <= tries; t++) {
    const cwd = path.join(dir, 'work', `card-${pad(card.no)}-try${t}`);
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.mkdirSync(cwd, { recursive: true });
    if (cut) fs.writeFileSync(path.join(cwd, 'base.png'), Buffer.from(await page.evaluate(([c, b, s]) => window.makeBase(c, b, s), [cut.b64, box, BASE]), 'base64'));
    if (reference) fs.copyFileSync(reference, path.join(cwd, 'reference.png'));
    if (style) fs.copyFileSync(style, path.join(cwd, 'style.png'));
    if (material) fs.writeFileSync(path.join(cwd, 'material.png'), Buffer.from(material, 'base64'));
    fs.writeFileSync(path.join(cwd, 'prompt.txt'), prompt);
    log(`  ${card.no}번 ${t}차 생성 중… (보통 1~2분)`);
    const r = await runCodex(cwd, prompt, timeoutSec, { image: cut ? 'base.png' : null, material: material ? 'material.png' : null, style: style ? 'style.png' : null, reference: reference ? 'reference.png' : null, env: office ? codexImageEnv() : process.env });
    const gen = generatedPath(r.out, cwd);
    const attempt = { try: t, sec: r.sec, exit: r.code };
    if (!gen) {
      const limited = /capacity|usage limit/i.test(r.out);
      attempt.error = limited ? 'AI 사용량 초과(잠시 뒤 다시)' : r.code === -1 ? 'Codex를 실행하지 못했어요' : '생성된 이미지가 없어요';
      record.tries.push(attempt);
      log(`  ${card.no}번 ${t}차: ${attempt.error}`);
      // 사용량 초과는 다시 해도 같은 결과라 바로 멈춤 (run도 남은 장을 건너뜀)
      if (limited) { record.usageLimit = true; break; }
      if (r.code === -1) break;
      continue;
    }
    fs.copyFileSync(gen, path.join(cwd, 'gen.png'));
    inheritGroup(path.join(cwd, 'gen.png'));
    const src = 'data:image/png;base64,' + fs.readFileSync(gen).toString('base64');
    try {
      if (cut) {
        const P = LOCK.search;
        const d = await page.evaluate(([c, g, b, p]) => window.lockData(c, g, b, p), [cut.b64, src, finalBox, P]);
        const score = lockScore({
          ai: Buffer.from(d.ai, 'base64'), aw: finalBox.w + 2 * P, orig: Buffer.from(d.orig, 'base64'),
          mask: Buffer.from(d.mask, 'base64'), w: finalBox.w, h: finalBox.h, pad: P,
        });
        // 브랜드 참고 모드: GPT가 장면에 맞춰 제품을 조금 옮기면(검사 범위 안) 원본 제품을 옮긴 자리에 그대로 덮음
        if (style && !score.ok) score.ok = movedOk(score);
        Object.assign(attempt, score);
        log(`  ${card.no}번 ${t}차: 제품 ${score.ok ? '유지' : '어긋남'} (차이 ${score.diff}, 이동 ${score.shift.join(',')})`);
        if (!score.ok) continue;
      }
      const file = `card-${pad(card.no)}.png`;
      const placed = cut && attempt.shift ? { ...finalBox, x: finalBox.x + attempt.shift[0], y: finalBox.y + attempt.shift[1] } : finalBox;
      const result = await page.evaluate(([c, g, b]) => window.finalize(c, g, b), [cut?.b64, src, placed]);
      fs.writeFileSync(path.join(dir, file), Buffer.from(result, 'base64'));
      Object.assign(record, { ok: true, file });
    } catch (error) {
      attempt.error = error.message;
    } finally {
      record.tries.push(attempt);
    }
    if (!record.ok) continue;
    break;
  }
  return record;
}

// 제품 자료판 재료: 제품 사진 원본(배경째) + PDF 페이지 그림 (reference/page-NN). 하나도 없으면 null
function materialSources(pdir, photo) {
  const files = [photo && path.join(pdir, 'images', photo), ...materialPages(pdir)].filter((f) => f && fs.existsSync(f));
  return files.map((f) => `data:${/\.png$/i.test(f) ? 'image/png' : 'image/jpeg'};base64,${fs.readFileSync(f).toString('base64')}`);
}
async function materialBoard(page, pdir, photo) {
  const srcs = materialSources(pdir, photo);
  if (!srcs.length) return null;
  try {
    return await page.evaluate((list) => window.makeBoard(list), srcs);
  } catch {
    return null;
  }
}

async function run(id, { only = null, staleOnly = false, tries = 3, log = console.log } = {}) {
  const pdir = paths.product(id);
  const data = readJson(path.join(pdir, 'cards.json'));
  if (!['copy', 'approved'].includes(data.stage)) throw new Error(`문구 작업 뒤에 쓸 수 있어요 (지금 단계: ${data.stage})`);
  const cards = data.cards || [];
  // 전체 장을 한 세트로: 오피스 PDF 제작, 또는 닥터멜락신 참고 5장 (scripts/lib/style-refs.js)
  const office = fullSeries(pdir);
  if (office && data.stage === 'approved') throw new Error('승인한 카드 세트의 이미지는 다시 만들 수 없어요.');
  const apply = () => {
    const result = applyAiCards(pdir, cards);
    if (office && result.applied.length) {
      stampProduct(pdir, { productId: id, cards, imageCards: result.applied, only: result.applied, skillVersion: readJson(paths.config('skill-version.json')).version });
    }
    return result;
  };
  const nos = aiTargets(cards, pdir);
  const targets = nos.map((no, i) => {
    const card = cards.find((c) => c.no === no);
    return [card, office ? `office-${Math.min(i + 1, 5)}` : i === 0 ? 'cover' : 'closing'];
  });
  let list = only ? targets.filter(([c]) => c.no === only) : targets;
  if (staleOnly) { const st = staleTargets(pdir, cards); list = list.filter(([c]) => st.includes(c.no)); }
  if (!list.length && staleOnly) return { report: null, results: [], applied: apply() };
  if (!list.length) throw new Error(only ? `${only}번은 AI 카드 대상(${nos.join('·')}번)이 아니에요` : '카드가 없어요');
  const dir = path.join(pdir, 'output', 'ai-card');
  fs.mkdirSync(dir, { recursive: true });
  const reportFile = path.join(dir, 'ai-card.json');
  const prev = fs.existsSync(reportFile) ? readJson(reportFile) : { cards: [] };
  // 5장 세트는 한 번에 바뀌어야 함: 예전 세트가 있는데 일부만 실패하면 새 표지 + 예전 장이 섞이므로, 시작 전 상태로 되돌림
  //   (--card N으로 한 장만 다시 만들 때는 해당 장만 바뀌는 게 의도라 제외.
  //    처음 만드는 중이면 섞일 예전 세트가 없으니 성공한 장은 남겨 두고 다음에 나머지만 만듦)
  //   AI 카드·최종 카드(output/png) 모두 보관: 아래 restoreOfficeTemplates가 최종 카드를 템플릿으로 바꿔 둠
  const keep = (file) => ({ file, data: fs.existsSync(file) ? fs.readFileSync(file) : null });
  const snapshot = office && !only && prev.cards.some((c) => c.ok) ? {
    report: keep(reportFile),
    files: targets.flatMap(([c]) => [path.join(dir, `card-${pad(c.no)}.png`), path.join(pdir, 'output', 'png', `card-${pad(c.no)}.png`)]).map(keep),
  } : null;
  if (office && !freshRecord(pdir, cards[0], prev) && list[0][0].no !== cards[0].no) list.unshift(targets[0]);
  if (officePreviewOf(pdir)) restoreOfficeTemplates(pdir, prev);
  const input = loadInput(id);
  const mood = office ? productMood(input) : '';
  const officePhoto = office
    ? input?.images.find((image) => image.kind === '제품' && image.usage === '가능')?.file || cards.find((c) => c.image)?.image
    : null;
  const timeoutSec = Number(process.env.AI_CARD_TIMEOUT || 360);
  const browser = await launchBrowser();
  const results = [];
  let material;
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><title>ai-card</title>');
    await page.addScriptTag({ content: PAGE_FNS });
    for (const [card, kind] of list) {
      const needsCover = office && card.no !== cards[0].no;
      const cover = needsCover ? freshRecord(pdir, cards[0], prev) : null;
      if (needsCover && !cover) {
        log('표지 디자인을 완성하지 못해서 나머지 장은 같은 템플릿 세트로 유지해요.');
        break;
      }
      const imgName = office ? (card.no <= 2 ? officePhoto : null) : card.image || cards.find((c) => c.image)?.image;
      if (!imgName && !office) throw new Error(`${card.no}번 카드에 제품 사진이 없어요`);
      let cut = null;
      if (imgName) {
        const imgFile = path.join(pdir, 'images', imgName);
        const mime = /\.png$/i.test(imgName) ? 'image/png' : 'image/jpeg';
        cut = await page.evaluate((s) => window.cutout(s), `data:${mime};base64,${fs.readFileSync(imgFile).toString('base64')}`);
      }
      const reference = cover ? path.join(dir, cover.file) : null;
      if (office && material === undefined) material = await materialBoard(page, pdir, officePhoto);
      const result = await makeCard({ page, card, kind, cut, dir, pdir, office, reference, mood, material, tries, timeoutSec, log });
      results.push(result);
      prev.cards = [...prev.cards.filter((c) => c.no !== result.no), result].sort((a, b) => a.no - b.no);
      fs.writeFileSync(reportFile + '.tmp', JSON.stringify({ product_id: id, made_at: new Date().toISOString(), lock: LOCK, cards: prev.cards }, null, 2) + '\n');
      fs.renameSync(reportFile + '.tmp', reportFile);
      if (result.usageLimit) {
        log('AI 사용량이 다 찼어요. 남은 장은 건너뛰어요. 잠시 뒤 다시 해 주세요.');
        break;
      }
    }
  } finally {
    await browser.close();
  }
  if (snapshot && (results.length < list.length || results.some((r) => !r.ok))) {
    for (const { file, data } of [...snapshot.files, snapshot.report]) {
      if (data) fs.writeFileSync(file, data);
      else fs.rmSync(file, { force: true });
    }
    log('일부 장을 만들지 못해서 예전 카드 세트를 그대로 뒀어요.');
    return { report: snapshot.report.data ? readJson(reportFile) : null, results, applied: { applied: [], stale: [] }, kept: true };
  }
  // 최종 카드(output/png)에 바로 넣음. 템플릿 출력은 output/ai-card/template-card-NN.png로 보관
  return { report: readJson(reportFile), results, applied: apply() };
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  const id = requireProductId(argv);
  const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
  run(id, { only: opt('--card') ? Number(opt('--card')) : null, staleOnly: argv.includes('--stale'), tries: Number(opt('--tries') || 3) })
    .then(({ results, applied }) => {
      if (!results.length) console.log('새로 만들 AI 카드가 없어요 (문구가 그대로예요).');
      if (applied && applied.applied.length) console.log(`최종 카드에 넣음: ${applied.applied.join('·')}번 (output/png)`);
      for (const r of results) console.log(`${r.no}번: ${r.ok ? `완료 → output/ai-card/${r.file}` : '실패'} (시도 ${r.tries.length}번)`);
      if (results.length) console.log('[주의] AI가 그린 문구가 cards.json과 같은지 확인해 주세요.');
      process.exit(results.every((r) => r.ok) ? 0 : 1);
    })
    .catch((e) => { console.error(`[오류] ${e.message}`); process.exit(2); });
}

module.exports = { buildPrompt, buildOfficePrompt, buildStylePrompt, productMood, materialSources, styleRefOf, STYLE_FILES, movedOk, HANDS_SCENE, textLines, defaultCodexBin, codexImageEnv, runCodex, productBox, lockScore, generatedPath, LAYOUT, LOCK, PAGE_FNS, run };
