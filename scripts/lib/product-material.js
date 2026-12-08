// 제품 자료 화면: 사람이 올린 PDF의 앞쪽 페이지를 그림으로 보관 (products/<id>/reference/page-01.jpg …)
//   - 카드 글자나 원문 근거로 쓰지 않고, AI 카드가 이 제품만의 색·배경·소품·분위기를 따라가도록 첨부하는 데만 씀
//   - 웹(오피스 PDF 시작)이 pdf.js로 페이지를 그려 보내고, 작업실 API가 저장함
const fs = require('fs');
const path = require('path');

const MATERIAL_DIR = 'reference';
const MAX_PAGES = 3;
const MAX_PAGE_BYTES = 4 * 1024 * 1024;
const PAGE_RE = /^page-\d{2}\.(png|jpe?g)$/i;

const materialDir = (productDir) => path.join(productDir, MATERIAL_DIR);

function materialPages(productDir) {
  const dir = materialDir(productDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => PAGE_RE.test(f)).sort().slice(0, MAX_PAGES).map((f) => path.join(dir, f));
}

function decodePage(data, n) {
  const buf = Buffer.from(String(data || '').replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) throw Object.assign(new Error(`PDF ${n}쪽 그림이 비어 있어요`), { status: 400 });
  if (buf.length > MAX_PAGE_BYTES) throw Object.assign(new Error(`PDF ${n}쪽 그림이 너무 커요 (4MB 이하)`), { status: 413 });
  const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const jpg = buf[0] === 0xff && buf[1] === 0xd8;
  if (!png && !jpg) throw Object.assign(new Error(`PDF ${n}쪽 그림이 PNG·JPG가 아니에요`), { status: 400 });
  return { buf, ext: png ? 'png' : 'jpg' };
}

// pages: base64 문자열 배열. 새로 받으면 이전 페이지를 모두 바꿈 (빈 배열이면 지움)
function writeMaterialPages(productDir, pages) {
  const list = [].concat(pages || []);
  if (list.length > MAX_PAGES) throw Object.assign(new Error(`PDF 페이지 그림은 ${MAX_PAGES}장까지예요`), { status: 400 });
  const decoded = list.map((data, i) => decodePage(data, i + 1));
  const dir = materialDir(productDir);
  fs.rmSync(dir, { recursive: true, force: true });
  if (!decoded.length) return [];
  fs.mkdirSync(dir, { recursive: true });
  return decoded.map(({ buf, ext }, i) => {
    const file = path.join(dir, `page-${String(i + 1).padStart(2, '0')}.${ext}`);
    fs.writeFileSync(file, buf);
    return file;
  });
}

module.exports = { MATERIAL_DIR, MAX_PAGES, materialDir, materialPages, writeMaterialPages };
