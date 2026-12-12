import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Sparkles, X } from "lucide-react";
import UserLayout from "../../../layouts/UserLayout";
import CardGunung from "../cardGunung";
import WilayahSelect from "../wilayahSelect";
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

        <div className="relative z-20 mb-8 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur md:p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative w-full md:flex-1">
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

            <div className="flex items-center gap-2 md:w-72">
              <WilayahSelect
                value={selectedLokasi}
                options={lokasiStats.options}
                counts={lokasiStats.counts}
                total={gunungs.length}
                onChange={setSelectedLokasi}
              />

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  aria-label="Reset semua filter"
                  title="Reset semua filter"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-[#244275]"
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>
          </div>

          {!loading ? (
            <p className="mt-2.5 px-1 text-[11px] font-medium text-slate-400">
              Menampilkan{" "}
              <span className="font-bold text-slate-600">
                {filteredGunungs.length}
              </span>{" "}
              dari {gunungs.length} gunung
              {selectedLokasi !== "Semua" ? ` · ${selectedLokasi}` : ""}
            </p>
          ) : null}
        </div>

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
