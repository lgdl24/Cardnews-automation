import { Component, lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import {
  advanceRun, decideRun, employees, employeeStatus, employeeStatusLabel, employeeTask, examples, readRuns,
  reviewFor, runTitle, sampleCards, saveRuns, startRun,
  type EmployeeId, type OfficeRun, type OfficeSource, type OfficeTrigger,
} from './office-model';
import './office.css';

const OfficeScene = lazy(() => import('./OfficeScene'));
const time = (at: number) => new Date(at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const busy = (run: OfficeRun | undefined) => run?.status === 'running' || run?.status === 'review';
type Panel = 'employee' | 'review' | 'activity';

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function ReviewPanel({ run, decide }: { run: OfficeRun | undefined; decide: (accept: boolean) => void }) {
  if (!run || run.step < 2 || (run.step === 2 && run.status === 'running')) {
    return <p className="office-empty">업무가 표현·근거 확인 단계에 도착하면 검토 내용이 여기에 표시돼요.</p>;
  }
  const review = reviewFor(run);
  return (
    <div className="office-review">
      <p className="office-panel-kicker">Claude 검토 예시 · {review.ruleVersion}</p>
      <dl>
        <dt>대상 문구 · {review.card}</dt>
        <dd>{review.copy}</dd>
        <dt>근거 · {review.label}</dt>
        <dd>{review.evidence}</dd>
        <dt>검토 결과 · {run.flagged ? '원문 근거 없음' : '원문 범위 확인'}</dt>
        <dd>{review.suggestion}</dd>
      </dl>
      {run.decision && (
        <p className="office-decision">
          {run.decision.by}가 {run.decision.accepted ? '확인했어요' : '수정을 요청했어요'} · {time(run.decision.at)}
        </p>
      )}
      {run.status === 'review' && (
        <div className="office-actions">
          {!run.flagged && <button className="btn btn-primary" onClick={() => decide(true)}>검토 확인</button>}
          <button className="btn" onClick={() => decide(false)}>수정 요청</button>
        </div>
      )}
    </div>
  );
}

export function OfficePage() {
  const [source, setSource] = useState<OfficeSource>('pdf');
  const [instruction, setInstruction] = useState(examples.pdf);
  const [runs, setRuns] = useState(readRuns);
  const [viewing, setViewing] = useState<string>();
  const [selected, setSelected] = useState<EmployeeId>('manager');
  const [panel, setPanel] = useState<Panel>('employee');
  const [flat, setFlat] = useState(false);
  const [reset, setReset] = useState(0);
  const details = useRef<HTMLElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const current = runs[0];
  const run = runs.find((item) => item.id === viewing) ?? current;
  const employee = employees.find((item) => item.id === selected)!;
  const statuses = {
    manager: employeeStatus(run, 'manager'), researcher: employeeStatus(run, 'researcher'),
    developer: employeeStatus(run, 'developer'), designer: employeeStatus(run, 'designer'),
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

  function chooseSource(next: OfficeSource) {
    if (!instruction.trim() || instruction === examples[source]) setInstruction(examples[next]);
    setSource(next);
  }

  function select(id: EmployeeId) {
    setSelected(id);
    setPanel('employee');
  }

  function launch(trigger: OfficeTrigger, flagged = false) {
    const prompt = instruction.trim();
    if (!prompt || busy(current)) return;
    const next = startRun(prompt, source, trigger, flagged, Date.now());
    setRuns((previous) => [next, ...previous].slice(0, 12));
    setViewing(next.id);
    select('manager');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    launch('manual');
  }

  function decide(accept: boolean) {
    if (run?.id !== current?.id) return;
    const now = Date.now();
    setRuns(([first, ...older]) => first ? [decideRun(first, accept, now), ...older] : []);
  }

  function openReview(run: OfficeRun) {
    setViewing(run.id);
    setPanel('review');
    details.current?.focus();
  }

  const disableStart = busy(current) || !instruction.trim();
  const map = (
    <div className="office-map" aria-label="2D 사무실">
      {employees.map((item) => (
        <button type="button" key={item.id} onClick={() => select(item.id)} aria-pressed={selected === item.id}
          style={{ '--employee-color': item.color } as CSSProperties}>
          <span className="office-desk-marker"><Icon name="monitor" size={30} /></span>
          <strong>{item.name}</strong>
          <span>{employeeStatusLabel[statuses[item.id]]}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="page office-page">
      <header className="office-heading">
        <div><h1>AI 오피스</h1><p>직원에게 업무를 맡기고, 진행 상황과 결과를 확인해요.</p></div>
        <span className="office-demo-label">모의 작업</span>
      </header>

      <div className="office-layout">
        <section className="office-floor" aria-label="사무실">
          <div className="office-scene">
            {flat ? map : (
              <SceneBoundary fallback={map}>
                <Suspense fallback={<div className="office-scene-message" role="status">사무실을 불러오는 중이에요.</div>}>
                  <OfficeScene selected={selected} statuses={statuses} select={select} reset={reset} reducedMotion={reducedMotion} />
                </Suspense>
              </SceneBoundary>
            )}
            <div className="office-view-controls">
              {!flat && <button type="button" onClick={() => setReset(reset + 1)}><Icon name="refresh" size={15} /> 시점 초기화</button>}
              <button type="button" onClick={() => setFlat(!flat)}>{flat ? '3D로 보기' : '2D로 보기'}</button>
            </div>
          </div>
          <div className="office-staff" aria-label="직원 선택">
            {employees.map((item) => (
              <button type="button" key={item.id} onClick={() => select(item.id)} aria-pressed={selected === item.id}
                style={{ '--employee-color': item.color } as CSSProperties}>
                <span className="office-staff-mark" aria-hidden="true" />
                <span><strong>{item.name}</strong><small>{employeeStatusLabel[statuses[item.id]]}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section ref={details} className="office-panel" aria-label="업무 상세" tabIndex={-1}>
          <nav className="office-panel-nav" aria-label="업무 상세 보기">
            {([['employee', '직원'], ['review', '표현·근거'], ['activity', '활동']] as const).map(([key, label]) => (
              <button type="button" key={key} aria-pressed={panel === key} onClick={() => setPanel(key)}>
                {label}{key === 'review' && run?.status === 'review' && <span className="office-review-dot" aria-label="검토 대기" />}
              </button>
            ))}
          </nav>
          <div className="office-panel-body">
            {runs.length > 0 && (
              <label className="office-run-picker">업무 선택
                <select value={run?.id} onChange={(event) => setViewing(event.target.value)}>
                  {runs.map((item) => <option key={item.id} value={item.id}>{runTitle(item)} · {time(item.startedAt)}</option>)}
                </select>
              </label>
            )}
            {panel === 'employee' && (
              <div className="office-employee">
                <p className="office-panel-kicker">{employee.role}</p>
                <h2>{employee.name}</h2>
                <span className="office-state" data-state={statuses[selected]}>{employeeStatusLabel[statuses[selected]]}</span>
                <h3>담당 업무</h3>
                <p>{run ? employeeTask(run.source, selected) : '업무 지시를 기다리고 있어요.'}</p>
                {run && <p className="office-instruction">{run.instruction}</p>}
              </div>
            )}
            {panel === 'review' && <ReviewPanel run={run} decide={decide} />}
            {panel === 'activity' && (run ? (
              <ol className="office-activity">
                {run.events.map((event, index) => (
                  <li key={index}>
                    <div><strong>{employees.find((item) => item.id === event.owner)?.name}</strong><time>{time(event.at)}</time></div>
                    <p>{event.text}</p>
                  </li>
                )).reverse()}
              </ol>
            ) : <p className="office-empty">첫 업무를 시작하면 활동 기록이 여기에 표시돼요.</p>)}
          </div>
        </section>
      </div>

      <div className="office-work-status" aria-live="polite">
        {current && <p><strong>{runTitle(current)}</strong> · {employeeStatusLabel[current.status]}</p>}
        {current?.status === 'review' && (
          <button className="btn" onClick={() => openReview(current)}>검토 내용 열기</button>
        )}
        {current?.status === 'failed' && <p className="office-failed">표현을 검토하고 업무를 다시 시작할 수 있어요.</p>}
      </div>

      <div className="office-bottom">
        <form className="office-panel office-request" onSubmit={submit}>
          <h2>업무 지시</h2>
          <div className="office-source" aria-label="제작 경로">
            <button type="button" aria-pressed={source === 'pdf'} onClick={() => chooseSource('pdf')}>PDF로 제작</button>
            <button type="button" aria-pressed={source === 'glowif'} onClick={() => chooseSource('glowif')}>후기에서 제작 · Glowif</button>
          </div>
          <label className="office-brief">요청 내용
            <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} maxLength={260} rows={2} required />
          </label>
          <div className="office-actions">
            <button className="btn btn-primary" type="submit" disabled={disableStart}>{source === 'pdf' ? 'PDF 제작 체험' : '즉시 검색 체험'}</button>
            {source === 'glowif' && <button className="btn" type="button" disabled={disableStart} onClick={() => launch('scheduled')}>새벽 실행 체험</button>}
            <button className="office-text-button" type="button" disabled={disableStart} onClick={() => launch('manual', true)}>문구 오류 체험</button>
          </div>
          <Link className="office-studio-link" to={source === 'pdf' ? '/studio/new' : '/glowif'}>{source === 'pdf' ? '작업실에서 실제 PDF 올리기' : 'Glowif 작업실 열기'}</Link>
        </form>

        <section className="office-panel office-result" aria-label="결과물">
          <h2>결과물</h2>
          {run?.status === 'done' ? (
            <>
              <p className="office-panel-kicker">{runTitle(run)} · 구성안 예시</p>
              <ol>{sampleCards[run.source].map((title) => <li key={title}>{title}</li>)}</ol>
              <Link className="office-studio-link" to={run.source === 'pdf' ? '/studio' : '/glowif'}>기존 작업실에서 실제 결과 보기</Link>
            </>
          ) : <p className="office-empty">모의 제작이 끝나면 카드 5장의 구성안이 표시돼요.</p>}
        </section>
      </div>
    </div>
  );
}
