const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { defaultCodexBin, codexImageEnv } = require('../ai-card');

// 검색은 별도 빈 작업 폴더에서 실행해요. 모델이 돌리는 셸과 플러그인은 꺼 두고 Codex의 검색 기록만 확인해요.
async function codexJson(prompt, schema, { web = true, timeout = 150_000 } = {}) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'glowif-web-'));
  const schemaFile = path.join(cwd, 'schema.json');
  const resultFile = path.join(cwd, 'result.json');
  try {
    fs.writeFileSync(schemaFile, JSON.stringify(schema), { mode: 0o600 });
    const env = codexImageEnv();
    const bin = defaultCodexBin(env);
    const args = [
      'exec', '--skip-git-repo-check', '--ephemeral', '--ignore-user-config', '--sandbox', 'read-only',
      '--disable', 'shell_tool', '--disable', 'plugins', '--disable', 'multi_agent',
      '-c', `web_search="${web ? 'live' : 'disabled'}"`, '-c', 'check_for_update_on_startup=false',
      '--json', '--output-schema', schemaFile, '--output-last-message', resultFile, '-',
    ];
    const [cmd, argv] = /\.[cm]?js$/i.test(bin) ? [process.execPath, [bin, ...args]] : [bin, args];
    const stream = await new Promise((resolve, reject) => {
      const child = spawn(cmd, argv, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
      let out = '';
      let err = '';
      let expired = false;
      const timer = setTimeout(() => {
        expired = true;
        child.kill('SIGKILL');
      }, timeout);
      child.stdout.setEncoding('utf8').on('data', (data) => {
        out += data;
        if (out.length > 2_000_000) child.kill('SIGKILL');
      });
      child.stderr.setEncoding('utf8').on('data', (data) => { err = (err + data).slice(-4000); });
      child.stdin.on('error', () => {}); // Codex가 먼저 끝나면 close에서 실패를 처리해요.
      child.on('error', () => { clearTimeout(timer); reject(new Error('서버에서 Codex를 실행하지 못했어요.')); });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (expired) return reject(new Error('Codex 검색 제한 시간이 지나 다음 실행 때 이어갈 수 있어요.'));
        if (code === 0) return resolve(out);
        if (/not logged|unauthorized|log in to codex|401 Unauthorized/i.test(out + err)) return reject(new Error('서버의 Codex 로그인 상태를 확인해 주세요.'));
        if (/usage limit|rate limit|capacity/i.test(out + err)) return reject(new Error('Codex 사용량 한도에 도달했어요. 다음 실행 때 다시 시도할 수 있어요.'));
        return reject(new Error('Codex가 후기 검색 결과를 완성하지 못했어요.'));
      });
      child.stdin.end(prompt);
    });
    const visited = new Set();
    const queries = new Set();
    let searched = false;
    for (const line of stream.split('\n')) {
      try {
        const event = JSON.parse(line);
        if (event.type !== 'item.completed' || event.item.type !== 'web_search') continue;
        searched = true;
        const { action } = event.item;
        const terms = action?.type === 'search' ? [action.query, ...(Array.isArray(action.queries) ? action.queries : [])] : [];
        for (const term of [...terms, event.item.query]) {
          if (typeof term === 'string' && term.trim() && term.length <= 220 && !/[\r\n@]|https?:\/\//iu.test(term)) queries.add(term.trim());
        }
        if (['open_page', 'find_in_page'].includes(action?.type) && typeof action.url === 'string') visited.add(action.url);
        // 일부 CLI 버전의 페이지 열기는 action=other와 view 참조로 기록돼요.
        if (action?.type === 'other' && Array.isArray(event.item.results)) {
          for (const result of event.item.results) {
            if (/^turn\d+view\d+$/.test(result.ref_id) && typeof result.url === 'string') visited.add(result.url);
          }
        }
      } catch {
        // 상태 출력은 JSONL 검색 기록으로 사용하지 않아요.
      }
    }
    if (web && !searched) throw new Error('실제 웹 검색 기록을 확인하지 못했어요. 서버의 Codex 웹 검색 설정을 확인해 주세요.');
    try {
      return { result: JSON.parse(fs.readFileSync(resultFile, 'utf8')), visited, queries: [...queries].slice(0, 16) };
    } catch {
      throw new Error('Codex가 검색 결과를 읽을 수 있는 형식으로 돌려주지 않았어요.');
    }
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

module.exports = { codexJson };
