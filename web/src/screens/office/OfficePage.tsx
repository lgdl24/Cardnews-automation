import { Component, lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { studioFetch, usePolling, useStudioStatus, type ProductDetail } from '../../studio/api';
import { OfficeWorkDialog } from './OfficeWorkDialog';
import type { OfficePdfDraft } from './office-pdf';
import {
  advanceRun, decideRun, employees, employeeStatus, employeeStatusLabel, readRuns, saveRuns, startRun,
  type EmployeeId, type EmployeeStatus, type GlowifSearch, type OfficeRun, type OfficeSource, type OfficeTrigger,
} from './office-model';
import './office.css';

const OfficeScene = lazy(() => import('./OfficeScene'));
type Room = EmployeeId | 'overview';
const busy = (run: OfficeRun | undefined) => run?.status === 'running' || run?.status === 'review';

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function OfficePage() {
  const [runs, setRuns] = useState(readRuns);
  const [room, setRoom] = useState<Room>('overview');
  const [desk, setDesk] = useState<{ id: EmployeeId; product?: string } | null>(null);
  const [flat, setFlat] = useState(false);
  const [reset, setReset] = useState(0);
  const [pdfDraft, setPdfDraft] = useState<OfficePdfDraft | null>(null);
  const [pdfProduct, setPdfProduct] = useState<string | null>(null);
  const [pdfReading, setPdfReading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [startingSearch, setStartingSearch] = useState(false);
  const { status: studio } = useStudioStatus();
  const connected = Boolean(studio);
  const search = usePolling<GlowifSearch | null>(
    () => connected ? studioFetch<GlowifSearch>('/glowif/research') : Promise.resolve(null),
    [connected], (value) => value?.status === 'running' ? 2000 : value ? 12000 : null,
  );
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { data: pdfWork } = usePolling(
    () => pdfProduct ? studioFetch<ProductDetail>(`/products/${encodeURIComponent(pdfProduct)}`) : Promise.resolve(null),
    [pdfProduct], (product) => product?.actions.running || product?.actions.ai_busy ? 2200 : null,
  );
  const current = runs[0];
  const activeEmployee = employees.find((employee) => employee.id === desk?.id);
  const displayed = room === 'overview' ? employees : employees.filter((employee) => employee.id === room);
  const researchDemo = employeeStatus(runs.find((run) => run.source === 'glowif'), 'research');
  const statuses: Record<EmployeeId, EmployeeStatus> = {
    materials: pdfReading ? 'running' : (pdfDraft || pdfProduct) ? 'done'
      : employeeStatus(runs.find((run) => run.source === 'pdf'), 'materials'),
    research: startingSearch || search.data?.status === 'running' ? 'running'
      : researchDemo !== 'idle' ? researchDemo
        : search.data?.status === 'created' ? 'done' : search.data?.status === 'failed' ? 'failed' : 'idle',
    compliance: pdfWork?.office_preview?.notice && pdfWork.stage === 'plan' ? 'review' : employeeStatus(current, 'compliance'),
    production: pdfWork?.job?.status === 'queued' ? 'queued'
      : pdfWork?.actions.running || pdfWork?.actions.ai_busy ? 'running'
        : pdfWork?.office_preview?.notice || pdfWork?.job?.ok === false ? 'failed'
          : pdfWork?.pngs.length ? 'done' : employeeStatus(current, 'production'),
  };

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => { saveRuns(runs); }, [runs]);
  const dueAt = current?.dueAt;
  useEffect(() => {
    if (dueAt == null) return;
    const timer = window.setTimeout(() => {
      const now = Math.max(dueAt, Date.now());
      setRuns(([first, ...older]) => first ? [advanceRun(first, now), ...older] : []);
    }, Math.max(dueAt - Date.now(), 0));
    return () => window.clearTimeout(timer);
  }, [dueAt]);

  function chooseRoom(next: Room) {
    setRoom(next);
    setReset((previous) => previous + 1);
  }

  function openDesk(id: EmployeeId, product?: string) {
    chooseRoom(id);
    setDesk({ id, product });
  }

  function registeredPdf(id: string, move: boolean) {
    setPdfProduct(id);
    setPdfDraft(null);
    if (move) openDesk('production', id);
  }

  function launch(instruction: string, source: OfficeSource, trigger: OfficeTrigger, flagged: boolean) {
    if (busy(current)) return;
    const next = startRun(instruction, source, trigger, flagged, Date.now());
    setRuns((previous) => [next, ...previous].slice(0, 12));
  }

  function decide(accept: boolean) {
    if (!current || current.status !== 'review') return;
    const now = Date.now();
    setRuns(([first, ...older]) => first ? [decideRun(first, accept, now), ...older] : []);
    if (accept) openDesk('production');
  }

  async function startLiveSearch() {
    if (!search.data || search.data.status === 'running' || startingSearch) return;
    setStartingSearch(true);
    setSearchError(null);
    try {
      search.setData(await studioFetch<GlowifSearch>('/glowif/research', { method: 'POST', body: {} }));
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : '후기 검색을 시작하지 못했어요.');
    } finally {
      setStartingSearch(false);
      search.refresh();
    }
  }

  const planView = (
    <div className="office-plan" aria-label="2D 사무실">
      {displayed.map((item) => (
        <button type="button" key={item.id} onClick={() => setDesk({ id: item.id })}
          style={{ '--employee-color': item.color } as CSSProperties}>
          <Icon name={item.icon} size={31} />
          <strong>{item.name}</strong>
          <span>{employeeStatusLabel[statuses[item.id]]}</span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="office-page" aria-label="AI 오피스">
      <h1 className="office-sr-only">AI 오피스</h1>
      <section className="office-scene" aria-label="사무실 장면" data-room={room}>
        {flat ? planView : (
          <SceneBoundary fallback={planView}>
            <Suspense fallback={<p className="office-scene-message" role="status">사무실을 불러오는 중이에요.</p>}>
              <OfficeScene room={room} statuses={statuses} select={(id) => setDesk({ id })} reset={reset} reducedMotion={reducedMotion} fallback={planView} />
            </Suspense>
          </SceneBoundary>
        )}
        <div className="office-keyboard">
          {displayed.map((employee) => <button key={employee.id} type="button" onClick={() => setDesk({ id: employee.id })}>{employee.name} 업무 열기</button>)}
        </div>
      </section>
      <nav className="office-dock" aria-label="오피스 공간 이동">
        <button type="button" aria-current={room === 'overview' ? 'location' : undefined} onClick={() => chooseRoom('overview')}>
          <Icon name="layers" size={20} /><span>전체</span>
        </button>
        {employees.map((employee) => (
          <button key={employee.id} type="button" aria-current={room === employee.id ? 'location' : undefined}
            onClick={() => chooseRoom(employee.id)} style={{ '--employee-color': employee.color } as CSSProperties}>
            <Icon name={employee.icon} size={20} /><span>{employee.name}</span>
            {statuses[employee.id] !== 'idle' && statuses[employee.id] !== 'queued' &&
              <span className="office-room-status office-state" data-state={statuses[employee.id]} title={employeeStatusLabel[statuses[employee.id]]} aria-hidden="true" />}
          </button>
        ))}
        <details className="office-settings">
          <summary aria-label="보기 설정"><Icon name="monitor" size={20} /><span>보기</span></summary>
          <div className="office-settings-menu">
            <button type="button" onClick={() => setFlat((previous) => !previous)}>{flat ? '3D로 보기' : '2D로 보기'}</button>
            {!flat && <button type="button" onClick={() => setReset((previous) => previous + 1)}>시점 초기화</button>}
            <Link to="/">콘텐츠 라이브러리</Link>
          </div>
        </details>
      </nav>
      {activeEmployee && (
        <OfficeWorkDialog key={activeEmployee.id} employee={activeEmployee} status={statuses[activeEmployee.id]}
          runs={runs} active={current} blocked={busy(current)} pdfDraft={pdfDraft} pdfProduct={pdfProduct} onPdfDraft={setPdfDraft} initialProduct={desk?.product}
          onPdfRegistered={registeredPdf} onViewPdfProduct={(id) => openDesk('production', id)}
          pdfReading={pdfReading}
          search={search.data ?? null} searchError={searchError} startingSearch={startingSearch} onSearch={startLiveSearch}
          onPdfReading={(reading) => { setPdfReading(reading); if (reading) { setPdfDraft(null); setPdfProduct(null); } }}
          close={() => setDesk(null)} open={openDesk} launch={launch} decide={decide} />
      )}
    </main>
  );
}
