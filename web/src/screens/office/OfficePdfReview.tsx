import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { type OfficePdfIdeas } from '../../studio/api';
import { base64, hasOfficePdfFacts, type OfficePdfDraft } from './office-pdf';

export function OfficeIdeaList({ ideas }: { ideas: OfficePdfIdeas }) {
  return <details className="office-ideas">
    <summary>카드 기획 후보 보기</summary>
    <div className="office-ideas-grid">
      {[
        ['제품 특징 기획', ideas.features],
        [ideas.usage_missing ? '사용법이 없을 때의 대체 기획' : '사용법 기획', ideas.usage],
      ].map(([title, items]) => typeof title === 'string' && Array.isArray(items) && <section key={title}>
        <strong>{title}</strong>
        <ol>{items.map((idea) => <li key={idea.title}>
          <strong>{idea.title}</strong><p>{idea.direction}</p>{idea.evidence && <p className="office-muted">자료 근거 · {idea.evidence}</p>}
        </li>)}</ol>
      </section>)}
    </div>
  </details>;
}

export function OfficePdfReview({ initial, draftChanged, save, close }: {
  initial: OfficePdfDraft; draftChanged: (draft: OfficePdfDraft) => void; save: (draft: OfficePdfDraft) => Promise<void>; close: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmWarnings, setConfirmWarnings] = useState(false);
  const [changed, setChanged] = useState(false);
  useEffect(() => { draftChanged(draft); }, [draft, draftChanged]);

  function setValue(key: string, value: string) {
    setDraft((previous) => ({ ...previous, ideas: undefined, values: { ...previous.values, [key]: value } }));
    setChanged(true);
  }
  async function replacePhoto(file: File) {
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 10 * 1024 * 1024 || !file.size) {
      setError('10MB 이하의 PNG 또는 JPG 사진을 골라 주세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await base64(file);
      setDraft((previous) => ({ ...previous, image: {
        file: `office-product-${crypto.randomUUID().slice(0, 8)}.${file.type === 'image/png' ? 'png' : 'jpg'}`,
        desc: '사용자가 직접 확인한 제품 사진', source: file.name, usage: '가능', kind: '제품', data, preview: `data:${file.type};base64,${data}`,
      } }));
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !hasOfficePdfFacts(draft) || (draft.warnings.length && !confirmWarnings)) return;
    setBusy(true);
    setError('');
    try {
      await save(draft);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <form className="office-review-form" onSubmit={submit}>
    <p className="office-muted">{initial.filename} · PDF에서 읽은 내용을 대조하고, 확인한 사실만 적어 주세요.</p>
    <label className="field">제품명<input value={draft.values['제품명'] ?? ''} onChange={(event) => setValue('제품명', event.target.value)} required /></label>
    <label className="field">주요 특징 <small>자료에서 확인한 특징을 한 줄에 하나씩 적어요.</small>
      <textarea rows={4} value={draft.values['주요 특징'] ?? ''} onChange={(event) => setValue('주요 특징', event.target.value)} required />
    </label>
    <label className="field">사용 방법 <small>자료에 없으면 비워 두면 돼요.</small>
      <textarea rows={3} value={draft.values['사용 방법'] ?? ''} onChange={(event) => setValue('사용 방법', event.target.value)} />
    </label>
    <div className="office-review-photo">
      {draft.image?.preview ? <img src={draft.image.preview} alt="제작에 사용할 제품 사진" /> : <p className="office-muted">사용할 제품 사진이 없어요.</p>}
      <div className="office-result-actions">
        <label className="btn btn-small file-btn"><Icon name="image" size={16} /> 사진 선택
          <input type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void replacePhoto(file);
          }} />
        </label>
        {draft.image && <button className="btn btn-small" type="button" disabled={busy} onClick={() => setDraft((previous) => ({ ...previous, image: null }))}>사진 빼기</button>}
      </div>
    </div>
    {draft.ideas && !changed && <OfficeIdeaList ideas={draft.ideas} />}
    {changed && <p className="office-muted">기획 후보는 수정한 원문으로 다시 만들어요.</p>}
    {!!initial.warnings.length && <label className="office-review-check">
      <input type="checkbox" checked={confirmWarnings} onChange={(event) => setConfirmWarnings(event.target.checked)} />
      <span>PDF의 추출 경고를 확인했고, 입력 칸을 제품 자료와 대조했어요.</span>
    </label>}
    {!!error && <p role="alert" className="notice notice-error">{error}</p>}
    <div className="office-result-actions">
      <button className="btn btn-primary" disabled={busy || !hasOfficePdfFacts(draft) || (!!initial.warnings.length && !confirmWarnings)} type="submit">
        {draft.corrected ? '보완한 내용으로 새로 만들기' : '확인하고 제작 시작'}
      </button>
      <button className="btn" disabled={busy} type="button" onClick={close}>닫기</button>
    </div>
  </form>;
}
