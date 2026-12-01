import { useState } from 'react';
import { Link } from 'react-router';
import { studioFetch, type ProductDetail, type ProductSummary } from '../../studio/api';
import { Icon } from '../../components/Icon';
import { OfficeModal } from './OfficeModal';
import { officeWorking } from './useOfficeHandoffs';

const step = (product: ProductSummary) => product.stage === 'input' ? '입력·구성안'
  : product.stage === 'plan' ? '구성안·카드 제작' : '카드 검토·디자인';

export function OfficeSupervisorDialog({ products, failedPdf, retryPdf, pdfNeedsReview, editPdf, update, close }: {
  products: ProductSummary[];
  failedPdf: { filename: string; message: string } | null;
  retryPdf: () => void;
  pdfNeedsReview: boolean;
  editPdf: (product: ProductDetail) => void;
  update: (product: ProductDetail) => void;
  close: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [review, setReview] = useState<string | null>(null);
  const [memo, setMemo] = useState('');
  const stopped = products.filter((product) => product.office_attention || product.office_preview?.notice).filter((product) => !officeWorking(product) && product.stage !== 'approved');
  const active = products.filter((product) => product.office_preview && officeWorking(product));

  async function recover(product: ProductSummary, action: 'resume' | 'edit' | 'hold') {
    if (busy) return;
    setBusy(product.id);
    setError('');
    const url = `/products/${encodeURIComponent(product.id)}`;
    try {
      if (action === 'edit') {
        const detail = await studioFetch<ProductDetail>(url);
        if (!detail.actions.can_edit_input) throw new Error('다른 작업이 시작됐어요. 제작 상태를 다시 확인해 주세요.');
        editPdf(detail);
      } else {
        const response = action === 'hold'
          ? await studioFetch<ProductDetail>(`${url}/queue`, { method: 'DELETE' })
          : await studioFetch<ProductDetail>(`${url}/office-resume`, { method: 'POST', body: { memo: review === product.id ? memo : '' } });
        update(response);
        setReview(null);
        setMemo('');
      }
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(null);
    }
  }
  return <OfficeModal title="제작 관리" icon="list" close={close}>
    <div className="office-supervisor">
      <section aria-label="멈춘 제작">
        <h3>확인이 필요한 제작 <span>{stopped.length + Number(Boolean(failedPdf))}</span></h3>
        {error && <p role="alert" className="notice notice-error">{error}</p>}
        {!stopped.length && !failedPdf && <p className="office-muted">멈춘 작업이 없어요.</p>}
        {failedPdf && <article>
          <h4>{failedPdf.filename}</h4>
          <p className="office-muted">PDF 읽기 · {failedPdf.message}</p>
          <button className="btn btn-primary btn-small" type="button" onClick={retryPdf}>{pdfNeedsReview ? 'PDF 내용 확인·수정' : 'PDF 다시 읽기'}</button>
        </article>}
        {stopped.map((product) => <article key={product.id}>
          <h4>{product.name}</h4>
          <span className="office-review-state">{step(product)} · 멈춤</span>
          <p>{product.office_attention || product.office_preview?.notice}</p>
          {review === product.id && <label className="field">다시 확인할 내용
            <textarea rows={3} maxLength={500} value={memo} onChange={(event) => setMemo(event.target.value)} />
          </label>}
          <div className="office-result-actions">
            {product.stage === 'input' && product.office_preview?.pdf && <button className="btn btn-small" type="button" disabled={Boolean(busy)} onClick={() => void recover(product, 'edit')}>PDF 내용 확인·수정</button>}
            {product.stage !== 'input' && review !== product.id && <button className="btn btn-small" type="button" disabled={Boolean(busy)} onClick={() => { setReview(product.id); setMemo(''); }}>재검토 메모</button>}
            <button className="btn btn-primary btn-small" type="button" disabled={Boolean(busy)} onClick={() => void recover(product, 'resume')}>
              <Icon name="refresh" size={15} /> {busy === product.id ? '확인 중…' : '다시 진행'}
            </button>
            <Link className="btn btn-small" to={`/studio/${encodeURIComponent(product.id)}`}>작업 기록</Link>
          </div>
        </article>)}
      </section>
      <section aria-label="진행 중인 제작">
        <h3>진행 중 <span>{active.length}</span></h3>
        {!active.length && <p className="office-muted">진행 중인 작업이 없어요.</p>}
        {active.map((product) => <article key={product.id}>
          <h4>{product.name}</h4>
          <p className="office-muted">{step(product)} · {product.queued ? '대기 중' : '작업 중'}</p>
          {product.queued && <button className="btn btn-small" type="button" disabled={Boolean(busy)} onClick={() => void recover(product, 'hold')}>대기 멈추기</button>}
        </article>)}
      </section>
    </div>
  </OfficeModal>;
}
