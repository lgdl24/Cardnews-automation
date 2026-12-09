// 참고 이미지는 Git 밖에 두고, 경로 대신 내용으로 신선도를 판단한다.
const fs = require('fs');
const path = require('path');
const STYLE_FILES = {
  'office-1': 'reel-DfzDROCPWGT.png',
  'office-2': 'reel-DfUKBXwhO2o.png',
  'office-3': 'DfmKmW2G3nl-1.png',
  'office-4': 'reel-DgPWatiPZ4o.png',
  'office-5': 'reel-DgXA_9Pv_DU.png',
};
function styleRefOf(kind, dir = process.env.AI_STYLE_REFS) {
  if (!dir) return null;
  for (const name of [`${kind}.png`, STYLE_FILES[kind]].filter(Boolean)) {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) return file;
  }
  return null;
}
module.exports = { STYLE_FILES, styleRefOf };
