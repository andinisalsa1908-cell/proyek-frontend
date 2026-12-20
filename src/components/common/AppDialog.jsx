import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANTS = {
  primary: {
    iconBg: 'bg-[#24426d]/10',
    iconColor: 'text-[#24426d]',
    confirm: 'bg-[#24426d] hover:bg-[#1a3152] text-white',
    Icon: Info,
  },
  success: {
    iconBg: 'bg-green-100',
    iconColor: 'text-green-600',
    confirm: 'bg-[#24426d] hover:bg-[#1a3152] text-white',
    Icon: CheckCircle2,
  },
  danger: {
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
    confirm: 'bg-red-600 hover:bg-red-700 text-white',
    Icon: AlertTriangle,
  },
};

/**
 * Dialog popup seragam untuk konfirmasi & feedback aksi CRUD.
 *
 * - `variant`: primary | success | danger
 * - `children`: isi custom (mis. textarea alasan)
 * - `showCancel`: false untuk dialog feedback (hanya tombol OK)
 */
const AppDialog = ({
  open,
  title,
  message,
  variant = 'primary',
  confirmLabel = 'Simpan',
  cancelLabel = 'Batal',
  onConfirm,
  onCancel,
  loading = false,
  confirmDisabled = false,
  showCancel = true,
  children,
}) => {
  if (!open) return null;

  const style = VARIANTS[variant] || VARIANTS.primary;
  const Icon = style.Icon;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 md:p-8">

        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${style.iconBg}`}>
              <Icon size={22} className={style.iconColor} />
            </div>

            <h2 className="text-xl font-bold text-[#24426d]">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
            aria-label="Tutup"
          >
            <X size={24} />
          </button>
        </div>

        {message ? (
          <p className="text-sm text-gray-500 whitespace-pre-line mb-4">
            {message}
          </p>
        ) : null}

        {children ? <div className="mb-4">{children}</div> : null}

        <div className="flex justify-end gap-3 pt-2">
          {showCancel ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-5 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-semibold text-gray-600 transition-colors disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          ) : null}

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading || confirmDisabled}
            className={`px-6 py-2.5 rounded-full text-sm font-bold shadow-sm transition-all active:scale-95 disabled:opacity-50 ${style.confirm}`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>

      </div>
    </div>
  );
};

export default AppDialog;
