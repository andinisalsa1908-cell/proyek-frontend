import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MapPin, RefreshCw, Search, Sparkles, X } from "lucide-react";
import UserLayout from "../../../layouts/UserLayout";
import CardGunung from "../cardGunung";
import WilayahSelect from "../wilayahSelect";
import { getGunungs } from "../../../services/user/gunungService";
import { getRecommendations } from "../../../services/user/recommendationService";

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const useRevealOnScroll = (deps = []) => {
  useEffect(() => {
    const nodes = document.querySelectorAll(".home-reveal");
    if (!nodes.length) return undefined;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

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

  useRevealOnScroll([loading, error, gunungs.length, filteredGunungs.length, searchQuery, selectedLokasi]);

  return (
    <UserLayout>
      <div className="bg-[#f6f8fb]">
        <div className="max-w-7xl mx-auto px-6 pt-8 pb-16 sm:pt-10">
          <div className="home-reveal mb-8 flex flex-col gap-5 border-b border-slate-200/80 pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
                <span className="h-px w-8 bg-[#244275]/30" />
                Jelajah
              </p>
              <h1 className="text-3xl font-black tracking-tight text-[#1a325a] sm:text-4xl">
                Temukan gunung
                <span className="block text-[#244275]">untuk pendakianmu.</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                Cari tujuan, bandingkan lokasi, lalu mulai rencanakan pendakian dengan lebih yakin.
              </p>

              {isLoggedIn && loadingRecommendations && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200">
                  <Sparkles className="h-3.5 w-3.5 text-[#244275]" />
                  Menyiapkan rekomendasi AI...
                </p>
              )}

              {isLoggedIn && !loadingRecommendations && visibleRecommendedCount > 0 && (
                <div className="mt-4 inline-flex items-start gap-2 rounded-2xl bg-[#244275]/[0.05] px-3.5 py-2.5 text-[11px] text-[#244275] ring-1 ring-[#244275]/10 sm:items-center sm:text-xs">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0" />
                  <span>
                    <span className="font-bold">{visibleRecommendedCount} gunung</span>{" "}
                    dipersonalisasi untukmu, ditandai badge <span className="font-semibold">Rekomendasi AI</span>.
                  </span>
                </div>
              )}
            </div>

            {isLoggedIn && (
              <button
                type="button"
                onClick={() => loadRecommendations(true)}
                disabled={refreshingRecommendations}
                className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 sm:self-auto md:text-sm"
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshingRecommendations ? "animate-spin" : ""}`}
                />
                {refreshingRecommendations ? "Memperbarui..." : "Perbarui rekomendasi"}
              </button>
            )}
          </div>

          {!isLoggedIn && (
            <div className="home-reveal mb-6 flex items-start gap-3 rounded-2xl border border-[#244275]/10 bg-white px-4 py-3.5 text-xs text-[#244275] shadow-sm sm:items-center md:text-sm">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#244275]/[0.06] sm:mt-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <span>
                Login untuk melihat rekomendasi gunung yang dipersonalisasi berdasarkan profil dan riwayat pendakianmu.
              </span>
            </div>
          )}

          <div className="home-reveal relative z-30 mb-8 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_10px_30px_-20px_rgba(15,23,42,0.25)] md:p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative w-full md:flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama gunung..."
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

              <div className="flex items-start gap-2 md:w-72 md:items-center">
                <div className="min-w-0 flex-1">
                  <WilayahSelect
                    value={selectedLokasi}
                    options={lokasiStats.options}
                    counts={lokasiStats.counts}
                    total={gunungs.length}
                    onChange={setSelectedLokasi}
                  />
                </div>

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    aria-label="Reset semua filter"
                    title="Reset semua filter"
                    className="mt-0 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-[#244275]"
                  >
                    <X size={16} />
                  </button>
                ) : null}
              </div>
            </div>

            {!loading ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[11px] font-medium text-slate-400">
                <span>
                  Menampilkan{" "}
                  <span className="font-bold text-slate-700">{filteredGunungs.length}</span>{" "}
                  dari {gunungs.length} gunung
                </span>
                {selectedLokasi !== "Semua" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#244275]/[0.06] px-2 py-0.5 text-[10px] font-semibold text-[#244275]">
                    <MapPin size={11} />
                    {selectedLokasi}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                  <div className="aspect-[4/5] animate-pulse bg-slate-200" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                    <div className="h-9 w-28 animate-pulse rounded-full bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
              <p className="text-sm font-semibold text-red-600">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Coba lagi
              </button>
            </div>
          ) : filteredGunungs.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {filteredGunungs.map((gunung, index) => (
                <div
                  key={gunung.id}
                  className="home-reveal"
                  style={{ "--reveal-delay": `${Math.min(index, 8) * 60}ms` }}
                >
                  <CardGunung
                    gunung={gunung}
                    recommendation={recommendationMap.get(gunung.id) || null}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="home-reveal rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#244275]/[0.06] text-[#244275]">
                <MapPin size={24} />
              </div>
              <h3 className="mt-4 text-lg font-extrabold tracking-tight text-[#1a325a]">
                Gunung tidak ditemukan
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                {gunungs.length === 0
                  ? "Belum ada data gunung yang tersedia."
                  : "Coba kata kunci lain atau ubah pilihan wilayah."}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#244275] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a325a]"
                >
                  Reset filter
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
