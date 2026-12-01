import { useEffect, useRef, useState } from 'react';
import type { GlowifResearchStatus, ProductSummary } from '../../studio/api';
import { HANDOFF_MS, type OfficeHandoff } from './office-model';

export const officeWorking = (product: ProductSummary) => product.running || product.queued || product.ai_busy;

export function useOfficeHandoffs(pdfId: string | null, products: ProductSummary[], search: GlowifResearchStatus | null | undefined, animate: boolean) {
  const [queue, setQueue] = useState<OfficeHandoff[]>([]);
  const pdf = useRef<{ id: string; step: number } | null>(null);
  const research = useRef<{ startedAt?: string } | null>(null);
  const lastResearchHandoff = useRef<string>(null);
  const current = queue[0];

  useEffect(() => {
    const arrivals: OfficeHandoff[] = [];
    const product = products.find(({ id }) => id === pdfId);
    if (product?.office_preview?.pdf === true && !product.office_preview.notice &&
      (officeWorking(product) || product.stage === 'copy' || product.stage === 'approved')) {
      if (pdf.current?.id !== product.id) pdf.current = { id: product.id, step: 0 };
      if (pdf.current.step === 0) {
        arrivals.push({ id: `${product.id}:pdf`, from: 'materials', to: 'compliance', item: '제품 자료' });
        pdf.current.step = 1;
      }
      if (pdf.current.step === 1 && product.stage !== 'input') {
        arrivals.push({ id: `${product.id}:plan`, from: 'compliance', to: 'production', item: '검토한 구성안' });
        pdf.current.step = 2;
      }
    }

    if (search?.status === 'running') research.current = { startedAt: search.started_at };
    if (search?.status === 'failed' || search?.status === 'skipped') research.current = null;
    if (research.current && search?.status === 'created' && search.draft_id && search.draft_id !== lastResearchHandoff.current &&
      (!research.current.startedAt || !search.started_at || search.started_at >= research.current.startedAt)) {
      const draft = products.find(({ id }) => id === search.draft_id);
      if (draft?.office_preview?.pdf === false && !draft.office_preview.notice &&
        (officeWorking(draft) || draft.stage === 'copy' || draft.stage === 'approved')) {
        arrivals.push({ id: `${draft.id}:research`, from: 'research', to: 'production', item: '검토한 제품 기획안' });
        lastResearchHandoff.current = draft.id;
        research.current = null;
      }
    }
    if (arrivals.length) setQueue((previous) => [...previous, ...arrivals]);
  }, [pdfId, products, search]);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((previous) => previous.slice(1)), animate ? HANDOFF_MS : 1800);
    return () => clearTimeout(timer);
  }, [current, animate]);

  return current;
}
