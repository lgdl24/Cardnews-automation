import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { pngUrl, studioFetch, usePolling, type ProductDetail, type ProductSummary } from '../../studio/api';

interface Props {
  products: ProductSummary[];
  loading: boolean;
  close: () => void;
}

export function isOfficeResult(product: ProductSummary) {
  return Boolean(product.thumb && product.card_count && product.png_count === product.card_count &&
    (product.stage === 'copy' || product.stage === 'approved') &&
    !product.running && !product.queued && !product.ai_busy && (product.stage === 'approved' || !product.office_preview?.notice));
}

export function OfficeResultsDialog({ products, loading, close }: Props) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState<ProductSummary | null>(null);
  const detail = usePolling(
    () => selected ? studioFetch<ProductDetail>(`/products/${encodeURIComponent(selected.id)}`) : Promise.resolve(null),
    [selected?.id], () => null,
  );
  const result = detail.data?.id === selected?.id ? detail.data : null;
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (selected) {
      dialog.current?.scrollTo({ top: 0 });
      back.current?.focus();
    }
  }, [selected]);
  function dismiss() {
    dialog.current?.close();
    close();
  }

  return (
    <dialog ref={dialog} className="office-dialog office-results-dialog" aria-labelledby={title}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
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
            <button type="button" ref={back} className="btn btn-small" onClick={() => setSelected(null)}><Icon name="back" size={16} /> 결과물 목록</button>
            <h3>{selected.name}</h3>
            {detail.error ? <p role="alert">카드 이미지를 불러오지 못했어요.</p>
              : !result ? <p role="status">카드 이미지를 불러오고 있어요.</p>
                : <ol className="office-result-grid">{result.pngs.map(({ file, v }, index) => (
                  <li key={file}>
                    <img alt={`${index + 1}번 카드`} src={pngUrl(result.id, file, v)} loading="lazy" />
                    <span>{index + 1}번 카드</span>
                  </li>
                ))}</ol>}
          </section>
        ) : (
          <section className="office-result-detail">
            {loading && <p role="status">결과물을 불러오고 있어요.</p>}
            {!loading && !products.length && <p className="office-muted">완성된 카드뉴스가 없어요.</p>}
            <ul className="office-result-grid">{products.map((product) => (
              <li key={product.id}>
                <button type="button" onClick={() => setSelected(product)}>
                  {product.thumb && <img alt="" src={pngUrl(product.id, product.thumb.file, product.thumb.v)} loading="lazy" />}
                  <strong>{product.name}</strong><span>카드 {product.png_count}장</span>
                </button>
              </li>
            ))}</ul>
          </section>
        )}
      </div>
    </dialog>
  );
}
