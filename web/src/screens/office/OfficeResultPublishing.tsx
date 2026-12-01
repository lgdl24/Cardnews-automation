import { useState } from 'react';
import { Link } from 'react-router';
import { PublishPanel } from '../studio/PublishPanel';
import { pngUrl, studioFetch, type ProductDetail } from '../../studio/api';

export function OfficeResultPublishing({ product, update, manage }: {
  product: ProductDetail; update: (product: ProductDetail) => void; manage: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const source = product.cards?.sources ?? [];
  const issues = [...(product.validation?.errors ?? []), ...(product.validation?.cautions ?? [])];
  const stopped = product.office_attention || product.office_preview?.notice;
  const blocked = Boolean(stopped || issues.length || !product.actions.can_approve_final);

  async function approve() {
    if (!checked || busy || blocked) return;
    setBusy(true);
    setError('');
    try {
      update(await studioFetch<ProductDetail>(`/products/${encodeURIComponent(product.id)}/approve`, { method: 'POST', body: { stage: 'final' } }));
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (product.stage === 'approved') return <PublishPanel detail={product} />;
  return <section className="office-publish-review" aria-label="인스타 게시 준비">
    <h4>인스타 게시 전 카드 확인</h4>
    <p>카드 이미지 속 문구와 원문 근거를 확인하고 최종 승인하면, 계정 확인과 게시 전 점검이 열려요.</p>
    {stopped && <p className="notice notice-warn" role="status">{stopped}</p>}
    {!stopped && product.actions.ai_pending && <p className="office-muted">GPT 디자인 5장이 준비되면 승인할 수 있어요.</p>}
    {issues.length > 0 && <ul className="office-review-issues">{issues.map((issue, index) => (
      <li key={index}>{issue.where} · {issue.message}</li>
    ))}</ul>}
    <details className="office-ideas">
      <summary>카드별 승인 문구와 원문 근거</summary>
      <ol className="office-publish-cards">{product.cards?.cards.map((card) => (
        <li key={card.no}>
          <strong>{card.no}장 · {card.copy?.title || '제목 없음'}</strong>
          {product.pngs[card.no - 1] && <img loading="lazy" src={pngUrl(product.id, product.pngs[card.no - 1]!.file, product.pngs[card.no - 1]!.v)}
            alt={`${card.no}번 검토할 카드`} width={220} height={220} />}
          {card.copy && Object.entries(card.copy).filter(([key]) => key !== 'title').map(([key, value]) => (
            Array.isArray(value) ? <ul key={key}>{value.map((line, index) => <li key={index}>{line}</li>)}</ul>
              : <p key={key}>{String(value)}</p>
          ))}
          {source.filter((entry) => card.evidence?.includes(entry.id)).map((entry) => <blockquote key={entry.id}>{entry.quote}</blockquote>)}
        </li>
      ))}</ol>
    </details>
    <label className="office-review-check">
      <input type="checkbox" checked={checked} disabled={blocked || busy} onChange={(event) => setChecked(event.target.checked)} />
      <span>이미지에 적힌 글과 제품 사진을 확인했어요.</span>
    </label>
    {error && <p role="alert" className="notice notice-error">{error}</p>}
    <div className="office-result-actions">
      <button type="button" className="btn btn-primary" disabled={!checked || blocked || busy} onClick={() => void approve()}>카드 최종 승인</button>
      {stopped && <button className="btn" type="button" onClick={manage}>제작 관리 열기</button>}
      <Link className="btn" to={`/studio/${encodeURIComponent(product.id)}`}>카드 다시 검토</Link>
    </div>
  </section>;
}
