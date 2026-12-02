// 후기 리뉴얼 제안 — 올리브영 스킨케어 카테고리 TOP10 → 사람이 올린 정렬별 후기 캡처 → 제품별 장점·불편 → 리뉴얼 제안
// TOP10은 Claude Code 웹 검색 결과로만 찾고, 후기는 사람이 올리브영에서 캡처해 올려요(scripts/lib/review-renewal.js).
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { ErrorState, Loading } from '../../components/StateView';
import {
  studioFetch, usePolling, useStudioStatus,
  type AspectCount, type ReviewInfo, type ReviewProduct, type ReviewRun, type ReviewRunSummary, type ReviewSort,
} from '../../studio/api';
import { StudioOff } from '../studio/StudioCommon';
import { downloadProposal } from './review-proposal';
import '../studio/studio.css';
import './review.css';

const dateTime = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const STATUS_LABEL: Record<ReviewRun['status'], string> = {
  searching: 'TOP10 찾는 중', collecting: '캡처 모으는 중', analyzing: '분석 중', done: '제안 완료', failed: '실패',
};
const working = (status?: string) => status === 'searching' || status === 'analyzing';

export function ReviewRenewalPage() {
  const { status } = useStudioStatus();
  if (status === undefined) return <div className="page"><Loading /></div>;
  if (status === null) return <StudioOff />;
  return <ReviewRenewal />;
}

function ReviewRenewal() {
  const [params, setParams] = useSearchParams();
  const info = usePolling(() => studioFetch<ReviewInfo>('/review'), [], (d) => (d?.busy ? 2000 : 8000));
  const selected = params.get('run') ?? info.data?.runs[0]?.run_id ?? null;
  const run = usePolling(
    () => (selected ? studioFetch<ReviewRun>(`/review/runs/${selected}`) : Promise.resolve(null)),
    [selected], (d) => (working(d?.status) ? 2000 : null),
  );
  const select = (id: string) => setParams((prev) => { const p = new URLSearchParams(prev); p.set('run', id); return p; }, { replace: true });

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1 className="page-title">후기 리뉴얼 제안</h1>
          <p className="page-desc">올리브영 스킨케어 카테고리 판매 상위 제품의 후기를 정렬별로 캡처해 올리면, 제품마다 지킬 장점과 줄일 불편을 나눠 리뉴얼 방향을 제안해요.</p>
        </div>
      </div>
      {info.error && !info.data && <ErrorState error={info.error} />}
      {!info.data && !info.error && <Loading />}
      {info.data && (
        <div className="review-layout">
          <aside className="review-side">
            <StartPanel info={info.data} onStarted={(r) => { info.refresh(); select(r.run_id); }} />
            <RunList runs={info.data.runs} selected={selected} onSelect={select} />
          </aside>
          <section className="review-main" aria-label="분석 진행">
            {run.data
              ? <RunDetail info={info.data} run={run.data} onChange={(r) => { run.setData(r); info.refresh(); }} />
              : run.error ? <ErrorState error={run.error} />
                : <div className="review-empty"><Icon name="search" size={22} /><p>카테고리를 고르고 <strong>TOP10 찾기</strong>를 누르면 시작해요.</p></div>}
          </section>
        </div>
      )}
    </div>
  );
}

function StartPanel({ info, onStarted }: { info: ReviewInfo; onStarted: (run: ReviewRun) => void }) {
  const [category, setCategory] = useState(info.categories[0]?.id ?? '');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const label = useId();
  const busy = starting || Boolean(info.busy);
  async function start() {
    setStarting(true);
    setError('');
    try {
      onStarted(await studioFetch<ReviewRun>('/review/runs', { method: 'POST', body: { category } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'TOP10 찾기를 시작하지 못했어요.');
    } finally {
      setStarting(false);
    }
  }
  return (
    <section className="review-card review-start" aria-labelledby={label}>
      <h2 id={label} className="review-card-title">새 분석</h2>
      <div className="review-categories" role="radiogroup" aria-label="스킨케어 카테고리">
        {info.categories.map((c) => (
          <label key={c.id} className={`review-chip${category === c.id ? ' is-on' : ''}`}>
            <input type="radio" name="review-category" value={c.id} checked={category === c.id} disabled={busy} onChange={() => setCategory(c.id)} />
            {c.label}
          </label>
        ))}
      </div>
      <button type="button" className="btn btn-primary" disabled={busy || !category} onClick={start}>
        {busy ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name="search" size={18} />}
        {info.busy ? '다른 후기 작업 진행 중' : 'TOP10 찾기'}
      </button>
      <p className="review-hint">올리브영 판매 랭킹을 웹 검색 결과로만 찾아요. 올리브영 페이지를 직접 열지 않아요.</p>
      {error && <p className="review-error" role="alert">{error}</p>}
    </section>
  );
}

function RunList({ runs, selected, onSelect }: { runs: ReviewRunSummary[]; selected: string | null; onSelect: (id: string) => void }) {
  if (!runs.length) return null;
  return (
    <section className="review-card" aria-label="분석 기록">
      <h2 className="review-card-title">분석 기록</h2>
      <ul className="review-runs">
        {runs.map((r) => (
          <li key={r.run_id}>
            <button type="button" className="review-run" aria-current={r.run_id === selected ? 'true' : undefined} onClick={() => onSelect(r.run_id)}>
              <span className="review-run-top"><strong>{r.category_label}</strong><span className={`review-status is-${r.status}`}>{STATUS_LABEL[r.status]}</span></span>
              <span className="review-meta">{dateTime.format(new Date(r.created_at))} · 제품 {r.products}개 · 캡처 {r.captured}개 · 제안 {r.proposals}개</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RunDetail({ info, run, onChange }: { info: ReviewInfo; run: ReviewRun; onChange: (run: ReviewRun) => void }) {
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const canUpload = run.status === 'collecting' || run.status === 'done';
  const captured = run.products.filter((p) => Object.values(p.captures).some(Boolean)).length;
  const proposals = run.products.filter((p) => p.analysis?.direction);
  async function analyze() {
    setStarting(true);
    setError('');
    try {
      onChange(await studioFetch<ReviewRun>(`/review/runs/${run.run_id}/analyze`, { method: 'POST' }));
    } catch (e) {
      setError(e instanceof Error ? e.message : '분석을 시작하지 못했어요.');
    } finally {
      setStarting(false);
    }
  }
  return (
    <div className="review-detail">
      <header className="review-detail-head">
        <div>
          <h2>{run.category_label} 판매 상위 {run.products.length ? `${run.products.length}개` : ''}</h2>
          <p className="review-meta">{dateTime.format(new Date(run.created_at))} 시작{run.analyzed_at ? ` · ${dateTime.format(new Date(run.analyzed_at))} 분석` : ''}</p>
        </div>
        <span className={`review-status is-${run.status}`}>{STATUS_LABEL[run.status]}</span>
      </header>
      <p className="review-message" role="status" aria-live="polite">
        {working(run.status) && <span className="spinner spinner-sm" aria-hidden="true" />}
        {run.message}
      </p>

      {canUpload && run.products.length > 0 && (
        <details className="review-guide" open={!captured}>
          <summary><Icon name="help" size={16} /> 캡처 방법</summary>
          <ol>
            <li><strong>올리브영에서 열기</strong>로 상품 페이지를 열고 리뷰 탭으로 가요.</li>
            <li>정렬을 <strong>최신순 · 추천순 · 별점 낮은 순</strong>으로 바꿔 가며, 후기 {info.per_sort}건이 보이게 화면을 캡처해요.</li>
            <li>캡처를 아래 같은 정렬 칸에 올려요. 칸마다 {info.files_per_slot}장까지 올릴 수 있고, 다시 올리면 바뀌어요.</li>
          </ol>
          <p className="review-hint">작성자 이름·아이디는 분석 결과에 남기지 않고, 캡처 원본은 분석이 끝나면 지워요.</p>
        </details>
      )}

      {run.products.length > 0 && (
        <ol className="review-products">
          {run.products.map((p) => <ProductRow key={p.index} info={info} run={run} product={p} canUpload={canUpload} onChange={onChange} onError={setError} />)}
        </ol>
      )}

      {(canUpload || run.status === 'analyzing') && run.products.length > 0 && (
        <div className="review-actions">
          <button type="button" className="btn btn-primary" disabled={!captured || starting || !canUpload || Boolean(info.busy)} onClick={analyze}>
            {starting || run.status === 'analyzing' ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name="list" size={18} />}
            {run.status === 'analyzing' ? `분석 중 (${run.progress?.done ?? 0}/${run.progress?.total ?? captured})` : `캡처한 제품 ${captured}개 분석하기`}
          </button>
          {proposals.length > 0 && (
            <button type="button" className="btn" onClick={() => downloadProposal(run)}>
              <Icon name="download" size={16} /> 제안서 내려받기
            </button>
          )}
        </div>
      )}
      {error && <p className="review-error" role="alert">{error}</p>}
    </div>
  );
}

function ProductRow({ info, run, product, canUpload, onChange, onError }: {
  info: ReviewInfo; run: ReviewRun; product: ReviewProduct; canUpload: boolean;
  onChange: (run: ReviewRun) => void; onError: (message: string) => void;
}) {
  const [uploading, setUploading] = useState<ReviewSort | null>(null);
  async function upload(sort: ReviewSort, list: FileList | null) {
    const files = [...(list ?? [])].slice(0, info.files_per_slot);
    if (!files.length) return;
    setUploading(sort);
    onError('');
    try {
      const data = await Promise.all(files.map((file) => new Promise<{ name: string; data: string }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name.normalize('NFC'), data: String(reader.result) });
        reader.onerror = () => reject(new Error('캡처를 읽지 못했어요.'));
        reader.readAsDataURL(file);
      })));
      onChange(await studioFetch<ReviewRun>(`/review/runs/${run.run_id}/captures`, { method: 'POST', body: { product: product.index, sort, files: data } }));
    } catch (e) {
      onError(e instanceof Error ? e.message : '캡처를 올리지 못했어요.');
    } finally {
      setUploading(null);
    }
  }
  const a = product.analysis;
  return (
    <li className="review-product">
      <div className="review-product-top">
        <span className="review-rank">{product.rank}위</span>
        <div className="review-product-name">
          <strong>{product.name.startsWith(product.brand) ? product.name : `${product.brand} ${product.name}`}</strong>
          <a href={product.url} target="_blank" rel="noreferrer">올리브영에서 열기 <Icon name="external" size={13} /></a>
        </div>
      </div>
      {canUpload && (
        <div className="review-slots">
          {info.sorts.map((s) => {
            const n = product.captures[s.id] ?? 0;
            return (
              <label key={s.id} className={`review-slot${n ? ' is-filled' : ''}`}>
                <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={Boolean(uploading)}
                  aria-label={`${product.name} ${s.label} 캡처 올리기`}
                  onChange={(e) => { void upload(s.id, e.currentTarget.files); e.currentTarget.value = ''; }} />
                <span className="review-slot-label">{s.label}</span>
                <span className="review-slot-state">
                  {uploading === s.id ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name={n ? 'check' : 'plus'} size={14} />}
                  {uploading === s.id ? '올리는 중' : n ? `${n}장` : '캡처 올리기'}
                </span>
              </label>
            );
          })}
        </div>
      )}
      {a && <Analysis analysis={a} sorts={info.sorts} />}
    </li>
  );
}

function Chips({ items, tone }: { items: AspectCount[]; tone: 'keep' | 'fix' }) {
  if (!items.length) return <span className="review-meta">없음</span>;
  return <ul className={`review-chips is-${tone}`}>{items.map((x) => <li key={x.aspect}>{x.keywords[0] || x.aspect}<span>{x.count}</span></li>)}</ul>;
}

function Analysis({ analysis: a, sorts }: { analysis: NonNullable<ReviewProduct['analysis']>; sorts: ReviewInfo['sorts'] }) {
  if (a.error) return <p className="review-error">{a.error}</p>;
  return (
    <div className="review-analysis">
      {a.direction ? <p className="review-direction">{a.direction}</p> : <p className="review-meta">{a.message}</p>}
      <dl className="review-facts">
        <dt>지킬 장점</dt><dd><Chips items={a.strengths ?? []} tone="keep" /></dd>
        <dt>줄일 불편</dt><dd><Chips items={a.pains ?? []} tone="fix" /></dd>
        <dt>읽은 후기</dt><dd className="review-meta">{sorts.map((s) => `${s.label} ${a.counts?.[s.id] ?? 0}건`).join(' · ')}</dd>
      </dl>
      {a.direction && a.written === false && <p className="review-meta">후기 집계로 만든 기본 제안이에요.</p>}
      {!!a.reviews?.length && (
        <details className="review-notes">
          <summary>후기 요약 {a.reviews.length}건 보기</summary>
          <ul>{a.reviews.map((r, i) => (
            <li key={i}>
              <span className="review-meta">{sorts.find((s) => s.id === r.sort)?.label}{r.rating ? ` · ★${r.rating}` : ''}</span>
              <p>{r.note}</p>
            </li>
          ))}</ul>
        </details>
      )}
    </div>
  );
}
