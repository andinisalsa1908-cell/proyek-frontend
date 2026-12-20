import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID');

const Pagination = ({ meta, onPageChange }) => {
  if (!meta) return null;

  const current = Number(meta.current_page || 1);
  const last = Number(meta.last_page || 1);
  const total = Number(meta.total || 0);
  const from = Number(meta.from || 0);
  const to = Number(meta.to || 0);

  if (total === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
      <p className="text-sm text-gray-500">
        Menampilkan {formatNumber(from)}–{formatNumber(to)} dari {formatNumber(total)} data
      </p>

      {last > 1 ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(current - 1)}
            disabled={current <= 1}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-[#dbe8f7] bg-white text-sm font-semibold text-[#24426d] hover:bg-blue-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
            Sebelumnya
          </button>

          <span className="text-sm text-gray-500 px-2">
            {current} / {last}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(current + 1)}
            disabled={current >= last}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-[#dbe8f7] bg-white text-sm font-semibold text-[#24426d] hover:bg-blue-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Berikutnya
            <ChevronRight size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default Pagination;
