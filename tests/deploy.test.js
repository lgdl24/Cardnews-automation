// KT 자동 배포 (#120): 바쁨 확인(busy-check.py), 작업실 상태의 배포 정보, 배포 스크립트·CI 설정이 서로 맞는지
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const { ROOT } = require('./helpers');
const { createStudio } = require('../scripts/lib/studio-api');

const BUSY = path.join(ROOT, 'ops', 'kt', 'deploy', 'busy-check.py');
const DEPLOY = path.join(ROOT, 'ops', 'kt', 'deploy', 'cardnews-deploy.sh');
const NOW = '2026-11-24T06:00:00Z';
// Windows 스토어의 python3 바로가기를 피하고 실제 Python 3을 찾아요.
const pythonChoices = [process.env.CARDNEWS_TEST_PYTHON, ...(process.platform === 'win32' ? ['python', 'python3'] : ['python3'])].filter(Boolean);
const PYTHON = pythonChoices.find((bin) => {
  const r = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 5000 });
  return r.status === 0 && /^Python 3\./.test(r.stdout);
}) || pythonChoices[0];
const pythonEnv = { ...process.env, PYTHONUTF8: '1' };
const gitBash = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Git', 'bin', 'bash.exe');
const BASH = process.env.CARDNEWS_TEST_BASH || (process.platform === 'win32' && fs.existsSync(gitBash) ? gitBash : 'bash');

function workspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardnews-deploy-'));
  const products = path.join(dir, 'products');
  fs.mkdirSync(products);
  const write = (rel, data) => {
    const f = path.join(dir, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data));
    return f;
  };
  const check = (extra = []) => {
    const r = spawnSync(PYTHON, [BUSY, '--products', products, '--now', NOW, ...extra], { encoding: 'utf8', env: pythonEnv });
    return { busy: r.status === 1, ok: r.status === 0, lines: r.stdout.trim().split('\n').filter(Boolean), stderr: r.stderr };
  };
  return { dir, products, write, check };
}
const igState = (id, s) => path.join('products', id, 'output', 'instagram', 'ig-publish.json');

test('바쁨 확인: 아무 일도 없으면 배포해도 돼요', () => {
  const w = workspace();
  w.write(igState('a'), { current: { state: 'published' }, published: [], history: [], schedule: { state: 'done', at: '2026-11-24T06:10:00Z' } });
  const idle = w.write('studio.json', { job: { status: 'done', product_id: 'a' }, jobs: { running: null, queue: [] } });
  const r = w.check(['--studio-status', idle]);
  assert.ok(r.ok, r.lines.join(' / ') + r.stderr);
  assert.deepEqual(r.lines, []);
});

test('바쁨 확인: 제작 작업 진행·대기, 터미널 작업이 있으면 미뤄요', () => {
  const w = workspace();
  const running = w.write('running.json', { job: { status: 'running', product_id: 'a' }, jobs: { queue: [] } });
  assert.ok(w.check(['--studio-status', running]).busy);
  const queued = w.write('queued.json', { job: null, jobs: { queue: [{ product_id: 'b' }] } });
  assert.match(w.check(['--studio-status', queued]).lines.join(), /대기 중인 제작 작업 1개/);
  w.write(path.join('products', 'c', '.job.json'), { kind: 'plan' });
  assert.match(w.check().lines.join(), /c: 터미널 제작 작업/);
  const broken = w.write('broken.json', '{');
  assert.ok(w.check(['--studio-status', broken]).busy, '상태를 못 읽으면 안전하게 미룸');
});

test('바쁨 확인: 후기 리뉴얼 제안 작업 중(잠금 폴더)이면 미뤄요', () => {
  const w = workspace();
  fs.mkdirSync(path.join(w.products, '.review-renewal.lock')); // scripts/lib/review-renewal.js의 lockDir
  assert.deepEqual(w.check().lines, ['후기 리뉴얼 제안 작업 중']);
});

test('바쁨 확인: 인스타 게시 진행·예약 실행 중·30분 안 예약이면 미루고, 먼 예약은 괜찮아요', () => {
  const w = workspace();
  w.write(igState('up'), { current: { state: 'uploading' } });
  assert.match(w.check().lines.join(), /up: 인스타 게시 진행 중 \(uploading\)/);
  const w2 = workspace();
  w2.write(igState('soon'), { current: null, schedule: { state: 'scheduled', at: '2026-11-24T06:20:00Z' } });
  assert.match(w2.check().lines.join(), /soon: 30분 안에 예약 게시/);
  assert.ok(w2.check(['--guard-minutes', '10']).ok, '기준을 줄이면 20분 뒤 예약은 괜찮음');
  const w3 = workspace();
  w3.write(igState('late'), { current: null, schedule: { state: 'scheduled', at: '2026-11-24T09:00:00Z' } });
  w3.write(igState('missed'), { current: null, schedule: { state: 'missed', at: '2026-11-24T05:00:00Z' } });
  assert.ok(w3.check().ok, '3시간 뒤 예약·놓친 예약은 배포를 막지 않음');
  const w4 = workspace();
  w4.write(igState('run'), { current: null, schedule: { state: 'running', at: '2026-11-24T05:59:00Z' } });
  assert.match(w4.check().lines.join(), /run: 예약 게시 실행 중/);
});

test('바쁨 확인의 게시 진행 단계는 게시 관리자(ig-publisher.js)와 같아요', () => {
  const js = fs.readFileSync(path.join(ROOT, 'scripts', 'lib', 'ig-publisher.js'), 'utf8');
  const steps = [...js.slice(js.indexOf('const STEPS = ['), js.indexOf('];', js.indexOf('const STEPS = ['))).matchAll(/\['([a-z_]+)'/g)].map((m) => m[1]);
  assert.ok(steps.length >= 5);
  const py = fs.readFileSync(BUSY, 'utf8');
  const active = new Set([...py.match(/ACTIVE = \{([^}]*)\}/)[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]));
  assert.deepEqual([...active].sort(), ['requested', ...steps].sort());
});

test('배포 스크립트·CI: 문법이 맞고, 검사 이름이 같고, CI는 읽기 권한만 써요', () => {
  const r = spawnSync(BASH, ['-n', DEPLOY], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const sh = fs.readFileSync(DEPLOY, 'utf8');
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const checkName = sh.match(/^CHECK_NAME=(\S+)/m)[1];
  assert.match(ci, new RegExp(`^\\s+name: ${checkName}$`, 'm'), 'CI 작업 이름 = 배포 스크립트가 확인하는 검사 이름');
  assert.match(ci, /^permissions:\n\s+contents: read$/m);
  assert.doesNotMatch(ci, /secrets\./, 'CI는 비밀값을 쓰지 않음');
  assert.match(sh, /runuser -u "\$BUILD_USER"/, '빌드는 권한 없는 계정으로');
  assert.match(sh, /failed-\$SHA/, '실패한 커밋은 다시 시도하지 않음');
});

// 실패 메일 알림(#123): 가짜 메일 API로 요청 모양·키 숨김·설정 없음·오류를 확인
const NOTIFY = path.join(ROOT, 'ops', 'kt', 'deploy', 'notify.py');
const { execFile } = require('child_process');
function runNotify(args) {
  return new Promise((resolve) => {
    execFile(PYTHON, [NOTIFY, ...args], { encoding: 'utf8', env: pythonEnv }, (err, stdout) => resolve({ code: err ? err.code : 0, out: stdout.trim() }));
  });
}
async function fakeMailApi(reply) {
  const got = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      got.push({ auth: req.headers.authorization, type: req.headers['content-type'], body: JSON.parse(body) });
      res.writeHead(reply.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(reply.json));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { got, url: `http://127.0.0.1:${server.address().port}/emails`, close: () => server.close() };
}

test('실패 메일 알림: 설정이 있으면 받는 주소·제목·본문을 보내고 키는 출력하지 않아요', async () => {
  const w = workspace();
  const KEY = 're_test_secret_key_123456';
  const env = w.write('notify.env', `# 주석\nRESEND_API_KEY="${KEY}"\nNOTIFY_EMAIL=me@example.ac.kr\n`);
  const api = await fakeMailApi({ status: 200, json: { id: 'x' } });
  try {
    const r = await runNotify(['--env', env, '--subject', '[카드뉴스 KT] 시험', '--body', '본문', '--url', api.url]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /보냄/);
    assert.ok(!r.out.includes(KEY));
    assert.equal(api.got.length, 1);
    assert.equal(api.got[0].auth, `Bearer ${KEY}`);
    assert.deepEqual(api.got[0].body.to, ['me@example.ac.kr']);
    assert.equal(api.got[0].body.subject, '[카드뉴스 KT] 시험');
    assert.match(api.got[0].body.from, /onboarding@resend\.dev/);
  } finally { api.close(); }
});

test('실패 메일 알림: 설정이 없으면 보내지 않고(끝 코드 2), 거절되면 이유만 보여주고 키는 가려요', async () => {
  const w = workspace();
  const none = await runNotify(['--env', path.join(w.dir, 'missing.env'), '--subject', 's', '--body', 'b']);
  assert.equal(none.code, 2);
  const partial = await runNotify(['--env', w.write('p.env', 'NOTIFY_EMAIL=me@example.ac.kr\n'), '--subject', 's', '--body', 'b']);
  assert.equal(partial.code, 2, '키가 없으면 보내지 않음');
  const KEY = 're_leaky_key_987654';
  const api = await fakeMailApi({ status: 403, json: { message: `You can only send testing emails to your own email address (${KEY})` } });
  try {
    const r = await runNotify(['--env', w.write('n.env', `RESEND_API_KEY=${KEY}\nNOTIFY_EMAIL=other@example.com\n`), '--subject', 's', '--body', 'b', '--url', api.url]);
    assert.equal(r.code, 1);
    assert.match(r.out, /실패 \(HTTP 403\) You can only send testing emails/);
    assert.ok(!r.out.includes(KEY), '응답에 키가 섞여도 가림');
  } finally { api.close(); }
});

test('배포 스크립트: 실패 네 가지 경우에 알림을 보내고, 알림 시험 모드가 있어요', () => {
  const sh = fs.readFileSync(DEPLOY, 'utf8');
  assert.equal((sh.match(/^\s+notify_failure "\$SHA"/gm) || []).length, 4, 'CI 실패·빌드 실패·되돌림·되돌린 뒤 이상');
  assert.match(sh, /--test-notify/);
  assert.match(sh, /\[ "\$code" = 2 \] && return 0/, '설정이 없으면 배포를 막지 않음');
});

test('작업실 상태: 배포 상태 파일이 있으면 짧은 커밋·결과만 보여주고, 없으면 null', async () => {
  const w = workspace();
  const statusFile = w.write('deploy/status.json', {
    deployed: { sha: 'a'.repeat(40), at: '2026-11-24T06:00:00+00:00' },
    last: { sha: 'b'.repeat(40), result: 'failed', message: '새 버전이 정상 응답하지 않아 이전 버전으로 되돌렸어요', at: '2026-11-24T06:05:00+00:00', log: '/etc/secret' },
  });
  const make = (deployStatusFile) => createStudio({
    productsDir: w.products, bin: path.join(__dirname, 'fixtures', 'fake-claude.js'), reportsDir: path.join(w.dir, 'reports'),
    exportConfigFile: w.write('export.json', { out_dir: path.join(w.dir, 'web'), projects: [] }), webIndexFile: path.join(w.dir, 'web', 'index.json'),
    aiAuto: false, igSchedule: false, deployStatusFile,
  });
  const get = async (studio) => {
    const server = http.createServer(async (req, res) => { if (!(await studio.handle(req, res))) { res.statusCode = 404; res.end(); } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
      const res = await fetch(`http://127.0.0.1:${server.address().port}/api/studio/status`);
      return res.json();
    } finally { server.close(); studio.publisher.stopTimer(); }
  };
  const withFile = await get(make(statusFile));
  assert.deepEqual(withFile.deploy.deployed, { sha: 'aaaaaaa', at: '2026-11-24T06:00:00+00:00' });
  assert.equal(withFile.deploy.last.sha, 'bbbbbbb');
  assert.equal(withFile.deploy.last.result, 'failed');
  assert.ok(!JSON.stringify(withFile.deploy).includes('/etc/secret'), '정해진 칸만 보냄');
  const without = await get(make(null));
  assert.equal(without.deploy, null);
});
