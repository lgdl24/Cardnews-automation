import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import type { ReviewCategory, ReviewRunSummary } from '../../studio/api';
import '../review/review.css';
import { employeeStatusLabel, type Employee } from './office-model';
import materialsPortrait from './assets/portrait-materials.webp';
import researchPortrait from './assets/portrait-research.webp';
import compliancePortrait from './assets/portrait-compliance.webp';
import productionPortrait from './assets/portrait-production.webp';

const portraits = { materials: materialsPortrait, research: researchPortrait, compliance: compliancePortrait, production: productionPortrait };

export interface OfficeTask {
  id: string;
  title: string;
  message: string;
  state: 'queued' | 'running';
}

interface Props {
  employee: Employee;
  tasks: OfficeTask[];
  ready: boolean;
  close: () => void;
  upload: (file: File, reviewFirst: boolean) => void;
  /** 후기 리뉴얼 제안: 카테고리 TOP10 찾기 시작 */
  search: ((category: string) => void) | null;
  categories: ReviewCategory[];
  latestRun?: ReviewRunSummary;
  openProduction: (section: 'results' | 'manage') => void;
}

export function OfficeWorkDialog({ employee, tasks, ready, close, upload, search, categories, latestRun, openProduction }: Props) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const isMaterials = employee.id === 'materials';
  const [reviewFirst, setReviewFirst] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const picked = category ?? categories[0]?.id ?? null;
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  function dismiss() {
    dialog.current?.close();
    close();
  }

  return (
    <dialog ref={dialog} className="office-dialog office-employee-dialog" data-workspace={employee.id} aria-labelledby={title}
      style={{ '--employee-color': employee.color } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="office-dialog-inner">
        <header className="office-dialog-head">
          <div className="office-dialog-identity">
            <img className="office-employee-portrait" src={portraits[employee.id]} alt="" width={69} height={69} />
            <div><p>{employee.model}</p><h2 id={title}>{employee.name}</h2></div>
          </div>
          <button className="btn btn-ghost office-close" type="button" aria-label="업무 창 닫기" onClick={dismiss}><Icon name="x" /></button>
        </header>
        <div className="office-employee-state">
          <span className="office-state" data-state={tasks.some((task) => task.state === 'running') ? 'running' : tasks.length ? 'queued' : 'idle'}>
            {tasks.some((task) => task.state === 'running') ? '작업 중' : tasks.length ? '배정 대기' : '대기'}
          </span>
        </div>
        <section className="office-desk-section" aria-label="현재 업무">
          {!!tasks.length && <h3>현재 업무</h3>}
          {tasks.length ? <ul className="office-task-list">{tasks.map((task) => (
            <li key={task.id}>
              <strong>{task.title}</strong>
              <span className="office-state" data-state={task.state}>{employeeStatusLabel[task.state]}</span>
              <p>{task.message}</p>
            </li>
          ))}</ul> : !isMaterials && <p className="office-muted">진행 중인 업무가 없어요.</p>}
          {isMaterials && !tasks.length && (ready ? (
            <>
            <label className="office-review-check">
              <input type="checkbox" checked={reviewFirst} onChange={(event) => setReviewFirst(event.target.checked)} />
              <span>PDF에서 읽은 내용 먼저 확인하기</span>
            </label>
            <label className="btn file-btn office-upload">
              <Icon name="doc" size={24} />
              <strong>제품 PDF 고르기</strong>
              <span>{reviewFirst ? '읽은 내용을 확인한 뒤 제작해요.' : '선택하면 카드 제작을 시작해요.'} PDF 한 개 · 최대 20MB</span>
              <input type="file" accept=".pdf,application/pdf" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) { dialog.current?.close(); upload(file, reviewFirst); }
              }} />
            </label>
            </>
          ) : <p className="office-muted">작업실에 연결되면 PDF를 올릴 수 있어요.</p>)}
          {employee.id === 'research' && !tasks.length && !search && <p className="office-muted">작업실 연결을 확인하고 있어요.</p>}
          {search && !tasks.length && <>
            <p className="office-muted">올리브영 스킨케어 카테고리 판매 상위 10개를 찾아요. 작업실에서 제품별 후기를 최신순·추천순·별점 낮은 순으로 캡처해 올리면 리뉴얼 제안을 만들어요.</p>
            <div className="review-categories" role="radiogroup" aria-label="분석할 카테고리">
              {categories.map((c) => (
                <label key={c.id} className={`review-chip${picked === c.id ? ' is-on' : ''}`}>
                  <input type="radio" name="office-review-category" value={c.id} checked={picked === c.id} onChange={() => setCategory(c.id)} />
                  {c.label}
                </label>
              ))}
            </div>
            <button type="button" className="btn btn-primary" disabled={!picked} onClick={() => { if (picked) search(picked); }}>TOP10 찾기</button>
          </>}
          {employee.id === 'research' && latestRun && (
            <div className="office-result-actions">
              <p className="office-muted">최근 분석: {latestRun.category_label} · 제품 {latestRun.products}개 · 제안 {latestRun.proposals}개 — {latestRun.message}</p>
              <Link className="btn" to={`/review?run=${latestRun.run_id}`}>작업실에서 캡처 올리기·제안 보기</Link>
            </div>
          )}
          {employee.id === 'production' && <div className="office-result-actions office-production-actions">
            <button className="btn btn-primary" type="button" onClick={() => openProduction('results')}>결과물 보기</button>
            <button className="btn" type="button" onClick={() => openProduction('manage')}>제작 관리</button>
          </div>}
        </section>
      </div>
    </dialog>
  );
}
