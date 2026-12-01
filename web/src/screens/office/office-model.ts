export const employees = [
  { id: 'materials', name: '자료 담당', model: 'Claude · 제품 PDF', icon: 'doc', color: '#b6a1cd', desk: [-3.7, -2.5] },
  { id: 'research', name: '후기 조사', model: 'Codex · Glowif 검색', icon: 'search', color: '#9fb49a', desk: [3.7, -2.5] },
  { id: 'compliance', name: '표현 검토', model: 'Claude · 표현과 근거', icon: 'check', color: '#a9b4d0', desk: [-3.7, 2.5] },
  { id: 'production', name: '카드 제작', model: 'GPT · 이미지와 5장 카드', icon: 'image', color: '#cc9daa', desk: [3.7, 2.5] },
] as const;

export type Employee = (typeof employees)[number];
export type EmployeeId = Employee['id'];
export type EmployeeStatus = 'idle' | 'queued' | 'running' | 'review' | 'done' | 'failed';

export interface GlowifSearch {
  status: 'idle' | 'running' | 'skipped' | 'created' | 'failed';
  message?: string;
  draft_id?: string | null;
}

export const employeeStatusLabel: Record<EmployeeStatus, string> = {
  idle: '대기', queued: '배정 대기', running: '작업 중', review: '검토 대기', done: '완료', failed: '수정 필요',
};
