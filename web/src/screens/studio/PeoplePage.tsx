// 3~4장 인물 사진 관리 (작업실, /studio/people) — scripts/lib/people.js
// 올린 사진 중 카드 색과 어울리는 사진이 제품마다 3·4번 카드 배경으로 들어가요. 배포 서버에도 SSH 없이 넣을 수 있게
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { EmptyState, ErrorState, Loading } from '../../components/StateView';
import { peopleUrl, studioFetch, usePolling, useStudioStatus } from '../../studio/api';
import { StudioOff } from './StudioCommon';
import './studio.css';

interface Person {
  file: string;
  usage: '가능' | '확인 중' | '불가';
  source: string;
  bytes: number;
  updated_at: string;
}
interface PeopleList {
  people: Person[];
  usages: Person['usage'][];
  cards: number[];
}

const USAGE_NOTE: Record<Person['usage'], string> = {
  가능: '카드에 사용할 수 있어요. 게시는 별도 점검이 필요해요',
  '확인 중': '카드에는 넣지만 게시 점검에서 막혀요',
  불가: '카드에 넣지 않아요',
};

export function PeoplePage() {
  const { status } = useStudioStatus();
  if (status === undefined) return <div className="page"><Loading /></div>;
  if (status === null) return <StudioOff />;
  return <People />;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`${file.name}을 읽지 못했어요`));
    reader.readAsDataURL(file);
  });
}

function People() {
  const list = usePolling(() => studioFetch<PeopleList>('/people'), [], () => null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    setVersion((v) => v + 1);
    list.refresh();
  };

  const upload = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setNotice(null);
    const done: string[] = [];
    try {
      for (const file of Array.from(files)) {
        setBusy(`${file.name} 올리는 중`);
        const data = await readFile(file);
        const r = await studioFetch<{ person: Person }>('/people', { method: 'POST', body: { name: file.name, data, usage: '가능' } });
        done.push(r.person.file);
      }
      setNotice(`${done.length}장을 올렸어요. 다음에 카드를 만들거나 다시 출력하면 3·4번 카드에 들어가요.`);
    } catch (e) {
      setError(`${done.length ? `${done.length}장은 올렸지만, ` : ''}${(e as Error).message}`);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = '';
      await refresh();
    }
  };

  const setUsage = async (p: Person, usage: Person['usage']) => {
    setError(null);
    setBusy(`${p.file} 바꾸는 중`);
    try {
      await studioFetch(`/people/${encodeURIComponent(p.file)}`, { method: 'PUT', body: { usage } });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (p: Person) => {
    if (!window.confirm(`${p.file} 사진을 지울까요? 이미 만든 카드 이미지는 바뀌지 않아요.`)) return;
    setError(null);
    setBusy(`${p.file} 지우는 중`);
    try {
      await studioFetch(`/people/${encodeURIComponent(p.file)}`, { method: 'DELETE' });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const people = list.data?.people ?? [];
  const usable = people.filter((p) => p.usage !== '불가').length;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow"><Link to="/studio">제작 작업실</Link></p>
          <h1 className="page-title">인물 사진</h1>
          <p className="page-desc">
            올린 사진 중 카드 색과 어울리는 사진이 제품마다 {list.data?.cards.join('·') ?? '3·4'}번 카드 배경으로 들어가요.
            배경을 지운 PNG(누끼)가 가장 자연스러워요.
          </p>
        </div>
        <button type="button" className="btn btn-primary" disabled={Boolean(busy)} onClick={() => input.current?.click()}>
          <Icon name="plus" size={18} /> 사진 올리기
        </button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden aria-label="인물 사진 고르기" onChange={(e) => upload(e.target.files)} />
      </div>

      {busy && <p className="notice notice-info" role="status"><span className="spinner spinner-sm" aria-hidden="true" /> {busy}</p>}
      {notice && !busy && <p className="notice notice-info" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {list.data && people.length > 0 && usable < 2 && (
        <p className="notice notice-warn" role="status">쓸 수 있는 사진이 {usable}장이에요. 3·4번 카드에 서로 다른 사진을 넣으려면 2장 이상 필요해요.</p>
      )}

      <section aria-labelledby="people-list">
        <h2 className="sr-only" id="people-list">인물 사진 목록</h2>
        {list.error && !list.data && <ErrorState error={list.error} />}
        {!list.data && !list.error && <Loading />}
        {list.data && people.length === 0 && (
          <EmptyState title="아직 올린 인물 사진이 없어요">
            <p>사진이 없으면 3·4번 카드는 원래 배치로 만들어요.</p>
            <button type="button" className="btn btn-primary" onClick={() => input.current?.click()}><Icon name="plus" size={18} /> 첫 사진 올리기</button>
          </EmptyState>
        )}
        {people.length > 0 && (
          <ul className="studio-grid people-grid">
            {people.map((p) => (
              <li key={p.file} className={`people-tile usage-${p.usage === '가능' ? 'ok' : p.usage === '불가' ? 'off' : 'check'}`}>
                <div className="people-thumb">
                  <img src={peopleUrl(p.file, version)} alt={`인물 사진 ${p.file}`} loading="lazy" />
                </div>
                <div className="people-body">
                  <strong className="people-name" title={p.file}>{p.file}</strong>
                  <label className="people-usage">
                    <span>사용</span>
                    <select value={p.usage} disabled={Boolean(busy)} onChange={(e) => setUsage(p, e.target.value as Person['usage'])}>
                      {(list.data?.usages ?? ['가능', '확인 중', '불가']).map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </label>
                  <span className="people-note">{USAGE_NOTE[p.usage]}</span>
                  {p.source && <span className="people-source muted">{p.source}</span>}
                  <button type="button" className="btn btn-small people-remove" disabled={Boolean(busy)} onClick={() => remove(p)}>
                    <Icon name="x" size={16} /> 지우기
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
