export const employees = [
  { id: 'materials', name: '자료 담당', model: 'Claude · 제품 PDF', icon: 'doc', color: '#b6a1cd', desk: [-3.7, -2.5] },
  { id: 'research', name: '후기 조사', model: 'Codex · Glowif 검색', icon: 'search', color: '#9fb49a', desk: [3.7, -2.5] },
  { id: 'compliance', name: '표현 검토', model: 'Claude · 표현과 근거', icon: 'check', color: '#a9b4d0', desk: [-3.7, 2.5] },
  { id: 'production', name: '카드 제작', model: 'GPT · 이미지와 5장 카드', icon: 'image', color: '#cc9daa', desk: [3.7, 2.5] },
] as const;

export type Employee = (typeof employees)[number];
export type EmployeeId = Employee['id'];
export type OfficeSource = 'pdf' | 'glowif';
export type OfficeTrigger = 'manual' | 'scheduled';
export type EmployeeStatus = 'idle' | 'queued' | 'running' | 'review' | 'done' | 'failed';

export interface GlowifSearch {
  status: 'idle' | 'running' | 'skipped' | 'created' | 'failed';
  message?: string;
  draft_id?: string | null;
}

export const employeeStatusLabel: Record<EmployeeStatus, string> = {
  idle: '대기', queued: '배정 대기', running: '작업 중', review: '검토 대기', done: '완료', failed: '수정 필요',
};

const workflows = {
  pdf: [{ owner: 'materials', label: 'PDF에서 제품 정보 추출' }, { owner: 'compliance', label: '카드 문구와 PDF 근거 확인' }, { owner: 'production', label: '카드뉴스 구성안 작성' }],
  glowif: [{ owner: 'research', label: '공개 후기에서 소구점 조사' }, { owner: 'compliance', label: '카드 문구와 후기 근거 확인' }, { owner: 'production', label: '가상 제품 카드뉴스 구성안 작성' }],
} as const;

const stepDuration = [2100, 1700, 1650] as const;
const sessionKey = 'cardnews-office-demo-v2';

export const examples = {
  pdf: '제품 소개 PDF에서 젤크림의 주요 특징을 정리해 카드뉴스 구성안을 만들어줘.',
  glowif: '선크림 후기에서 반복되는 사용 불편을 찾아 가상 제품을 제안해줘.',
} satisfies Record<OfficeSource, string>;

type RunStatus = Exclude<EmployeeStatus, 'idle' | 'queued'>;
type Step = 0 | 1 | 2;
type Decision = { by: '사용자'; at: number; accepted: boolean };
type Activity = { owner: EmployeeId; at: number; text: string };

export interface OfficeRun {
  id: string;
  source: OfficeSource;
  trigger: OfficeTrigger;
  instruction: string;
  flagged: boolean;
  status: RunStatus;
  step: Step;
  startedAt: number;
  dueAt: number | null;
  decision: Decision | null;
  events: Activity[];
}

export function runTitle(run: OfficeRun) {
  if (run.source === 'pdf') return 'PDF 제품 제작';
  return run.trigger === 'scheduled' ? 'Glowif · 새벽 실행' : 'Glowif · 즉시 검색';
}

export function employeeTask(source: OfficeSource, id: EmployeeId) {
  return workflows[source].find((task) => task.owner === id)?.label;
}

export function employeeStatus(run: OfficeRun | undefined, id: EmployeeId): EmployeeStatus {
  if (!run) return 'idle';
  const index = workflows[run.source].findIndex((task) => task.owner === id);
  if (index === -1) return 'idle';
  if (run.status === 'done' || index < run.step) return 'done';
  if (index > run.step) return run.status === 'failed' ? 'idle' : 'queued';
  return run.status;
}

export function startRun(instruction: string, source: OfficeSource, trigger: OfficeTrigger, flagged: boolean, now: number): OfficeRun {
  const { owner, label } = workflows[source][0];
  return {
    id: crypto.randomUUID(), instruction, source, trigger, flagged, status: 'running', step: 0, startedAt: now,
    dueAt: now + stepDuration[0], decision: null,
    events: [{ owner, at: now, text: `${label} 작업을 시작했어요.` }],
  };
}

export function advanceRun(run: OfficeRun, now: number): OfficeRun {
  if (run.status !== 'running' || run.dueAt === null || now < run.dueAt) return run;
  if (run.step === 1) {
    return {
      ...run, status: 'review', dueAt: null,
      events: [...run.events, { owner: 'compliance', at: now, text: '표현·근거 확인 결과가 나왔어요. 팀원의 판단을 기다리고 있어요.' }],
    };
  }
  if (run.step === 2) {
    return {
      ...run, status: 'done', dueAt: null,
      events: [...run.events, { owner: 'production', at: now, text: '카드뉴스 5장 구성안 예시를 준비했어요.' }],
    };
  }
  return beginStep(run, 1, now);
}

function beginStep(run: OfficeRun, step: Step, now: number): OfficeRun {
  const { owner, label } = workflows[run.source][step];
  return {
    ...run, status: 'running', step, dueAt: now + stepDuration[step],
    events: [...run.events, { owner, at: now, text: `${label} 작업을 시작했어요.` }],
  };
}

export function decideRun(run: OfficeRun, accepted: boolean, now: number): OfficeRun {
  if (run.status !== 'review' || (run.flagged && accepted)) return run;
  const event = {
    owner: 'compliance' as const, at: now,
    text: accepted ? '사용자가 표현·근거를 확인했어요.' : '사용자가 문구를 돌려보냈어요. 수정이 필요해요.',
  };
  const reviewed = { ...run, decision: { accepted, at: now, by: '사용자' as const }, events: [...run.events, event] };
  return accepted ? beginStep(reviewed, 2, now) : { ...reviewed, status: 'failed', dueAt: null };
}

export function readRuns(): OfficeRun[] {
  try {
    const value = JSON.parse(sessionStorage.getItem(sessionKey) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveRuns(runs: OfficeRun[]) {
  try {
    sessionStorage.setItem(sessionKey, JSON.stringify(runs));
  } catch {
    // 저장이 제한된 브라우저에서도 현재 페이지의 데모는 동작해요.
  }
}

export function reviewFor(run: OfficeRun) {
  const fixture = run.source === 'pdf'
    ? { label: 'PDF 예시 · 제품 정보', evidence: '젤 타입 크림. 아침 스킨케어 마지막 단계에 얇게 펴 발라요.', allowed: '아침에는 젤 타입 크림을 얇게 펴 발라요.' }
    : { label: '모의 후기 R-01 · 사용 상황', evidence: '아침에 선크림을 바르고 바로 화장하면 제형이 밀릴 때가 있어요.', allowed: '선크림을 바른 뒤 메이크업을 시작할 때 제형이 밀린 경험이 있었어요.' };
  return {
    ...fixture, ruleVersion: '데모 규칙 v1', card: '2번 카드',
    copy: run.flagged ? '피부 장벽을 하루 만에 회복해요.' : fixture.allowed,
    suggestion: run.flagged ? '회복 속도는 근거가 없어요. 사용 상황을 설명하는 문구로 바꿔요.' : '확인한 원문 범위에서 사용 상황을 설명하고 있어요.',
  };
}

export const sampleCards = {
  pdf: ['아침에 쓰는 젤크림', '자료에 나온 젤 제형', '가볍게 펴 바르는 사용법', '아침 루틴에서 쓰는 순서', '핵심 사용 상황 정리'],
  glowif: ['화장 전 선크림이 밀릴 때', '후기에서 찾은 공통 불편', '가상 제품의 제형 콘셉트', '메이크업 전 사용 순서', '상황과 가상 제품 제안 정리'],
};
