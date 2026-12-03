import { useEffect, useRef, useState } from 'react';
import type { ProductSummary } from '../../studio/api';
import { HANDOFF_MS, type OfficeHandoff } from './office-model';

export const officeWorking = (product: ProductSummary) => product.running || product.queued || product.ai_busy;

export function useOfficeHandoffs(pdfId: string | null, products: ProductSummary[], animate: boolean) {
  const [queue, setQueue] = useState<OfficeHandoff[]>([]);
  const pdf = useRef<{ id: string; step: number } | null>(null);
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

    if (arrivals.length) setQueue((previous) => [...previous, ...arrivals]);
  }, [pdfId, products]);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((previous) => previous.slice(1)), animate ? HANDOFF_MS : 1800);
    return () => clearTimeout(timer);
  }, [current, animate]);

  return current;
}
