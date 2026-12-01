import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { studioFetch, usePolling, type GlowifResearchStatus } from '../../studio/api';
import { GlowifResearchHistory } from './GlowifResearchHistory';

export function GlowifResearch({ onDraft }: { onDraft: () => void }) {
  const { data, error, refresh, setData } = usePolling(
    () => studioFetch<GlowifResearchStatus>('/glowif/research'), [],
    (value) => value?.status === 'running' ? 2000 : 12000,
  );
  const [starting, setStarting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const draftId = data?.draft_id;
  useEffect(() => { if (draftId) onDraft(); }, [draftId, onDraft]);
  const busy = starting || data?.status === 'running';

  async function start() {
    setStarting(true);
    setRequestError(null);
    try {
      setData(await studioFetch<GlowifResearchStatus>('/glowif/research', { method: 'POST', body: { make_cards: true } }));
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : '검색을 시작하지 못했어요.');
    } finally {
      setStarting(false);
      refresh();
    }
  }

  return (
    <section className="glowif-research" aria-label="Glowif 공개 후기 검색">
      <div className="glowif-research-copy">
        <strong>공개 후기를 검색하고 카드뉴스 만들기</strong>
        <p className="muted">제품 최대 3개와 제품당 후기 최대 4건을 확인해요. 근거가 부족할 때는 가상 기획으로 카드뉴스를 만들어요.</p>
        <div aria-live="polite">
          {data?.message && <p>{data.message}</p>}
          {!!data?.products && data.status !== 'running' && <p className="muted">제품 {data.products}개 확인 · 검증한 새 후기 {data.reviews ?? 0}건</p>}
          {!!data?.pending && <p className="muted">보관한 후보 {data.pending}개 · 제작 가능 {data.ready ?? 0}개</p>}
          {draftId && <Link to={`/studio/${draftId}`}>새 구성안 보기 <Icon name="arrow" size={14} /></Link>}
        </div>
        <GlowifResearchHistory updated={data?.finished_at} />
        {(requestError || error) && <p role="alert">{requestError || '검색 상태를 불러오지 못했어요.'}</p>}
      </div>
      <button type="button" className="btn btn-primary" disabled={busy || !data} onClick={start}>
        {busy ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name="search" size={18} />}
        {busy ? '검색 작업 진행 중' : '지금 검색하고 카드 만들기'}
      </button>
    </section>
  );
}
