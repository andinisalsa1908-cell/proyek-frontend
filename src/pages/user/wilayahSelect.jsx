import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";

const SEMUA = "Semua wilayah";

/**
 * Dropdown wilayah yang bisa dicari, supaya user tidak perlu
 * menggeser deretan chip untuk menemukan provinsi.
 */
export default function WilayahSelect({ value, options, counts, total, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const items = useMemo(() => {
    const all = [
      { nama: SEMUA, count: total },
      ...options.map((nama) => ({ nama, count: counts.get(nama) || 0 })),
    ];

    const keyword = query.trim().toLowerCase();
    if (!keyword) return all;

    return all.filter((item) => item.nama.toLowerCase().includes(keyword));
  }, [options, counts, total, query]);

  const isFiltered = value !== "Semua";
  const activeLabel = isFiltered ? value : SEMUA;
  const activeCount = isFiltered ? counts.get(value) || 0 : total;

  useEffect(() => {
    if (!open) return undefined;

    setQuery("");
    setHighlight(0);

    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 0);
    const handleOutside = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleOutside);
    };
  }, [open]);

  useEffect(() => {
    setHighlight(0);
  }, [query]);

  const close = () => setOpen(false);

  const select = (nama) => {
    onChange(nama === SEMUA ? "Semua" : nama);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((prev) => Math.min(prev + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((prev) => Math.max(prev - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = items[highlight];
      if (item) select(item.nama);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Pilih wilayah gunung"
        className={`inline-flex h-11 w-full items-center gap-2 rounded-xl border px-3.5 text-left text-xs transition-all md:text-sm ${
          open
            ? "border-[#244275] bg-white ring-4 ring-[#244275]/10"
            : "border-slate-200 bg-slate-50 hover:bg-white"
        }`}
      >
        <MapPin size={15} className="shrink-0 text-[#244275]" />
        <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">
          {activeLabel}
        </span>
        <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-500">
          {activeCount}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div className="relative z-40 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5 sm:absolute sm:right-0 sm:mt-2 sm:w-72 sm:shadow-xl sm:shadow-slate-900/10">
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Cari wilayah..."
                aria-label="Cari wilayah"
                className="h-9 w-full rounded-lg border border-transparent bg-slate-50 pl-8 pr-8 text-xs text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-[#244275]/30 focus:bg-white"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Hapus pencarian wilayah"
                  className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600"
                >
                  <X size={12} />
                </button>
              ) : null}
            </div>
          </div>

          <ul role="listbox" aria-label="Daftar wilayah" className="max-h-64 overflow-y-auto p-1">
            {items.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-slate-400">
                Wilayah tidak ditemukan
              </li>
            ) : (
              items.map((item, index) => {
                const isActive = item.nama === activeLabel;
                const isHighlighted = index === highlight;

                return (
                  <li
                    key={item.nama}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setHighlight(index)}
                    onClick={() => select(item.nama)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      isHighlighted ? "bg-[#244275]/5" : ""
                    } ${
                      isActive
                        ? "font-bold text-[#244275]"
                        : "font-medium text-slate-600"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Check
                        size={13}
                        className={isActive ? "shrink-0 text-[#244275]" : "invisible shrink-0"}
                      />
                      <span className="truncate">{item.nama}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-500">
                      {item.count}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
