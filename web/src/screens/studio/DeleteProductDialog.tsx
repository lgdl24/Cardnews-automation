import { useEffect, useId, useRef, useState } from 'react';
import { studioFetch, type ProductSummary } from '../../studio/api';
import { invalidateProductData } from '../../data/load';

export function DeleteProductDialog({ product, onClose, onDeleted }: {
  product: ProductSummary;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await studioFetch<{ deleted: boolean }>(`/products/${encodeURIComponent(product.id)}`, { method: 'DELETE' });
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
      return;
    }
    invalidateProductData(product.id);
    onDeleted(product.id);
  }

  return <dialog ref={dialog} className="leave-dialog product-delete-dialog" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <h2 id={title}>제품을 삭제할까요?</h2>
    <p><strong>{product.name}</strong> ({product.id})의 입력 자료, 이미지, 카드뉴스, 제작·게시 기록 및 웹 내보내기 결과를 모두 삭제해요. 삭제 후 복구할 수 없어요.</p>
    {product.instagram?.published && <p>인스타그램에 이미 올라간 게시물은 인스타그램에서 직접 관리해 주세요.</p>}
    {product.delete_blocked && <p className="notice notice-warn" role="status">{product.delete_blocked}</p>}
    {error && <p className="notice notice-error" role="alert">{error}</p>}
    <div className="product-delete-actions">
      <button className="btn" disabled={busy} onClick={onClose} autoFocus>취소</button>
      <button className="btn product-delete-confirm" disabled={busy || Boolean(product.delete_blocked)} onClick={() => void remove()}>
        {busy ? '삭제 중…' : '제품 영구 삭제'}
      </button>
    </div>
  </dialog>;
}
