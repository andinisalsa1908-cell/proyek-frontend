import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import UserLayout from "../../../layouts/UserLayout";
import CardGunung from "../cardGunung";
import { getGunungs } from "../../../services/user/gunungService";
import { getRecommendations } from "../../../services/user/recommendationService";

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

export default function DaftarGunung() {
  const isLoggedIn = !!localStorage.getItem("token");
  const [gunungs, setGunungs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLokasi, setSelectedLokasi] = useState("Semua");

  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [refreshingRecommendations, setRefreshingRecommendations] =
    useState(false);

  useEffect(() => {
    const fetchGunungs = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getGunungs();
        const list = extractList(res);
        setGunungs(Array.isArray(list) ? list : []);
      } catch (err) {
        console.log("ERROR DAFTAR GUNUNG:", err.response?.data || err);
        setError("Gagal memuat daftar gunung. Silakan coba lagi.");
        setGunungs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchGunungs();
  }, []);

  const loadRecommendations = useCallback(
    async (refresh = false) => {
      if (!isLoggedIn) return;

      try {
        if (refresh) setRefreshingRecommendations(true);
        else setLoadingRecommendations(true);
        const res = await getRecommendations({ refresh });
        const list = res?.data?.data?.mountains;
        setRecommendations(Array.isArray(list) ? list : []);
      } catch (err) {
        console.log(
          "ERROR RECOMMENDATIONS DAFTAR GUNUNG:",
          err.response?.data || err
        );
        setRecommendations([]);
      } finally {
        setLoadingRecommendations(false);
        setRefreshingRecommendations(false);
      }
    },
    [isLoggedIn]
  );

  useEffect(() => {
    loadRecommendations(false);
  }, [loadRecommendations]);

  const recommendationMap = useMemo(() => {
    const map = new Map();
    recommendations.forEach((item) => {
      if (item?.id) map.set(item.id, item);
    });
    return map;
  }, [recommendations]);

  const visibleRecommendedCount = useMemo(
    () => gunungs.filter((gunung) => recommendationMap.has(gunung.id)).length,
    [gunungs, recommendationMap]
  );

  const lokasiStats = useMemo(() => {
    const counts = new Map();

    gunungs.forEach((gunung) => {
      const lokasi = gunung.lokasi || gunung.location || gunung.provinsi;
      if (!lokasi) return;

      counts.set(lokasi, (counts.get(lokasi) || 0) + 1);
    });

    const options = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "id"))
      .map(([nama]) => nama);

    return { counts, options };
  }, [gunungs]);

  useEffect(() => {
    if (selectedLokasi === "Semua") return;
    if (!lokasiStats.counts.has(selectedLokasi)) setSelectedLokasi("Semua");
  }, [lokasiStats, selectedLokasi]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedLokasi("Semua");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" || selectedLokasi !== "Semua";

  const filteredGunungs = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    const filtered = gunungs.filter((gunung) => {
      const nama = (gunung.nama || gunung.name || "").toLowerCase();
      const lokasi = gunung.lokasi || gunung.location || gunung.provinsi || "";
      const matchesSearch = keyword === "" || nama.includes(keyword);
      const matchesLokasi =
        selectedLokasi === "Semua" || lokasi === selectedLokasi;
      return matchesSearch && matchesLokasi;
    });

    return filtered.sort((a, b) => {
      const aScore = recommendationMap.get(a.id)?.score ?? -1;
      const bScore = recommendationMap.get(b.id)?.score ?? -1;
      return bScore - aScore;
    });
  }, [gunungs, recommendationMap, searchQuery, selectedLokasi]);

  return (
    <UserLayout>
      <div className="max-w-7xl mx-auto px-6 pt-6 pb-16">
        <div className="mb-6 border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold text-[#244275]">
              Daftar Gunung
            </h1>
            <p className="text-slate-500 text-xs md:text-sm mt-1">
              Temukan dan pilih gunung favoritmu untuk memulai petualangan
              pendakian.
            </p>

            {isLoggedIn && loadingRecommendations && (
              <p className="inline-flex items-center gap-1.5 text-[11px] md:text-xs text-slate-400 mt-2">
                <Sparkles className="w-3.5 h-3.5" />
                Menyiapkan rekomendasi AI...
              </p>
            )}

            {isLoggedIn &&
              !loadingRecommendations &&
              visibleRecommendedCount > 0 && (
                <p className="inline-flex items-center gap-1.5 text-[11px] md:text-xs text-[#244275] mt-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  {visibleRecommendedCount} gunung dipersonalisasi untukmu,
                  ditandai dengan badge "Rekomendasi AI".
                </p>
              )}
          </div>

          {isLoggedIn && (
            <button
              type="button"
              onClick={() => loadRecommendations(true)}
              disabled={refreshingRecommendations}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs md:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  refreshingRecommendations ? "animate-spin" : ""
                }`}
              />
              {refreshingRecommendations
                ? "Memperbarui..."
                : "Perbarui rekomendasi"}
            </button>
          )}
        </div>

        {!isLoggedIn && (
          <div className="mb-6 rounded-xl border border-[#244275]/15 bg-[#244275]/5 px-4 py-3 text-xs md:text-sm text-[#244275] flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              Login untuk melihat rekomendasi gunung yang dipersonalisasi
              berdasarkan profil dan riwayat pendakianmu.
            </span>
          </div>
        )}

        <div
          className={`rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur md:p-5 ${
            hasActiveFilters ? "mb-4" : "mb-8"
          }`}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">
              <SlidersHorizontal size={14} className="text-[#244275]" />
              Cari &amp; Filter
            </h2>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold tabular-nums text-slate-600">
              {loading ? "Memuat..." : `${filteredGunungs.length} gunung`}
            </span>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari gunung..."
                aria-label="Cari gunung berdasarkan nama"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-xs text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10 md:text-sm"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus kata kunci"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              ) : null}
            </div>

            <div className="min-w-0 md:flex-1">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 md:hidden">
                Wilayah
              </span>

              <div className="relative">
                <div
                  role="group"
                  aria-label="Filter wilayah"
                  className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 md:mx-0 md:flex-wrap md:justify-end md:overflow-visible md:px-0 md:pb-0"
                >
                  {[
                    { nama: "Semua", count: gunungs.length },
                    ...lokasiStats.options.map((nama) => ({
                      nama,
                      count: lokasiStats.counts.get(nama) || 0,
                    })),
                  ].map(({ nama, count }) => {
                    const isActive = selectedLokasi === nama;

                    return (
                      <button
                        key={nama}
                        type="button"
                        onClick={() => setSelectedLokasi(nama)}
                        aria-pressed={isActive}
                        className={`inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-xs font-bold transition-all ${
                          isActive
                            ? "bg-[#244275] text-white shadow-sm shadow-[#244275]/30"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800"
                        }`}
                      >
                        {nama}
                        <span
                          className={`ml-1.5 text-[10px] font-semibold tabular-nums ${
                            isActive ? "text-white/70" : "text-slate-400"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent md:hidden"
                ></div>
              </div>
            </div>
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-[#244275]/15 bg-[#244275]/5 px-4 py-2.5 text-xs text-[#244275]">
            <span className="font-semibold">
              Menampilkan {filteredGunungs.length} dari {gunungs.length} gunung
            </span>
            {selectedLokasi !== "Semua" ? (
              <span className="text-[#244275]/70">· {selectedLokasi}</span>
            ) : null}
            {searchQuery.trim() ? (
              <span className="max-w-[220px] truncate text-[#244275]/70">
                · &ldquo;{searchQuery.trim()}&rdquo;
              </span>
            ) : null}
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-bold text-[#244275] shadow-sm transition-colors hover:bg-slate-100"
            >
              <X size={12} /> Reset
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">
            Memuat daftar gunung...
          </div>
        ) : error ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-red-500">
            {error}
          </div>
        ) : filteredGunungs.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-6">
            {filteredGunungs.map((gunung) => (
              <CardGunung
                key={gunung.id}
                gunung={gunung}
                recommendation={recommendationMap.get(gunung.id) || null}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
            <div className="text-3xl mb-2">⛰️</div>
            <h3 className="text-base font-bold text-[#244275] mb-1">
              Gunung Tidak Ditemukan
            </h3>
            <p className="text-xs text-slate-500">
              {gunungs.length === 0
                ? "Belum ada data gunung yang tersedia."
                : "Coba kata kunci lain atau ubah pilihan filter wilayah."}
            </p>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
