'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** A modal that closes on Escape, on its close button, or on a click outside. Slides up from the bottom on phones. */
export default function Dialog({ title, onClose, children, wide = false, flush = false }: {
  title: string; onClose: () => void; children: ReactNode; wide?: boolean;
  /** No padding, for content that scrolls both ways with its own sticky edges. */
  flush?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = overflow;
      dialog.close();
    };
  }, []);

  return (
    <dialog ref={ref} aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      // Some browsers close the dialog themselves on a Back gesture.
      onClose={() => { if (ref.current && !ref.current.open) onClose(); }}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
      className={`m-auto mb-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-black backdrop:bg-black/45 sm:mb-auto sm:rounded-3xl ${wide ? 'sm:w-[min(94vw,1100px)]' : 'sm:w-[min(92vw,820px)]'}`}>
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-black/10 px-5 py-3 sm:px-7">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" onClick={() => onClose()} aria-label="Close" className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-black/70 hover:bg-black/[0.05]">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l10 10M14 4 4 14" /></svg>
          </button>
        </div>
        <div className={`min-h-0 flex-1 overflow-auto overscroll-contain ${flush ? '' : 'px-5 py-5 sm:px-7'}`}>{children}</div>
      </div>
    </dialog>
  );
}
