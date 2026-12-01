import { useId, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { studioFetch, usePolling, type GlowifResearchRun } from '../../studio/api';

const dateTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
});
const findingDate = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });

function outcome(run: GlowifResearchRun) {
  if (run.status === 'running') return '조사 중';
  if (run.status === 'failed') return '조사 완료 못 함';
  if (run.status === 'skipped') return '기획 보류';
  return run.source === 'editorial-concept' ? '가상 제품 기획' : '후기를 바탕으로 기획';
}

function overview(run: GlowifResearchRun) {
  return run.findings[0]?.note ?? (run.status === 'running' ? run.message : '제작에 참고할 수 있는 후기가 확인되지 않았어요.');
}

function decision(run: GlowifResearchRun) {
  if (run.status === 'failed' || run.status === 'running') return run.message;
  if (run.status === 'skipped') return '여러 제품에서 같은 불편을 확인할 만큼 후기가 모이지 않아, 이번에는 제품을 기획하지 않았어요.';
  if (run.source === 'editorial-concept') {
    return run.search_interrupted
      ? '후기 조사를 끝내지 못해 가상 제품 아이디어로 기획했어요.'
      : '확인한 후기에서 반복되는 불편을 충분히 찾지 못해 가상 제품 아이디어로 기획했어요.';
  }
  return '여러 제품의 후기에서 반복해서 나온 불편을 바탕으로 제품을 기획했어요.';
}

function RunDetail({ run, productName }: { run: GlowifResearchRun; productName?: string }) {
  return <>
    <section className="glowif-history-section">
      <h4>어떻게 기획했나요?</h4>
      <p>{decision(run)}</p>
      {productName && <p className="glowif-history-product">기획한 제품 <strong>{productName}</strong></p>}
      {run.source === 'web-search' && run.selection && <p className="glowif-history-meta">{run.selection}</p>}
      {run.search_interrupted && <p className="glowif-history-meta">검색이 중단되기 전까지 확인한 내용이에요.</p>}
    </section>
    <section className="glowif-history-section">
      <h4>후기에서 무엇을 찾았나요?</h4>
      {run.findings.length ? <ul className="glowif-findings">{run.findings.map(({ product, url, date, note }) => (
        <li key={`${product}:${url}:${date}:${note}`}>
          <p>{note}</p>
          <span className="glowif-history-meta">{product} · {findingDate.format(new Date(date))}</span>
          <a href={url} target="_blank" rel="noreferrer">원문 후기 보기 <Icon name="external" size={13} /></a>
        </li>
      ))}</ul> : <p>{run.status === 'running' ? '아직 확인한 내용이 없어요.' : '조건에 맞는 후기를 찾지 못했어요.'}</p>}
    </section>
    <section className="glowif-history-section">
      <h4>어떤 제품을 봤나요?</h4>
      {run.checked_products.length ? <ul className="glowif-history-products">{run.checked_products.map(({ brand, name, url }) => (
        <li key={url}><a href={url} target="_blank" rel="noreferrer">{name.startsWith(brand) ? name : `${brand} ${name}`} <Icon name="external" size={13} /></a></li>
      ))}</ul> : <p>확인한 제품이 없어요.</p>}
    </section>
    {!!run.queries.length && <details className="glowif-history-queries">
      <summary>사용한 검색어 {run.queries.length}개</summary>
      <ul>{run.queries.map((query) => <li key={query}>{query}</li>)}</ul>
    </details>}
  </>;
}

export function GlowifResearchHistory({ runId, updated, productName }: {
  runId?: string; updated?: string | null; productName?: (id: string) => string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const heading = useId();
  const returnTo = useRef<string>(null);
  const lastCard = useRef<HTMLButtonElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const { data, error } = usePolling(
    () => open ? studioFetch<{ runs: GlowifResearchRun[] }>('/glowif/research/history') : Promise.resolve(null),
    [open, updated], (value) => open && value?.runs.some((run) => run.status === 'running') ? 2000 : null,
  );
  const runs = data?.runs.filter((run) => !runId || run.run_id === runId) ?? [];
  const active = runs.find((run) => run.run_id === selected);
  return (
    <details className="glowif-history" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary><Icon name="clock" size={17} /> 후기 조사 기록 <Icon name="down" size={16} /></summary>
      {open && <div className="glowif-history-body">
        {error ? <p role="alert">조사 기록을 불러오지 못했어요.</p>
          : !data ? <p role="status">조사 기록을 불러오고 있어요.</p>
          : !runs.length ? <p>저장된 조사 기록이 없어요.</p>
          : active ? <section className="glowif-run-detail" aria-labelledby={heading}>
            <button className="glowif-history-back" type="button" onClick={() => {
              setSelected(null);
              requestAnimationFrame(() => lastCard.current?.focus());
            }}><Icon name="back" size={15} /> 조사 목록</button>
            <header>
              <h3 tabIndex={-1} ref={detailHeading} id={heading}>{outcome(active)}</h3>
              <time className="glowif-history-meta" dateTime={active.started_at}>{dateTime.format(new Date(active.started_at))}</time>
            </header>
            <RunDetail run={active} productName={active.draft_id ? productName?.(active.draft_id) : undefined} />
          </section>
          : <ul className="glowif-run-list" aria-label="후기 조사 목록">{runs.map((run) => {
            const name = run.draft_id ? productName?.(run.draft_id) : undefined;
            return <li key={run.run_id}>
              <button ref={(element) => { if (element && run.run_id === returnTo.current) lastCard.current = element; }}
                type="button" className="glowif-run-card" onClick={() => {
                returnTo.current = run.run_id;
                setSelected(run.run_id);
                requestAnimationFrame(() => detailHeading.current?.focus());
              }}>
                <span className="glowif-run-top"><strong>{name || outcome(run)}</strong><Icon name="right" size={14} /></span>
                {name && <span className="glowif-history-meta">{outcome(run)}</span>}
                <span className="glowif-history-meta">{dateTime.format(new Date(run.started_at))} · 제품 {run.products ?? run.checked_products.length}개 · 후기 {run.findings.length}건</span>
                <span className="glowif-run-overview">{overview(run)}</span>
              </button>
            </li>;
          })}</ul>}
      </div>}
    </details>
  );
}
