const { conceptOf } = require('./glowif-web-topics');

const ideas = [
  {
    issue: 'leaky-pack', context: 'travel', name: '포켓 락 젤',
    situation: '가방에 젤을 챙기는 날', feature: '돌려 잠그는 휴대용 젤', detail: '납작한 타원형 용기',
    package: '민트색 병과 돌림 잠금 펌프', closing: '가방에 젤을 챙길 때', closingAnswer: '펌프를 돌려 잠가요',
    steps: ['펌프 잠금을 풀어요', '젤을 덜어 펴 발라요'],
    imageBrief: 'A compact flattened oval mint gel bottle with a rotating lock pump, labeled GLOWIF and POCKET LOCK GEL.',
  },
  {
    issue: 'awkward-dispensing', context: 'night', name: '나이트 탭 크림',
    situation: '밤에 크림을 조금 덜고 싶을 때', feature: '누름판으로 덜어 쓰는 크림', detail: '가운데가 오목한 누름판',
    package: '보라색 원형 용기와 둥근 덮개', closing: '밤에 크림을 쓸 때', closingAnswer: '누름판을 눌러 덜어 써요',
    steps: ['뚜껑을 벗기고 누름판을 눌러요', '크림을 손끝에 덜어 발라요'],
    imageBrief: 'A muted lavender cylindrical skincare jar with a rounded cap, labeled GLOWIF and NIGHT TAP CREAM.',
  },
  {
    issue: 'messy-storage', context: 'shower', name: '싱크 스탠드 밤',
    situation: '세안 뒤 밤을 손에 들 때', feature: '뚜껑 위에 세워 두는 밤', detail: '넓고 평평한 사각 뚜껑',
    package: '살구색 둥근 튜브와 사각 뚜껑', closing: '밤을 바른 다음엔', closingAnswer: '넓은 뚜껑 위로 세워 둬요',
    steps: ['튜브를 눌러 밤을 조금 덜어요', '손끝으로 필요한 곳에 펴 발라요'],
    imageBrief: 'A matte apricot skincare squeeze tube standing on its wide square cap, labeled GLOWIF and SINK STAND BALM.',
  },
  {
    issue: 'awkward-opening', context: 'morning', name: '모닝 플립 로션',
    situation: '아침에 로션을 꺼내는 순간', feature: '똑딱 뚜껑으로 여는 로션', detail: '엄지를 대는 넓은 홈',
    package: '하늘색 둥근 병과 흰색 뚜껑', closing: '아침 로션을 바를 때', closingAnswer: '홈에 엄지를 대고 뚜껑을 열어요',
    steps: ['엄지로 뚜껑을 열어요', '로션을 덜어 얼굴에 펴 발라요'],
    imageBrief: 'A rounded pale sky blue skincare bottle with a white hinged flip cap, labeled GLOWIF and MORNING FLIP LOTION.',
  },
];

function pickEditorialConcept(uses, runId) {
  const idea = ideas[uses % ideas.length];
  const topic = conceptOf(idea, idea);
  return { ...topic, slug: editorialSlug(topic.id, runId) };
}

const editorialSlug = (id, runId) => `concept-${id}-${runId}`;
const validRunId = (id) => typeof id === 'string' && /^[a-f\d]{12}$/.test(id);

module.exports = { pickEditorialConcept, editorialSlug, validRunId };
