export const employees = [
  { id: 'materials', name: '자료 담당', model: 'Claude · 제품 PDF', icon: 'doc', color: '#96c4ff', desk: [5.15, 3.3], turn: -.19 },
  { id: 'research', name: '후기 조사', model: 'Codex · Glowif 검색', icon: 'search', color: '#70dec7', desk: [-5.60, -2.18], turn: -1.38 },
  { id: 'compliance', name: '표현 검토', model: 'Claude · 표현과 근거', icon: 'check', color: '#a9b7ff', desk: [-4.1, 3.75], turn: -.36 },
  { id: 'production', name: '카드 제작', model: 'GPT · 이미지와 5장 카드', icon: 'image', color: '#eca6ee', desk: [3.55, -.64], turn: -.43 },
] as const;

export type Employee = (typeof employees)[number];
export type EmployeeId = Employee['id'];
export type EmployeeStatus = 'idle' | 'queued' | 'running' | 'review' | 'done' | 'failed';

export const employeeStatusLabel: Record<EmployeeStatus, string> = {
  idle: '대기', queued: '배정 대기', running: '작업 중', review: '검토 대기', done: '완료', failed: '수정 필요',
};
