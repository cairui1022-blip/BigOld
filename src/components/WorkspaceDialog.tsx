import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function WorkspaceDialog({ label, className, onClose, children }: {
  label: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      aria-modal="true"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className={`fixed inset-0 m-0 h-full w-full max-h-none max-w-none bg-transparent p-0 open:flex text-slate-900 dark:text-slate-100 backdrop:bg-slate-950/50 ${className}`}
    >
      {children}
    </dialog>
  );
}
