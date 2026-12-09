// 제품 자료와 내보내기 복사본을 함께 정리해요. 삭제 전 파일 이름을 바꿔 목록에서 숨기고,
// 목록 갱신에 실패하면 원래 위치로 복구해요.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

function removeProduct({ id, productDir, reportsDir, exportConfigFile, webIndexFile }) {
  const staged = [];
  const updates = [];
  const tag = `.delete-${randomUUID()}`;

  function updateList(file) {
    if (!fs.existsSync(file)) return;
    const original = fs.readFileSync(file);
    const data = JSON.parse(original.toString('utf8'));
    const projects = data.projects.filter((project) => project.id !== id || project.kind === 'eval');
    if (projects.length === data.projects.length) return;
    updates.push({
      file, original, next: JSON.stringify({ ...data, projects }, null, 2) + '\n',
      mode: fs.statSync(file).mode & 0o777, changed: false,
    });
  }

  function stage(file) {
    if (!fs.existsSync(file)) return;
    const hidden = path.join(path.dirname(file), `${tag}-${staged.length}`);
    fs.renameSync(file, hidden);
    staged.push({ file, hidden });
  }

  function replace(update, content) {
    const temporary = path.join(path.dirname(update.file), `${tag}-${path.basename(update.file)}`);
    try {
      fs.writeFileSync(temporary, content, { flag: 'wx', mode: update.mode });
      fs.renameSync(temporary, update.file);
    } finally {
      fs.rmSync(temporary, { force: true });
    }
  }

  // 검사할 목록은 먼저 읽어요. 깨진 목록을 무시하고 제품만 지우지 않아요.
  updateList(exportConfigFile);
  updateList(webIndexFile);
  const index = fs.existsSync(webIndexFile) ? JSON.parse(fs.readFileSync(webIndexFile, 'utf8')) : null;
  const reports = fs.existsSync(reportsDir) ? fs.readdirSync(reportsDir, { withFileTypes: true }).filter((entry) => {
    if (!entry.isFile() || !entry.name.endsWith('.json')) return false;
    try {
      return JSON.parse(fs.readFileSync(path.join(reportsDir, entry.name), 'utf8')).product_id === id;
    } catch {
      return false;
    }
  }) : [];

  try {
    stage(productDir);
    if (!index?.projects.some((project) => project.id === id && project.kind === 'eval')) {
      stage(path.join(path.dirname(webIndexFile), 'projects', id));
    }
    for (const report of reports) stage(path.join(reportsDir, report.name));
    for (const update of updates) {
      replace(update, update.next);
      update.changed = true;
    }
  } catch (error) {
    for (const update of updates.filter(({ changed }) => changed).reverse()) replace(update, update.original);
    for (const { file, hidden } of staged.reverse()) fs.renameSync(hidden, file);
    throw error;
  }

  for (const { hidden } of staged) fs.rmSync(hidden, { recursive: true, force: true, maxRetries: 3 });
}

module.exports = { removeProduct };
