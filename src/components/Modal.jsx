import React, { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]">
      <div
        className={`w-full ${maxWidth} bg-white rounded-lg shadow-2xl border border-[#e2e3e3] max-h-[92vh] flex flex-col overflow-hidden`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#e2e3e3]">
          <div>
            <h2 className="text-lg font-semibold text-[#171a20] tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-[#5c5e62] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#5c5e62] hover:bg-[#f4f4f4] hover:text-[#171a20] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirmar eliminação',
  message,
  confirmLabel = 'Eliminar',
  danger = true,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-full shrink-0 ${
            danger ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-[#3E6AE1]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#5c5e62] leading-relaxed">{message}</p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 text-sm tesla-btn-ghost cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`px-4 py-2 text-sm rounded font-medium text-white cursor-pointer transition-colors ${
            danger ? 'bg-red-600 hover:bg-red-700' : 'tesla-btn-primary'
          }`}
        >
          {loading ? 'A processar...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
