import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon, type IconName } from '../../components/Icon';

export function OfficeModal({ title, icon, close, children }: {
  title: string; icon: IconName; close: () => void; children: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="office-dialog" aria-labelledby={id}
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div className="office-dialog-inner">
      <header className="office-dialog-head">
        <div className="office-dialog-identity">
          <span className="office-dialog-role-icon"><Icon name={icon} size={22} /></span><h2 id={id}>{title}</h2>
        </div>
        <button className="btn btn-ghost office-close" type="button" aria-label={`${title} 닫기`} onClick={close}><Icon name="x" /></button>
      </header>
      {children}
    </div>
  </dialog>;
}
