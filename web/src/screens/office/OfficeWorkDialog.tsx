import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { useStudioStatus } from '../../studio/api';
import { MaterialsFill } from '../studio/ProductFormPage';
import { StudioProductPage } from '../studio/StudioProductPage';
import { OfficeProductList } from './OfficeProductList';
import {
  employees, employeeStatus, employeeStatusLabel, employeeTask, examples, reviewFor, runTitle, sampleCards,
  type Employee, type EmployeeId, type EmployeeStatus, type GlowifSearch, type OfficeRun, type OfficeSource, type OfficeTrigger,
} from './office-model';

type PdfValues = Record<string, string>;
type Launch = (instruction: string, source: OfficeSource, trigger: OfficeTrigger, flagged: boolean) => void;
const formatTime = (at: number) => new Date(at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

function SourceTools({ source, disabled, launch }: { source: OfficeSource; disabled: boolean; launch: Launch }) {
  const [instruction, setInstruction] = useState<string>(examples[source]);
  const valid = !disabled && Boolean(instruction.trim());
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (valid) launch(instruction.trim(), source, 'manual', false);
  };
  return (
    <details className="office-demo" open={source === 'glowif' || undefined}>
      <summary>모의 업무 체험</summary>
      <form onSubmit={submit}>
        <label className="office-brief">요청 내용
          <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} maxLength={260} rows={2} required />
        </label>
        <div className="office-actions">
          <button className="btn btn-primary" type="submit" disabled={!valid}>{source === 'pdf' ? 'PDF 제작 체험' : '즉시 검색 체험'}</button>
          {source === 'glowif' && <button className="btn" type="button" disabled={!valid} onClick={() => launch(instruction.trim(), source, 'scheduled', false)}>새벽 실행 체험</button>}
          <button className="btn btn-ghost" type="button" disabled={!valid} onClick={() => launch(instruction.trim(), source, 'manual', true)}>문구 오류 체험</button>
        </div>
      </form>
    </details>
  );
}

function PdfDesk({ values, reading, onFill, onReadingChange }: {
  values: PdfValues | null; reading: boolean; onFill: (values: PdfValues) => void; onReadingChange: (reading: boolean) => void;
}) {
  const { status } = useStudioStatus();
  const entries = Object.entries(values ?? {});
  const ready = entries.length > 0;
  return (
    <section className="office-desk-section office-pdf-desk" data-result={ready} aria-label="실제 PDF 작업">
      <ol className="office-pdf-steps" aria-label="PDF 제작 단계">
        <li data-complete={ready} aria-current={ready ? undefined : 'step'}><Icon name={ready ? 'check' : 'doc'} size={16} />자료 올리기</li>
        <li aria-current={ready ? 'step' : undefined}><Icon name="search" size={16} />내용 확인</li>
        <li><Icon name="studio" size={16} />새 제작</li>
      </ol>
      {status ? <MaterialsFill fields={status.form.groups.flatMap((group) => group.fields)} onFill={onFill}
        onReadingChange={onReadingChange} readingElsewhere={reading} pdfOnly />
        : <p className="office-muted">{status === undefined ? '작업실 연결을 확인하고 있어요.' : '실제 PDF를 읽으려면 제작 작업실이 켜져 있어야 해요.'}</p>}
      {ready && <div className="office-pdf-result">
        <div className="office-pdf-result-title">
          <span><Icon name="check" size={19} /></span>
          <div><h3>PDF 추출 결과</h3><p>원문과 대조한 뒤 새 제작에 사용해요.</p></div>
        </div>
        <dl className="office-review-list">
          {entries.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
        </dl>
        <Link className="btn btn-primary" to="/studio/new" state={{ officePdfValues: values }}>
          <Icon name="studio" size={17} /> 추출한 정보로 새 제작
        </Link>
      </div>}
    </section>
  );
}

function ReviewPanel({ run, decide, canDecide, open }: {
  run: OfficeRun | undefined; decide: (accept: boolean) => void; canDecide: boolean; open: (id: EmployeeId) => void;
}) {
  if (!run || run.step === 0 || (run.step === 1 && run.status === 'running')) {
    return <p className="office-muted">PDF 또는 Glowif 업무가 도착하면 대상 문구와 근거를 확인할 수 있어요.</p>;
  }
  const review = reviewFor(run);
  return (
    <section className="office-desk-section" aria-label="표현·근거">
      <p className="office-muted">Claude 검토 예시 · {review.ruleVersion}</p>
      <dl className="office-review-list">
        <div><dt>대상 문구 · {review.card}</dt><dd>{review.copy}</dd></div>
        <div><dt>근거 · {review.label}</dt><dd>{review.evidence}</dd></div>
        <div><dt>검토 결과 · {run.flagged ? '원문 근거 없음' : '원문 범위 확인'}</dt><dd>{review.suggestion}</dd></div>
      </dl>
      {run.decision && <p>{run.decision.by}가 {run.decision.accepted ? '확인했어요' : '수정을 요청했어요'} · {formatTime(run.decision.at)}</p>}
      {canDecide && run.status === 'review' && (
        <div className="office-actions">
          {!run.flagged && <button className="btn btn-primary" onClick={() => decide(true)}>검토 확인하고 카드 제작</button>}
          <button className="btn" onClick={() => decide(false)}>수정 요청</button>
        </div>
      )}
      {run.status === 'failed' && <button className="btn" onClick={() => open(run.source === 'pdf' ? 'materials' : 'research')}>업무 다시 시작</button>}
      {run.decision?.accepted && <button className="btn" onClick={() => open('production')}>카드 제작 결과 보기</button>}
    </section>
  );
}

interface Props {
  employee: Employee;
  status: EmployeeStatus;
  runs: OfficeRun[];
  active: OfficeRun | undefined;
  blocked: boolean;
  pdfValues: PdfValues | null;
  pdfReading: boolean;
  search: GlowifSearch | null;
  searchError: string | null;
  startingSearch: boolean;
  onSearch: () => void;
  onPdfFill: (values: PdfValues) => void;
  onPdfReading: (reading: boolean) => void;
  close: () => void;
  open: (id: EmployeeId) => void;
  launch: Launch;
  decide: (accept: boolean) => void;
}

export function OfficeWorkDialog({ employee, status, runs, active, blocked, pdfValues, pdfReading, search, searchError, startingSearch, onSearch, onPdfFill, onPdfReading, close, open, launch, decide }: Props) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const backToList = useRef<HTMLButtonElement>(null);
  const { status: studio } = useStudioStatus();
  const [history, setHistory] = useState(false);
  const [viewing, setViewing] = useState('');
  const [productId, setProductId] = useState<string | null>(null);
  const source = employee.id === 'materials' ? 'pdf' : employee.id === 'research' ? 'glowif' : null;
  const relevant = source ? runs.filter((run) => run.source === source) : runs;
  const run = relevant.find((item) => item.id === viewing) ?? relevant[0];
  const task = run ? employeeTask(run.source, employee.id) : undefined;
  const shownStatus = viewing ? employeeStatus(run, employee.id) : status;
  const showDeskStatus = Boolean(source || run || !studio);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  useEffect(() => { if (productId) backToList.current?.focus(); }, [productId]);

  function dismiss() {
    dialog.current?.close();
    close();
  }

  function openProduct(id: string) {
    setProductId(id);
    dialog.current?.scrollTo({ top: 0 });
  }

  return (
    <dialog ref={dialog} className="office-dialog" data-workspace={employee.id} data-product={Boolean(productId) || undefined} aria-labelledby={title}
      style={{ '--employee-color': employee.color } as CSSProperties}
      onCancel={(event) => { if (event.target === event.currentTarget) { event.preventDefault(); dismiss(); } }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="office-dialog-inner">
        <header className="office-dialog-head">
          <div className="office-dialog-identity">
            <span className="office-dialog-role-icon"><Icon name={employee.icon} size={24} /></span>
            <div><p>{employee.model}</p><h2 id={title}>{employee.name}</h2></div>
          </div>
          <button className="btn btn-ghost office-close" type="button" aria-label="업무 창 닫기" onClick={dismiss}><Icon name="x" /></button>
        </header>
        {productId ? (
          <div className="office-project-detail">
            <div className="office-project-nav">
              <button ref={backToList} type="button" className="btn btn-small" onClick={() => setProductId(null)}><Icon name="back" size={16} /> 업무 목록</button>
              <Link className="btn btn-small btn-ghost" to={`/studio/${encodeURIComponent(productId)}`}>전체 작업실 화면</Link>
            </div>
            <StudioProductPage embeddedId={productId} />
          </div>
        ) : <>
          {showDeskStatus && <div className="office-actions">
            <span className="office-state" data-state={shownStatus} role="status">{employeeStatusLabel[shownStatus]}</span>
            {run && <button className="btn btn-small" aria-pressed={history} onClick={() => setHistory(!history)}>{history ? '업무 보기' : '활동 보기'}</button>}
          </div>}
          {relevant.length > 1 && (
            <label className="office-brief">업무 선택
              <select value={run?.id} onChange={(event) => setViewing(event.target.value)}>
                {relevant.map((item) => <option key={item.id} value={item.id}>{runTitle(item)} · {formatTime(item.startedAt)}</option>)}
              </select>
            </label>
          )}
          {history ? (
            <ol className="office-activity">
              {run?.events.length ? [...run.events].reverse().map((event, index) => (
                <li key={run.events.length - index}><strong>{employees.find((item) => item.id === event.owner)?.name}</strong>
                  <time dateTime={new Date(event.at).toISOString()}>{formatTime(event.at)}</time><p>{event.text}</p></li>
              )) : <li className="office-muted">아직 활동 기록이 없어요.</li>}
            </ol>
          ) : <>
            {employee.id === 'materials' && <PdfDesk values={pdfValues} reading={pdfReading} onFill={onPdfFill} onReadingChange={onPdfReading} />}
            {employee.id === 'research' && <section className="office-desk-section" aria-label="실제 Glowif 작업">
              {search && <>
                <button type="button" className="btn btn-primary" disabled={startingSearch || search.status === 'running'} onClick={onSearch}>지금 공개 후기 검색</button>
                {search.message && <p role="status">{search.message}</p>}
                {search.draft_id && <Link className="btn" to={`/studio/${encodeURIComponent(search.draft_id)}`} onClick={(event) => {
                  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  openProduct(search.draft_id!);
                }}>검색으로 만든 구성안 검토</Link>}
              </>}
              {searchError && <p role="alert">{searchError}</p>}
              <Link className="btn btn-ghost" to="/glowif">실제 Glowif 작업실 열기</Link>
            </section>}
            {studio && employee.id !== 'materials' && <OfficeProductList desk={employee.id} open={openProduct} />}
            {task && <section className="office-desk-section"><p className="office-muted">모의 업무</p><h3>{task}</h3><p>{run?.instruction}</p></section>}
            {source && <>
              {run && run.step > 0 && <section className="office-desk-section">
                <h3>{source === 'pdf' ? '모의 PDF 추출 결과' : '모의 후기 조사 결과'}</h3>
                <p>{source === 'pdf' ? '젤 타입과 아침 사용 방법을 추출했어요.' : '메이크업을 시작할 때 선크림 제형이 밀리는 상황을 찾았어요.'}</p>
                <button className="btn" onClick={() => open('compliance')}>표현·근거 검토 보기</button>
              </section>}
              <SourceTools key={source} source={source} disabled={blocked} launch={(...args) => { setViewing(''); launch(...args); }} />
            </>}
            {employee.id === 'compliance' && (run || !studio) && <ReviewPanel run={run} decide={decide} canDecide={run?.id === active?.id} open={open} />}
            {employee.id === 'production' && (
              <section className="office-desk-section" aria-label="결과물">
                {run?.status === 'done' ? <>
                  <h3>카드뉴스 5장 구성안 예시</h3>
                  <ol className="office-card-list">{sampleCards[run.source].map((copy) => <li key={copy}>{copy}</li>)}</ol>
                  <div className="office-actions">
                    <button type="button" className="btn" onClick={() => open('materials')}>다음 PDF 업무</button>
                    <button type="button" className="btn" onClick={() => open('research')}>다음 Glowif 업무</button>
                  </div>
                </> : !studio && <p className="office-muted">검토를 마친 모의 업무의 구성안이 여기에 표시돼요.</p>}
                <Link className="btn" to={run?.source === 'glowif' ? '/glowif' : '/studio'}>기존 작업실 열기</Link>
              </section>
            )}
          </>}
        </>}
      </div>
    </dialog>
  );
}
