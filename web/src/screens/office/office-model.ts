export const employees = [
  { id: 'materials', name: 'PDF로 시작', model: 'Claude · 제품 PDF 읽기', icon: 'doc', color: '#96c4ff', desk: [-3.65, -.95], turn: -Math.PI / 2 },
  { id: 'research', name: '후기로 시작', model: 'Codex · 공개 후기 검색', icon: 'search', color: '#70dec7', desk: [3.65, -.95], turn: Math.PI / 2 },
  { id: 'compliance', name: '표현 검토', model: 'Claude · 표현과 근거', icon: 'check', color: '#a9b7ff', desk: [3.65, 3.55], turn: Math.PI / 2 },
  { id: 'production', name: '카드 제작', model: 'GPT · 이미지와 5장 카드', icon: 'image', color: '#eca6ee', desk: [-3.65, 3.55], turn: -Math.PI / 2 },
] as const;

export type Employee = (typeof employees)[number];
export type EmployeeId = Employee['id'];
export type EmployeeStatus = 'idle' | 'queued' | 'running' | 'review' | 'done' | 'failed';
export type OfficeHandoff = { id: string; from: EmployeeId; to: EmployeeId; item: string };
export const HANDOFF_MS = 6250;
export const employeeName = (id: EmployeeId) => employees.find((employee) => employee.id === id)!.name;

export const employeeStatusLabel: Record<EmployeeStatus, string> = {
  idle: '대기', queued: '배정 대기', running: '작업 중', review: '검토 대기', done: '완료', failed: '수정 필요',
};
