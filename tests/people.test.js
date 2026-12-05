// 3~4장 인물 사진 고르기: 카드 색과 가까운 사진 중 제품마다 고정, 3·4번은 서로 다른 사진
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pickPeople, listPeople, personFrame } = require('../scripts/lib/people');

const pool = [
  { file: 'a.png', hex: '#3A8F4B' }, // 초록
  { file: 'b.png', hex: '#4C9A57' }, // 초록
  { file: 'c.png', hex: '#D9C7A0' }, // 베이지
  { file: 'd.png', hex: '#2B3A8F' }, // 파랑
  { file: 'e.png', hex: null },      // 색 없음(흑백)
];

test('3·4번만 고르고, 두 장은 서로 달라요', () => {
  const picks = pickPeople({ pool, color: { primary: '#3F8F50', accent: '#E8F2EA' }, productId: 'p1', cardNos: [1, 2, 3, 4, 5] });
  assert.deepEqual([...picks.keys()], [3, 4]);
  assert.notEqual(picks.get(3), picks.get(4));
});

test('같은 제품은 다시 골라도 같은 사진', () => {
  const o = { pool, color: { primary: '#3F8F50' }, productId: 'same-id', cardNos: [3, 4] };
  assert.deepEqual([...pickPeople(o)], [...pickPeople(o)]);
});

test('카드 색과 색상이 가까운 사진 3장 안에서 골라요', () => {
  for (const id of ['x1', 'x2', 'x3', 'x4', 'x5', 'x6']) {
    const picks = pickPeople({ pool, color: { primary: '#3F8F50' }, productId: id, cardNos: [3] });
    assert.ok(['a.png', 'b.png', 'c.png'].includes(picks.get(3)), `${id}: ${picks.get(3)}`);
  }
});

test('사진이 없으면 아무것도 고르지 않아요', () => {
  assert.equal(pickPeople({ pool: [], color: {}, productId: 'p', cardNos: [3, 4] }).size, 0);
});

test('목록: people.json에 없는 사진은 확인 중, 불가는 빼요', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'people-'));
  try {
    for (const f of ['a.png', 'b.png', 'c.jpg', 'note.txt']) fs.writeFileSync(path.join(dir, f), '');
    fs.writeFileSync(path.join(dir, 'people.json'), JSON.stringify([{ file: 'a.png', usage: '가능', source: '동의서' }, { file: 'b.png', usage: '불가' }]));
    const list = listPeople(dir);
    assert.deepEqual(list.map((p) => [p.file, p.usage]), [['a.png', '가능'], ['c.jpg', '확인 중']]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('배치 위치: 오른쪽 사진 칸(486px) 가운데에 인물을 세우고 아래는 칸 바닥에 붙여요', () => {
  const size = { width: 1000, height: 1500 };
  const n = (style, k) => Number(style.match(new RegExp(`(?:^|;)${k}:(-?[0-9.]+)`))[1]);
  for (const bounds of [{ left: 0.1, top: 0.05, width: 0.5, height: 0.95 }, { left: 0.3, top: 0.2, width: 0.5, height: 0.8 }]) {
    const style = personFrame(bounds, size);
    const h = n(style, 'height');
    const w = h * (size.width / size.height);
    assert.ok(Math.abs(n(style, 'left') + (bounds.left + bounds.width / 2) * w - 243) <= 1, '칸 가운데');
    assert.ok(Math.abs(n(style, 'top') + (bounds.top + bounds.height) * h - 1080) <= 1, '칸 바닥');
  }
  assert.equal(personFrame(null, size), '');
});

test('배치 위치: 원본에서 잘린 오른쪽은 칸 밖으로 밀고 왼쪽은 흐리고, 작은 사진은 2.3배 넘게 키우지 않아요', () => {
  const n = (style, k) => Number(style.match(new RegExp(`(?:^|;)${k}:(-?[0-9.]+)`))[1]);
  const size = { width: 1000, height: 1500 };
  const cut = { left: 0.5, top: 0.05, width: 0.5, height: 0.95 }; // 오른쪽 끝이 잘린 누끼
  const s1 = personFrame(cut, size);
  const w1 = n(s1, 'height') * (size.width / size.height);
  assert.ok(n(s1, 'left') + w1 >= 486 + 11, '잘린 선이 칸 안에 보이지 않음');
  const leftCut = personFrame({ left: 0, top: 0.1, width: 0.6, height: 0.9 }, size);
  assert.match(leftCut, /--fl0:0.0%;--fl1:27.0%/, '왼쪽(글 쪽)이 잘린 사진은 밀지 않고 흐려요');
  assert.doesNotMatch(personFrame({ left: 0.2, top: 0.1, width: 0.6, height: 0.9 }, size), /--fl0/);
  const small = { width: 400, height: 400 };
  const s2 = personFrame({ left: 0.2, top: 0.3, width: 0.4, height: 0.7 }, small);
  assert.ok(n(s2, 'height') <= 400 * 2.3 + 1);
});
