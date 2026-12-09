// 참고 이미지는 Git 밖에 두고, 경로 대신 내용으로 신선도를 판단한다.
const fs = require('fs');
const path = require('path');
const { styleRefsDir } = require('./style-refs');
const STYLE_FILES = {
  'office-1': 'reel-DfzDROCPWGT.png',
  'office-2': 'reel-DfUKBXwhO2o.png',
  'office-3': 'DfmKmW2G3nl-1.png',
  'office-4': 'reel-DgPWatiPZ4o.png',
  'office-5': 'reel-DgXA_9Pv_DU.png',
};
// 폴더는 brandSeries와 같은 규칙(AI_STYLE_REFS → 없으면 ~/cardnews-refs/drmelaxin, 'off'면 끔)으로 찾음.
//   (환경변수만 보면 5장 세트로 판단하고도 참고·자료판 없이 예전 요청문으로 그려짐)
function styleRefOf(kind, dir = styleRefsDir()) {
  if (!dir) return null;
  for (const name of [`${kind}.png`, STYLE_FILES[kind]].filter(Boolean)) {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) return file;
  }
  return null;
}
module.exports = { STYLE_FILES, styleRefOf };
