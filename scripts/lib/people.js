// 3~4장 인물 사진 (12-02 멘토 피드백): 공용 인물 사진 묶음(people/)에서 카드 색과 어울리는 사진을 골라 3·4번 카드에 얹어요.
// - 사진 파일과 사용권 기록은 저장소에 올리지 않아요(.gitignore). 저장소 폴더의 people/이 있으면 그곳,
//   없으면 제품 폴더 옆 products/.people(배포 서버는 앱 폴더가 읽기 전용이라 여기). 작업실 '인물 사진' 화면에서 올리고 지워요.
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
function DIR() {
  if (process.env.CARDNEWS_PEOPLE_DIR) return process.env.CARDNEWS_PEOPLE_DIR;
  const local = path.join(paths.root, 'people');
  return fs.existsSync(local) ? local : path.join(paths.products(), '.people');
}
const USAGES = ['가능', '확인 중', '불가'];
const IMAGE_RE = /\.(png|jpe?g|webp)$/i;
const MAX_BYTES = 15 * 1024 * 1024;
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

function writeManifest(dir, list) {
  fs.writeFileSync(path.join(dir, MANIFEST), JSON.stringify(list, null, 2) + '\n');
}

/** 관리 화면용 전체 목록 ('불가' 포함) [{ file, usage, source, bytes, updated_at }] */
function listAll(dir = DIR()) {
  if (!fs.existsSync(dir)) return [];
  const meta = new Map(readManifest(dir).map((m) => [m.file, m]));
  return fs.readdirSync(dir).filter((f) => IMAGE_RE.test(f)).sort().map((file) => {
    const st = fs.statSync(path.join(dir, file));
    return { file, usage: meta.get(file)?.usage || '확인 중', source: meta.get(file)?.source || '', bytes: st.size, updated_at: st.mtime.toISOString() };
  });
}

// 올린 파일 이름 → 안전한 이름 (영문·숫자·한글·-_ 만, 겹치면 -2, -3 …)
function safeName(dir, name, ext) {
  const base = String(name || '').replace(/\.[^.]*$/, '').normalize('NFC').replace(/[^0-9A-Za-z가-힣_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'person';
  let file = `${base}.${ext}`;
  for (let n = 2; fs.existsSync(path.join(dir, file)); n++) file = `${base}-${n}.${ext}`;
  return file;
}

const fail = (status, message) => Object.assign(new Error(message), { status });

/** 사진 올리기: data는 base64(data URL 가능). PNG·JPG·WEBP, 15MB 이하. 목록(people.json)에 사용 가능 상태와 출처를 남김 */
function savePerson({ name, data, usage = '가능', source = '' }, dir = DIR()) {
  const buf = Buffer.from(String(data || '').replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) throw fail(400, '사진을 골라 주세요');
  if (buf.length > MAX_BYTES) throw fail(413, '사진은 15MB 이하만 올릴 수 있어요');
  const ext = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
    : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg'
      : buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : null;
  if (!ext) throw fail(400, 'PNG·JPG·WEBP 사진만 올릴 수 있어요');
  if (!USAGES.includes(usage)) throw fail(400, '사용 가능 상태는 가능·확인 중·불가 중 하나예요');
  fs.mkdirSync(dir, { recursive: true });
  const file = safeName(dir, name, ext);
  fs.writeFileSync(path.join(dir, file), buf);
  const list = readManifest(dir).filter((m) => m.file !== file);
  list.push({ file, usage, source: String(source || '').trim().slice(0, 200) || `작업실에서 올림 (${new Date().toISOString().slice(0, 10)})` });
  writeManifest(dir, list);
  return listAll(dir).find((p) => p.file === file);
}

function requireFile(dir, file) {
  if (!IMAGE_RE.test(String(file)) || path.basename(file) !== file || !fs.existsSync(path.join(dir, file))) throw fail(404, '사진이 없어요');
  return path.join(dir, file);
}

/** 사용 가능 상태 바꾸기 */
function setUsage(file, usage, dir = DIR()) {
  requireFile(dir, file);
  if (!USAGES.includes(usage)) throw fail(400, '사용 가능 상태는 가능·확인 중·불가 중 하나예요');
  const list = readManifest(dir);
  const item = list.find((m) => m.file === file);
  if (item) item.usage = usage; else list.push({ file, usage, source: '' });
  writeManifest(dir, list);
  return listAll(dir).find((p) => p.file === file);
}

/** 사진 지우기 (목록에서도 뺌) */
function removePerson(file, dir = DIR()) {
  fs.rmSync(requireFile(dir, file));
  writeManifest(dir, readManifest(dir).filter((m) => m.file !== file));
}

/** 쓸 수 있는 인물 사진 목록 [{ file, abs, usage, source }] ('불가' 제외) */
function listPeople(dir = DIR()) {
  if (!fs.existsSync(dir)) return [];
  const meta = new Map(readManifest(dir).map((m) => [m.file, m]));
  return fs.readdirSync(dir)
    .filter((f) => IMAGE_RE.test(f))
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
 * 인물 배치 위치 (순수 함수): 카드 오른쪽 사진 칸(panelW × card) 안에서 인물 크기·위치를 정해요.
 * 잡지 사진처럼 인물이 칸을 꽉 채우고 칸 가장자리에서 잘리게: 인물 폭이 칸보다 넓도록 키우고, 가운데 맞추고, 아래는 칸 바닥에 붙여요.
 * 원본이 작아(약 450×600) 너무 키우면 흐려져서 높이는 maxH, 배율은 maxUp까지만.
 * @returns {string} 칸 안 img의 style 값 (영역을 못 재면 '')
 */
function personFrame(bounds, size, { card = 1080, panelW = 486, minH = 760, maxH = 1000, maxUp = 2.3 } = {}) {
  if (!bounds || !size?.width || !size?.height) return '';
  const visAspect = (bounds.width * size.width) / (bounds.height * size.height);
  // 인물 영역 높이(px). 원본보다 maxUp배 넘게 키우면 깨져 보여서 그 아래로(작은 사진은 칸을 다 못 채우고 바탕 위에 서요)
  const visH = Math.min(maxH, bounds.height * size.height * maxUp, Math.max(minH, (panelW * 1.15) / visAspect));
  const h = visH / bounds.height;
  const w = h * (size.width / size.height);
  let left = panelW / 2 - (bounds.left + bounds.width / 2) * w;
  // 원본에서 잘린 쪽(인물이 사진 끝에 닿음)은 칸 밖으로 밀어 잘린 선이 안 보이게
  const visR = () => left + (bounds.left + bounds.width) * w;
  if (bounds.left + bounds.width > 0.96 && visR() < panelW + 12) left += panelW + 12 - visR();
  const top = card - (bounds.top + bounds.height) * h;
  // 원본 왼쪽이 잘린 사진(글 쪽)은 밀면 글을 가려서, 잘린 쪽을 인물 폭의 45%에 걸쳐 천천히 바탕으로 흐려요
  const fade = bounds.left < 0.04 ? `;--fl0:${(bounds.left * 100).toFixed(1)}%;--fl1:${((bounds.left + bounds.width * 0.45) * 100).toFixed(1)}%` : '';
  return `left:${Math.round(left)}px;top:${Math.round(top)}px;height:${Math.round(h)}px${fade}`;
}

module.exports = { PERSON_CARDS, USAGES, personFrame, MANIFEST, peopleDir: DIR, listPeople, listAll, savePerson, setUsage, removePerson, requireFile, pickPeople, withColors, seeded };
