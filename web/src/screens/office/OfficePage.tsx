import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { studioFetch, usePolling, useStudioStatus, type ProductDetail, type ProductSummary, type GlowifResearchStatus } from '../../studio/api';
import { OfficeWorkDialog, type OfficeTask } from './OfficeWorkDialog';
import { OfficeResultsDialog, isOfficeResult } from './OfficeResultsDialog';
import { hasOfficePdfFacts, readOfficePdf, reviewSavedPdf, submitOfficePdf, type OfficePdfDraft } from './office-pdf';
import { OfficeModal } from './OfficeModal';
import { OfficePdfReview } from './OfficePdfReview';
import { OfficeSupervisorDialog } from './OfficeSupervisorDialog';
import { employees, employeeName, employeeStatusLabel, type EmployeeId, type EmployeeStatus } from './office-model';
import { officeWorking as working, useOfficeHandoffs } from './useOfficeHandoffs';
import './office.css';

const OfficeScene = lazy(() => import('./OfficeScene'));
type Room = EmployeeId | 'overview';
const pdfSteps = ['materials', 'compliance', 'production'] as const;
const stageOwner = (item: ProductSummary) => item.stage === 'input' ? 'compliance' : 'production';
const startWays = employees.filter(({ id }) => id === 'materials' || id === 'research');
const floorOrder = [...employees].sort((a, b) => a.desk[1] - b.desk[1] || a.desk[0] - b.desk[0]);
const noProducts: ProductSummary[] = [];

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function OfficePage() {
  const [room, setRoom] = useState<Room>('overview');
  const [desk, setDesk] = useState<EmployeeId | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [showSupervisor, setShowSupervisor] = useState(false);
  const [showPdfReview, setShowPdfReview] = useState(false);
  const [pdfDraft, setPdfDraft] = useState<OfficePdfDraft | null>(null);
  const [failedPdf, setFailedPdf] = useState<File | null>(null);
  const [flat, setFlat] = useState(false);
  const [reset, setReset] = useState(0);
  const [uploading, setUploading] = useState<string | null>(null);
  const [latest, setLatest] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [startingSearch, setStartingSearch] = useState(false);
  const staffLabels = useRef<Partial<Record<EmployeeId, HTMLButtonElement>>>({});
  const labelFor = useCallback((id: EmployeeId) => staffLabels.current[id], []);
  const uploadingRef = useRef(false);
  const { status: studio } = useStudioStatus();
  const connected = Boolean(studio);
  const list = usePolling(
    () => connected ? studioFetch<{ products: ProductSummary[] }>('/products') : Promise.resolve(null),
    [connected], (value) => !connected ? null : value?.products.some(working) ? 1800 : 6500,
  );
  const search = usePolling<GlowifResearchStatus | null>(
    () => connected ? studioFetch<GlowifResearchStatus>('/glowif/research') : Promise.resolve(null),
    [connected], (value) => value?.status === 'running' ? 2000 : value ? 12000 : null,
  );
  const draftId = search.data?.draft_id;
  const refreshProducts = list.refresh;
  useEffect(() => {
    if (draftId) refreshProducts();
  }, [draftId, refreshProducts]);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const products = list.data?.products ?? noProducts;
  const handoff = useOfficeHandoffs(latest, products, search.data, !flat && !reducedMotion);
  const results = products.filter(isOfficeResult);
  const stopped = products.filter((product) => (product.office_attention || product.office_preview?.notice) && !working(product) && product.stage !== 'approved').length;
  const attentionCount = stopped + Number(Boolean(failedPdf || (pdfDraft && !pdfDraft.saved)));
  const hit = products.find((item) => item.id === latest);
  const activeEmployee = employees.find((employee) => employee.id === desk);
  const displayed = room === 'overview' ? floorOrder : employees.filter((employee) => employee.id === room);

  const tasks: Record<EmployeeId, OfficeTask[]> = { materials: [], research: [], compliance: [], production: [] };
  if (uploading) tasks.materials.push({ id: 'upload', title: uploading, message: 'PDF에서 제품 설명과 사진을 읽고 있어요.', state: 'running' });
  if (startingSearch || search.data?.status === 'running') {
    tasks.research.push({ id: 'search', title: 'Glowif 공개 후기', message: search.data?.message || '후기를 읽고 반복되는 사용 불편을 찾고 있어요.', state: 'running' });
  }
  for (const item of products.filter(working)) {
    const owner = stageOwner(item);
    const message = item.queued ? '작업 차례를 기다리고 있어요.'
      : owner === 'compliance' ? item.office_preview?.pdf ? 'PDF에서 읽은 내용과 구성안의 근거를 확인하고 있어요.' : '입력 근거와 구성안을 확인하고 있어요.'
        : item.ai_busy ? '카드 디자인을 완성하고 있어요.' : '검토한 구성안을 받아 문구와 카드 이미지를 만들고 있어요.';
    tasks[owner].push({ id: item.id, title: item.name, message, state: item.queued ? 'queued' : 'running' });
  }
  const statuses = Object.fromEntries(employees.map(({ id }) => [
    id, tasks[id].find((task) => task.state === 'running')?.state ?? tasks[id][0]?.state ?? 'idle',
  ])) as Record<EmployeeId, EmployeeStatus>;
  const runningCount = employees.filter(({ id }) => statuses[id] === 'running').length;

  const pdfActive = hit && working(hit) ? stageOwner(hit) : null;
  const xfer = uploading ? 'materials' : pdfActive;
  const complete = Boolean(hit && isOfficeResult(hit) && !hit.office_attention && !hit.office_preview?.notice);
  const activeIndex = xfer ? pdfSteps.indexOf(xfer) : complete ? pdfSteps.length : -1;
  const anyTask = employees.find(({ id }) => tasks[id].length > 0);
  const speaker = employees.find(({ id }) => id === xfer) ?? anyTask;
  const task = speaker && (tasks[speaker.id].find(({ id }) => id === latest) ?? tasks[speaker.id][0]);
  const searchNotice = search.data?.status === 'failed' || search.data?.status === 'skipped' ? search.data.message : '';
  const notice = pdfError || (hit && !working(hit) ? hit.office_attention || hit.office_preview?.notice || (hit.last_job?.ok === false ? '카드 제작을 완료하지 못했어요.' : '') : '') || searchError || searchNotice;
  const banner = notice || task?.message || (complete ? '카드 이미지를 결과물에 보냈어요.' : '');
  const speakerName = notice ? '오피스' : speaker?.name ?? '카드 제작';

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  function chooseRoom(next: Room) {
    setRoom(next);
    setReset((previous) => previous + 1);
  }

  function updateProduct(product: ProductDetail) {
    list.setData((previous) => ({ products: [product, ...(previous?.products ?? []).filter(({ id }) => id !== product.id)] }));
    list.refresh();
  }

  async function startPdf(draft: OfficePdfDraft) {
    if (!studio) throw new Error('작업실에 다시 연결한 뒤 시도해 주세요.');
    const product = await submitOfficePdf(draft, studio.form);
    setLatest(product.id);
    updateProduct(product);
    setPdfDraft(null);
    setShowPdfReview(false);
    setFailedPdf(null);
    setPdfError('');
  }

  async function upload(file: File, reviewFirst: boolean) {
    if (!studio || uploadingRef.current) return;
    setDesk(null);
    setShowSupervisor(false);
    chooseRoom('overview');
    setPdfError('');
    if (!/\.pdf$/i.test(file.name) || !file.size || file.size > 20 * 1024 * 1024) {
      setPdfError('20MB 이하의 PDF 한 개를 골라 주세요.');
      return;
    }
    uploadingRef.current = true;
    setLatest(null);
    setPdfDraft(null);
    setFailedPdf(null);
    setUploading(file.name);
    try {
      const draft = await readOfficePdf(file);
      if (reviewFirst || draft.warnings.length || !hasOfficePdfFacts(draft)) {
        setPdfDraft(draft);
        setShowPdfReview(true);
      } else {
        try {
          await startPdf(draft);
        } catch (error) {
          setPdfDraft(draft);
          setPdfError(error instanceof Error ? error.message : '읽은 내용을 저장하지 못했어요.');
        }
      }
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : 'PDF 제작을 시작하지 못했어요.');
      setFailedPdf(file);
    } finally {
      uploadingRef.current = false;
      setUploading(null);
    }
  }

  async function startLiveSearch() {
    if (!search.data || search.data.status === 'running' || startingSearch) return;
    setDesk(null);
    chooseRoom('overview');
    setStartingSearch(true);
    setSearchError('');
    try {
      search.setData(await studioFetch<GlowifResearchStatus>('/glowif/research', { method: 'POST', body: { make_cards: true } }));
      list.refresh();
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
        <button type="button" key={item.id} onClick={() => setDesk(item.id)}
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
      <div className="office-topbar">
        <div className="office-brand">
          <span className="office-brand-mark"><Icon name="layers" size={24} /></span>
          <div><p>GLOWIF STUDIO</p><h1>AI 오피스</h1></div>
        </div>
        <div className="office-totals" aria-label="오피스 업무 현황">
          <span><Icon name="grid" size={19} /><span><strong>{employees.length}명</strong><small>전체 직원</small></span></span>
          <span><Icon name="chart" size={19} /><span><strong>{runningCount}명</strong><small>작업 중</small></span></span>
          <span><Icon name="check" size={19} /><span><strong>{results.length}개</strong><small>카드 결과</small></span></span>
        </div>
        <div className="office-controls">
          <button type="button" className="office-results-button btn" onClick={() => { setShowSupervisor(true); list.refresh(); }}>
            <Icon name="list" size={17} /> 제작 관리{attentionCount > 0 && <span aria-label={`확인 필요 ${attentionCount}건`}>{attentionCount}</span>}
          </button>
          <button type="button" className="office-results-button btn" onClick={() => { setShowResults(true); list.refresh(); }}>
            <Icon name="layers" size={17} /> 결과물{results.length > 0 && <span aria-hidden="true">{results.length}</span>}
          </button>
        </div>
      </div>
      <div className="office-live-progress">
          {banner && (
            <div className="office-speech" role="status" data-working={Boolean(task)} data-error={Boolean(notice)}>
              <span className="office-speech-dot" />
              <div><strong>{speakerName}</strong><p>{banner}</p></div>
            </div>
          )}
          {!task && <div className="office-entry">
            <strong>카드뉴스 만들기</strong>
            <div>{startWays.map((employee) => <button type="button" key={employee.id} onClick={() => setDesk(employee.id)}>
              <Icon name={employee.icon} size={16} /> {employee.name}
            </button>)}</div>
          </div>}
          {handoff && <p className="office-handoff-note" role="status" data-from={handoff.from} data-to={handoff.to}>
            <Icon name="doc" size={15} /> {employeeName(handoff.from)} → {employeeName(handoff.to)} · {handoff.item} 전달
          </p>}
          {activeIndex >= 0 && (
            <ol className="office-handoff" aria-label="PDF 제작 진행">
              {pdfSteps.map((id, index) => (
                <li key={id} aria-current={activeIndex === index ? 'step' : undefined} data-complete={activeIndex > index}>
                  {activeIndex > index && <Icon name="check" size={12} />}
                  {employeeName(id)}
                </li>
              ))}
            </ol>
          )}
      </div>
      <section className="office-scene" aria-label="사무실 장면" data-room={room}>
        {flat ? planView : (
          <SceneBoundary fallback={planView}>
            <Suspense fallback={<p className="office-scene-message" role="status">사무실을 불러오는 중이에요.</p>}>
              <OfficeScene room={room} statuses={statuses} select={setDesk} labelFor={labelFor} reset={reset} reducedMotion={reducedMotion} handoff={handoff} fallback={planView} />
            </Suspense>
          </SceneBoundary>
        )}
        {!flat && <div className="office-staff-labels">
          {employees.map((employee) => <button key={employee.id} type="button"
            ref={(element) => { if (element) staffLabels.current[employee.id] = element; else delete staffLabels.current[employee.id]; }}
            className="office-staff-label" onClick={() => setDesk(employee.id)} aria-label={`${employee.name} 상세 업무`}
            style={{ '--employee-color': employee.color } as CSSProperties}
            data-running={statuses[employee.id] === 'running'} data-selected={room === employee.id}>
            <Icon name={employee.icon} size={16} /><strong>{employee.name}</strong>
            {statuses[employee.id] === 'running' && <i aria-hidden="true" />}
          </button>)}
        </div>}
        <div className="office-keyboard">
          {displayed.map((employee) => <button key={employee.id} type="button" onClick={() => setDesk(employee.id)}>{employee.name} 업무 열기</button>)}
        </div>
      </section>
      {!flat && <nav className="office-map" aria-label="오피스 맵">
        <div><strong>오피스 맵</strong><button type="button" className="office-map-reset" aria-label="전체 공간 보기" onClick={() => chooseRoom('overview')}><Icon name="layers" size={15} /></button></div>
        <div className="office-map-plan">
          {employees.map((employee) => <button type="button" key={employee.id} aria-label={`${employee.name} 공간 보기`}
            aria-current={room === employee.id ? 'location' : undefined} onClick={() => chooseRoom(employee.id)}
            style={{ '--employee-color': employee.color, left: `${50 + employee.desk[0] * 4}%`, top: `${50 + employee.desk[1] * 6}%` } as CSSProperties}>
            <Icon name={employee.icon} size={13} />
          </button>)}
        </div>
      </nav>}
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
            <Link to="/studio">수동 작업실</Link>
            <Link to="/">콘텐츠 라이브러리</Link>
          </div>
        </details>
      </nav>
      {activeEmployee && (
        <OfficeWorkDialog key={activeEmployee.id} employee={activeEmployee} tasks={tasks[activeEmployee.id]} ready={connected}
          upload={upload} search={activeEmployee.id === 'research' && search.data ? startLiveSearch : null}
          searchFinished={search.data?.finished_at} productName={(id) => products.find((product) => product.id === id)?.name}
          openProduction={(section) => { setDesk(null); setShowResults(section === 'results'); setShowSupervisor(section === 'manage'); list.refresh(); }}
          close={() => setDesk(null)} />
      )}
      {showResults && <OfficeResultsDialog products={results} loading={connected && list.data === undefined && !list.error}
        correctPdf={(product) => { setPdfDraft(reviewSavedPdf(product, true)); setShowResults(false); setShowPdfReview(true); }}
        update={updateProduct} manage={() => { setShowResults(false); setShowSupervisor(true); }} close={() => setShowResults(false)} />}
      {showSupervisor && <OfficeSupervisorDialog products={products}
        failedPdf={failedPdf ? { filename: failedPdf.name, message: pdfError } : pdfDraft && !pdfDraft.saved ? { filename: pdfDraft.filename, message: pdfError || '읽은 내용을 확인하면 카드 제작을 시작해요.' } : null}
        retryPdf={() => {
          if (failedPdf) void upload(failedPdf, false);
          else if (pdfDraft) { setShowSupervisor(false); setShowPdfReview(true); }
        }}
        pdfNeedsReview={Boolean(pdfDraft && !failedPdf)}
        editPdf={(product) => {
          setPdfDraft((previous) => previous?.id === product.id ? previous : reviewSavedPdf(product));
          setShowSupervisor(false);
          setShowPdfReview(true);
        }}
        update={updateProduct} close={() => setShowSupervisor(false)} />}
      {showPdfReview && pdfDraft && <OfficeModal title="PDF 내용 확인" icon="doc" close={() => setShowPdfReview(false)}>
        <OfficePdfReview key={pdfDraft.id} initial={pdfDraft} draftChanged={setPdfDraft} save={startPdf} close={() => setShowPdfReview(false)} />
      </OfficeModal>}
    </main>
  );
}
