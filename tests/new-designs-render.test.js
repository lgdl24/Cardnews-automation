// 새 디자인 묶음(#74 2단계: 타이포·팝·연출) 출력 점검: 모든 칸을 기준 글자 수까지 채워도 넘치거나 사진과 겹치지 않는지
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers');
const { measure } = require('../scripts/calibrate');
const { loadConfig, designCatalog } = require('../scripts/lib/common');

const NEW = ['타이포', '팝', '연출'];

test('실무: 기준 글자 수·직접 줄바꿈·제품 사진 유무에서도 넘침과 겹침이 없다', async () => {
  const res = await measure({ fullOnly: true, design: '실무' });
  assert.equal(res.fontOk, true);
  assert.ok(res.full.length >= 40, `실무: 점검 경우 ${res.full.length}개`);
  assert.deepEqual(res.full.filter((x) => !x.ok), []);
});

for (const design of NEW) {
  test(`${design}: 모든 칸을 기준까지 채워도 넘침·겹침 없음 (역할·사진 있음·없음, 직접 줄바꿈 포함)`, async () => {
    const res = await measure({ fullOnly: true, design });
    assert.equal(res.fontOk, true);
    assert.ok(res.full.length >= 40, `${design}: 점검 경우 ${res.full.length}개`);
    assert.deepEqual(res.full.filter((x) => !x.ok), []);
  });
}

test('새 묶음: 템플릿 파일·목록 설명·미리보기·쓰기 주의가 있음', () => {
  const catalog = designCatalog();
  for (const design of NEW) {
    const { templates } = loadConfig({ cond: { 무드: design } });
    for (const key of ['cover', 'image', 'description']) {
      assert.ok(fs.existsSync(path.join(ROOT, templates[key].file)), `${design} ${key}`);
      assert.notEqual(templates[key].file, `templates/${key}.html`, `${design} ${key}는 묶음 파일`);
    }
    // 새 묶음은 시안 고유색(_theme)을 그대로 씀 — 제품 색으로 바꾸면 시안과 달라짐
    assert.equal(templates._defaults.colorMode, '기본');
    for (const k of ['bg', 'text', 'primary', 'on-primary']) assert.match(templates._theme?.color?.[k] || '', /^#[0-9A-F]{6}$/i, `${design} _theme.${k}`);
    assert.ok(templates._notes.length > 0);
    const meta = catalog.find((d) => d.id === design);
    assert.ok(meta && meta.preview && fs.existsSync(path.join(ROOT, meta.preview)), `${design} preview`);
  }
});
