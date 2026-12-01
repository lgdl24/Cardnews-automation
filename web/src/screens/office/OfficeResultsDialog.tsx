import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { downloadBlob } from '../../lib/download';
import { buildZip } from '../../lib/zip';
import { pngUrl, studioFetch, usePolling, type ProductDetail, type ProductSummary } from '../../studio/api';
import { GlowifResearchHistory } from '../studio/GlowifResearchHistory';
import { OfficeIdeaList } from './OfficePdfReview';
import { OfficeResultPublishing } from './OfficeResultPublishing';

interface Props {
  products: ProductSummary[];
  loading: boolean;
  close: () => void;
  manage: () => void;
  update: (product: ProductDetail) => void;
  correctPdf: (product: ProductDetail) => void;
}

export function isOfficeResult(product: ProductSummary) {
  return Boolean(product.thumb && product.card_count && product.png_count === product.card_count &&
    (product.stage === 'copy' || product.stage === 'approved') &&
    !product.running && !product.queued && !product.ai_busy);
}

const sourceLabel = (p: ProductSummary) => p.glowif?.source === 'editorial-concept' ? '가상 기획' : p.glowif ? '후기 조사' : '직접 입력';
type Filter = 'all' | 'research' | 'direct';
const resultState = (product: ProductSummary) => product.instagram?.published ? '게시 완료'
  : product.instagram?.scheduled_at ? '게시 예약' : product.stage === 'approved' ? '승인 완료'
    : product.office_attention || product.office_preview?.notice ? '초안 · 제작 멈춤' : '검토 필요';

export function OfficeResultsDialog({ products, loading, close, manage, update, correctPdf }: Props) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<ProductSummary | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [publish, setPublish] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const detail = usePolling(
    () => selected ? studioFetch<ProductDetail>(`/products/${encodeURIComponent(selected.id)}`) : Promise.resolve(null),
    [selected?.id], () => null,
  );
  const result = detail.data?.id === selected?.id ? detail.data : null;
  const visible = products.filter((p) => filter === 'all' || (filter === 'research') === Boolean(p.glowif));
  const cards = result?.pngs ?? [];
  const active = preview === null ? null : cards[preview];
  const url = (card: { file: string; v: number }) => pngUrl(selected!.id, card.file, card.v);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (selected) {
      dialog.current?.scrollTo({ top: 0 });
      back.current?.focus();
    }
  }, [selected, preview === null, publish]);

  function dismiss() {
    dialog.current?.close();
    close();
  }

  async function downloadAll() {
    if (!selected || !cards.length || zipping) return;
    const id = selected.id;
    setZipping(true);
    setDownloadError('');
    try {
      downloadBlob(await buildZip(cards.map((card) => ({ name: card.file, url: url(card) }))), `${id}-cards.zip`);
    } catch {
      setDownloadError('카드 파일을 받지 못했어요. 다시 시도해 주세요.');
    } finally {
      setZipping(false);
    }
  }

  return (
    <dialog ref={dialog} className="office-dialog office-results-dialog" aria-labelledby={title}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (publish) setPublish(false);
        else if (preview !== null) setPreview(null);
        else dismiss();
      }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="office-dialog-inner">
        <header className="office-dialog-head">
          <div className="office-dialog-identity">
            <span className="office-dialog-role-icon"><Icon name="layers" size={24} /></span>
            <h2 id={title}>결과물</h2>
          </div>
          <button className="btn btn-ghost office-close" type="button" aria-label="결과물 닫기" onClick={dismiss}><Icon name="x" /></button>
        </header>
        {selected ? (
          <section className="office-result-detail">
            <div className="office-result-actions">
              <button type="button" ref={back} className="btn btn-small" onClick={() => {
                if (publish) setPublish(false);
                else if (preview !== null) setPreview(null);
                else { setSelected(null); setDownloadError(''); }
              }}><Icon name="back" size={16} /> {preview === null && !publish ? '결과물 목록' : '카드 모아보기'}</button>
              {!!cards.length && <button type="button" className="btn btn-small btn-primary" onClick={downloadAll} disabled={zipping}>
                <Icon name="download" size={16} /> {zipping ? '다운로드 준비 중' : '전체 ZIP 다운로드'}
              </button>}
              {!!cards.length && !publish && <button type="button" className="btn btn-small" onClick={() => { setPreview(null); setPublish(true); }}>
                <Icon name="external" size={16} /> 인스타 게시
              </button>}
              {result?.office_preview?.pdf && !publish && preview === null && <button type="button" className="btn btn-small" onClick={() => correctPdf(result)}>PDF 내용 보완</button>}
            </div>
            <h3>{selected.name}</h3>
            <span className="office-result-source">{sourceLabel(selected)}</span>
            <span className="office-review-state">{resultState(result ?? selected)}</span>
            {result?.office_preview?.pdf && !result.ai_card?.applied.length && <span className="office-result-source">기본 템플릿</span>}
            {result?.office_ideas && !publish && preview === null && <OfficeIdeaList ideas={result.office_ideas} />}
            {selected.glowif?.run_id && !publish && preview === null && <GlowifResearchHistory runId={selected.glowif.run_id}
              productName={(id) => id === selected.id ? selected.name : undefined} />}
            {downloadError && <p role="alert">{downloadError}</p>}
            {detail.error ? <p role="alert">카드 이미지를 불러오지 못했어요.</p>
              : !result ? <p role="status">카드 이미지를 불러오고 있어요.</p>
              : publish ? <OfficeResultPublishing product={result} manage={manage} update={(product) => { detail.setData(product); update(product); }} />
              : preview !== null && active ? (
                <div className="office-card-preview">
                  <img alt={`${preview + 1}번 카드 큰 미리보기`} src={url(active)} />
                  <div className="office-result-actions">
                    <button type="button" className="btn btn-small" disabled={!preview} onClick={() => setPreview(preview - 1)}>이전</button>
                    <span>{preview + 1} / {cards.length}</span>
                    <button type="button" className="btn btn-small" disabled={preview + 1 === cards.length} onClick={() => setPreview(preview + 1)}>다음</button>
                    <a className="btn btn-small" href={url(active)} download={`${selected.id}-${active.file}`}>PNG 다운로드</a>
                  </div>
                </div>
              ) : (
                <ol className="office-result-grid">{cards.map((card, index) => (
                  <li key={card.file}>
                    <button type="button" aria-label={`${index + 1}번 카드 크게 보기`} onClick={() => setPreview(index)}>
                      <img alt={`${index + 1}번 카드`} src={url(card)} loading="lazy" />
                      <span>{index + 1}번 카드 · 크게 보기</span>
                    </button>
                  </li>
                ))}</ol>
              )}
          </section>
        ) : (
          <section className="office-result-detail">
            <div className="office-result-actions" role="group" aria-label="제작 출처">
              {([['all', '전체'], ['research', '후기 조사'], ['direct', '직접 입력']] as const).map(([value, label]) => (
                <button key={value} type="button" className={`btn btn-small${filter === value ? ' btn-primary' : ''}`}
                  aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
              ))}
            </div>
            {loading && <p role="status">결과물을 불러오고 있어요.</p>}
            {!loading && !visible.length && <p className="office-muted">이 출처에서 볼 수 있는 카드뉴스가 없어요.</p>}
            <ul className="office-result-grid">{visible.map((product) => (
              <li key={product.id}>
                <button type="button" onClick={() => setSelected(product)}>
                  {product.thumb && <img alt="" src={pngUrl(product.id, product.thumb.file, product.thumb.v)} loading="lazy" />}
                  <strong>{product.name}</strong><span>{sourceLabel(product)} · {product.png_count}장 · {resultState(product)}</span>
                  <span>상세 보기</span>
                </button>
              </li>
            ))}</ul>
          </section>
        )}
      </div>
    </dialog>
  );
}
