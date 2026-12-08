// 브랜드 실제 카드 참고 (닥터멜락신 실무 무드, #156)
//   - 참고 폴더: AI_STYLE_REFS(환경변수) → 없으면 ~/cardnews-refs/drmelaxin. 'off'면 끔. 브랜드 자산이라 저장소 밖에만 둠
//   - 참고 폴더가 있고 입력이 무드·브랜드 URL로 다른 무드를 고르지 않았으면 5장 모두 GPT가 실제 카드를 참고해 그림
const fs = require('fs');
const os = require('os');
const path = require('path');
const { resolveDesign, parseInput } = require('./common');

const DEFAULT_DIR = path.join(os.homedir(), 'cardnews-refs', 'drmelaxin');
const SERIES_DESIGN = '실무';

function styleRefsDir(env = process.env) {
  if (env.AI_STYLE_REFS === 'off') return null;
  const dir = env.AI_STYLE_REFS || DEFAULT_DIR;
  return fs.existsSync(dir) ? dir : null;
}

// 이 제품이 닥터멜락신 참고 5장 대상인지: 참고 폴더가 있고, 묶음이 실무거나 아무 묶음도 정하지 않았을 때
function brandSeries(productDir, env = process.env) {
  if (!productDir || !styleRefsDir(env)) return false;
  try {
    const input = parseInput(fs.readFileSync(path.join(productDir, 'input.md'), 'utf8'));
    const file = path.join(productDir, 'cards.json');
    const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    const { id, source } = resolveDesign({ input, data });
    return id === SERIES_DESIGN || source === 'default';
  } catch {
    return false;
  }
}

module.exports = { DEFAULT_DIR, SERIES_DESIGN, styleRefsDir, brandSeries };
