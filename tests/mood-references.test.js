// 템플릿 레퍼런스(config/mood-references.json): 형식, 배경 장면에 글자·제품·사람·의료가 없는지, 이미지 파일을 담지 않는지
const test = require('node:test');
const assert = require('node:assert/strict');
const refs = require('../config/mood-references.json');
const templates = require('../config/templates.json');
const { checkBrandMood, BRAND_LAYOUTS } = require('../scripts/lib/brand');

// 단어 단위로 봄 (surface의 face처럼 단어 일부가 걸리지 않게)
const PEOPLE_MEDICAL = /\b(persons?|people|wom[ae]n|m[ae]n|faces?|hands?|models?|doctors?|nurses?|pharmac\w*|lab\w*|coats?|hospitals?|clinic\w*|microscopes?|pipettes?|syringes?|injections?|medical)\b/i;
const KEYS = ['id', 'layout_id', 'title', 'source', 'mood', 'layout', 'type', 'color_usage', 'photo_style', 'scene', 'avoid', 'in_repo'];
const KINDS = ['pinterest', 'behance', 'template-site', 'in-house', 'instagram'];

test('레퍼런스마다 정해진 칸만 있고, 장면은 brand_mood 검사에 걸리지 않는다', () => {
  assert.ok(refs.references.length >= 1);
  const ids = new Set();
  for (const r of refs.references) {
    assert.deepEqual(Object.keys(r).sort(), [...KEYS].sort(), `${r.id}: 칸이 달라요 (이미지 경로 같은 칸은 두지 않음)`);
    assert.match(r.id, /^[a-z0-9-]+$/, r.id);
    assert.ok(BRAND_LAYOUTS[r.layout_id], `${r.id}.layout_id: ${r.layout_id}`);
    assert.ok(!ids.has(r.id), `id 중복: ${r.id}`);
    ids.add(r.id);
    for (const k of ['title', 'layout', 'type', 'color_usage', 'photo_style', 'scene']) assert.ok(String(r[k] || '').trim(), `${r.id}.${k}`);
    assert.ok(KINDS.includes(r.source.kind), `${r.id}.source.kind`);
    assert.ok(r.source.url === null || /^https:\/\//.test(r.source.url), `${r.id}.source.url`);
    assert.ok(Array.isArray(r.mood) && r.mood.length >= 3, `${r.id}.mood는 분위기 단어 3개 이상`);
    assert.ok(Array.isArray(r.avoid) && r.avoid.length, `${r.id}.avoid`);
    const warns = [];
    checkBrandMood(
      { source: 'product_photo', summary: r.title, tone: r.type, photo_style: r.photo_style, scene: r.scene, evidence: [`레퍼런스 ${r.id}`],
        palette: { bg: '#FFFFFF', surface: '#FFFFFF', text: '#000000', muted: '#555555', primary: '#333333', accent: '#CCCCCC', 'on-primary': '#FFFFFF' } },
      { error: (c, where, msg) => warns.push(`${where} ${msg}`), warn: (where, msg) => warns.push(`${where} ${msg}`) },
    );
    assert.deepEqual(warns, [], r.id);
    assert.doesNotMatch(r.scene, PEOPLE_MEDICAL, `${r.id}.scene에 사람·의료 이야기가 있어요`);
  }
});

test('in_repo는 실제 디자인 묶음 이름이다', () => {
  const designs = Object.keys(templates._designs || {});
  for (const r of refs.references) {
    if (r.in_repo !== null) assert.ok(designs.includes(r.in_repo), `${r.id}.in_repo: ${r.in_repo}`);
  }
});

test('배치(panel·editorial·immersive·dialogue·chat·notice)마다 템플릿 3장이 있고, 제품 자리가 템플릿 CSS와 같다', () => {
  const fs = require('fs');
  const path = require('path');
  for (const [name, l] of Object.entries(BRAND_LAYOUTS)) {
    for (const key of ['cover', 'image', 'description', ...(l.frames && l.dir !== 'templates/brand/editorial' && l.dir !== 'templates/brand/immersive' ? ['question'] : [])]) {
      // 배치 폴더에 없으면 fallback 배치의 템플릿을 씀 (dialogue는 표지만, 나머지는 editorial)
      let file = path.join(__dirname, '..', l.dir, `${key}.html`);
      if (!fs.existsSync(file) && l.fallback) {
        file = path.join(__dirname, '..', BRAND_LAYOUTS[l.fallback].dir, `${key}.html`);
        assert.deepEqual(l.frames[key], BRAND_LAYOUTS[l.fallback].frames[key], `${name}/${key}: fallback 템플릿과 제품 자리가 같아야 해요`);
      }
      assert.ok(fs.existsSync(file), `${name}/${key}.html`);
      if (!l.frames) continue;
      const f = l.frames[key];
      const html = fs.readFileSync(file, 'utf8');
      assert.ok(html.includes(`.brand__photo { left:${f.x}px; top:${f.y}px; width:${f.w}px; height:${f.h}px; }`), `${name}/${key}: 제품 자리 ${JSON.stringify(f)}가 CSS와 달라요`);
    }
  }
});

test('브랜드 묶음의 세리프 글꼴 파일이 있다 (npm install로 받는 @fontsource/nanum-myeongjo)', () => {
  const fs = require('fs');
  const path = require('path');
  const serif = require('../config/templates.json')._designs['브랜드']._theme.serif;
  assert.ok(serif && serif.family);
  for (const subsets of Object.values(serif.files)) {
    for (const f of Object.values(subsets)) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f);
  }
});
