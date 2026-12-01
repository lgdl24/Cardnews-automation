import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { pngUrl, studioFetch, usePolling, type ProductSummary } from '../../studio/api';
import { workStatus } from '../../studio/status';

type Desk = 'research' | 'compliance' | 'production';
const titles: Record<Desk, string> = { research: 'Glowif 제작 목록', compliance: '실제 검토 목록', production: '실제 제작 목록' };
const priority: Record<string, number> = { failed: 0, review: 1, running: 2, queued: 3, neutral: 4, done: 5 };

export function OfficeProductList({ desk, open }: { desk: Desk; open: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const list = usePolling(
    () => studioFetch<{ products: ProductSummary[] }>(desk === 'research' ? '/products?source=glowif' : '/products'),
    [desk], (data) => data?.products.some((item) => item.running || item.queued) ? 2000 : 8000,
  );
  const products = (list.data?.products ?? [])
    .filter((item) => desk === 'research' ? Boolean(item.glowif) : desk === 'production' || item.stage === 'plan' || item.stage === 'copy')
    .map((item) => ({ item, status: workStatus(item) }))
    .sort((a, b) => (priority[a.status.tone] ?? 9) - (priority[b.status.tone] ?? 9) ||
      (b.item.updated_at ?? '').localeCompare(a.item.updated_at ?? ''));
  const term = query.toLowerCase().trim();
  const visible = products.filter(({ item }) => `${item.name} ${item.brand ?? ''} ${item.id}`.toLowerCase().includes(term));
  return (
    <section className="office-desk-section office-live" aria-label={titles[desk]}>
      <h3>{titles[desk]}</h3>
      {list.error && <p role="status" className="office-muted">작업 목록에 연결하지 못했어요. 작업실 상태를 확인해 주세요.</p>}
      {!list.data && !list.error && <p role="status" className="office-muted">제품을 불러오는 중이에요.</p>}
      {list.data && products.length === 0 && <p className="office-muted">{desk === 'compliance' ? '검토할 제품이 없어요.' : '표시할 제작 제품이 없어요.'}</p>}
      {products.length > 4 && <label className="office-brief">제품 검색
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="제품명으로 찾기" />
      </label>}
      {term && visible.length === 0 && <p className="office-muted">검색 결과가 없어요.</p>}
      {visible.length > 0 && <ul className="office-live-list">{visible.map(({ item, status }) => (
        <li key={item.id}>
          <button type="button" onClick={() => open(item.id)}>
            {item.thumb ? <img src={pngUrl(item.id, item.thumb.file, item.thumb.v)} alt="" loading="lazy" />
              : <span className="office-live-mark"><Icon name={desk === 'compliance' ? 'doc' : 'image'} size={20} /></span>}
            <span className="office-live-name"><strong>{item.name}</strong>{item.brand && <small>{item.brand}</small>}</span>
            <span className={`pill pill-${status.tone}`}>{status.label}</span>
          </button>
        </li>
      ))}</ul>}
    </section>
  );
}
