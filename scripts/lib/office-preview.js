const path = require('path');
const { readJson } = require('./common');

const officePreviewPath = (dir) => path.join(dir, '.office-preview.json');
function officePreviewOf(dir) {
  try { return readJson(officePreviewPath(dir)); } catch { return null; }
}

module.exports = { officePreviewPath, officePreviewOf };
