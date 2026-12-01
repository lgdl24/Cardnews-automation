import { useState } from 'react';
import { studioFetch, usePolling, type GlowifResearchRun } from '../../studio/api';

export function GlowifResearchHistory({ runId, updated }: { runId?: string; updated?: string | null }) {
  const [open, setOpen] = useState(false);
  const { data, error } = usePolling(
    () => open ? studioFetch<{ runs: GlowifResearchRun[] }>('/glowif/research/history') : Promise.resolve(null),
    [open, updated], (value) => open && value?.runs.some((run) => run.status === 'running') ? 2000 : null,
  );
  const runs = data?.runs.filter((run) => !runId || run.run_id === runId) ?? [];
  return (
    <details className="fold glowif-history" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>후기 조사 기록</summary>
      {open && <div className="fold-body">
        {error ? <p role="alert">조사 기록을 불러오지 못했어요.</p>
          : !data ? <p role="status">조사 기록을 불러오고 있어요.</p>
          : runs.length === 0 ? <p>저장된 조사 기록이 없어요.</p>
          : runs.map((run, i) => (
            <details key={run.run_id} open={i === 0 ? true : undefined}>
              <summary>{new Date(run.started_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' })} · {run.source === 'editorial-concept' ? '가상 기획' : run.source === 'web-search' ? '후기 근거' : '공개 후기 조사'} · 제품 {run.products ?? 0}개</summary>
              <p>{run.selection ?? run.message}</p>
              {run.search_interrupted && <p>검색이 중단되어 확인한 내용까지만 기록했어요.</p>}
              {!!run.queries.length && <p><strong>검색어</strong> {run.queries.join(' · ')}</p>}
              {!!run.checked_products.length && <>
                <p><strong>검색한 제품</strong></p>
                <ul>{run.checked_products.map(({ brand, name, url }) => (
                  <li key={url}><a href={url} target="_blank" rel="noreferrer">{name.startsWith(brand) ? name : `${brand} ${name}`}</a></li>
                ))}</ul>
              </>}
              {run.findings.length ? <>
                <p><strong>후기에서 확인한 내용</strong></p>
                <ul>{run.findings.map(({ product, url, date, note, issue, context }) => (
                  <li key={`${product}:${url}:${date}:${note}`}>
                    <a href={url} target="_blank" rel="noreferrer">{product} · {date}</a>
                    <p>{issue} · {context} · {note}</p>
                  </li>
                ))}</ul>
              </> : run.status !== 'running' && <p>검증된 후기가 없어요.</p>}
            </details>
          ))}
      </div>}
    </details>
  );
}
