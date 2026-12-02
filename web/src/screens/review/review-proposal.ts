import type { AspectCount, ReviewRun } from '../../studio/api';

const day = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
const tags = (items: AspectCount[] = []) => items.map((a) => `${a.keywords[0] || a.aspect} ${a.count}건`).join(', ');
const SORT = { latest: '최신순', best: '추천순', low: '별점 낮은 순' } as const;

/** 제안서(마크다운). 화면에 보이는 제품별 제안과 같은 내용이에요. 후기 원문·작성자 정보는 들어가지 않아요. */
export function proposalMarkdown(run: ReviewRun) {
  const lines = [
    `# ${run.category_label} 판매 상위 제품 리뉴얼 제안`,
    '',
    `- 분석일: ${day.format(new Date(run.analyzed_at ?? run.created_at))}`,
    '- 대상: 올리브영 스킨케어 판매 랭킹 상위 제품 (웹 검색 결과 기준)',
    '- 근거: 담당자가 올린 올리브영 후기 캡처(최신순·추천순·별점 낮은 순)를 요약. 장점·불편 개수는 제품별로 따로 셌어요.',
    '',
  ];
  for (const p of run.products) {
    const a = p.analysis;
    if (!a || a.error) continue;
    lines.push(`## ${p.rank}위 ${p.name.startsWith(p.brand) ? p.name : `${p.brand} ${p.name}`}`, '');
    lines.push(`- 읽은 후기: ${(['latest', 'best', 'low'] as const).map((s) => `${SORT[s]} ${a.counts?.[s] ?? 0}건`).join(' · ')}`);
    lines.push(`- 지킬 장점: ${tags(a.strengths) || '확인된 장점 후기 없음'}`);
    lines.push(`- 줄일 불편: ${tags(a.pains) || '확인된 불편 후기 없음'}`);
    if (a.direction) lines.push(`- 리뉴얼 방향: ${a.direction}`, `  - 유지: ${a.keep}`, `  - 개선: ${a.fix}`);
    else if (a.message) lines.push(`- ${a.message}`);
    lines.push(`- 상품 페이지: ${p.url}`, '');
  }
  return lines.join('\n');
}

export function downloadProposal(run: ReviewRun) {
  const blob = new Blob([proposalMarkdown(run)], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `renewal-${run.category}-${(run.analyzed_at ?? run.created_at).slice(0, 10)}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
}
