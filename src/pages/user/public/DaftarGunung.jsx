import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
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

  const lokasiOptions = useMemo(() => {
    const unique = Array.from(
      new Set(
        gunungs
          .map((g) => g.lokasi || g.location || g.provinsi)
          .filter(Boolean)
      )
    );
    return ["Semua", ...unique];
  }, [gunungs]);

  const filteredGunungs = useMemo(() => {
    const filtered = gunungs.filter((gunung) => {
      const nama = (gunung.nama || gunung.name || "").toLowerCase();
      const lokasi = gunung.lokasi || gunung.location || gunung.provinsi || "";
      const matchesSearch = nama.includes(searchQuery.toLowerCase());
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

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-1/2">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <svg
                className="w-4 h-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari gunung..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#244275] bg-slate-50 text-xs md:text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <span className="text-xs font-semibold text-slate-400 mr-1 hidden md:inline">
              Filter:
            </span>
            {lokasiOptions.map((lokasi) => (
              <button
                key={lokasi}
                onClick={() => setSelectedLokasi(lokasi)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedLokasi === lokasi
                    ? "bg-[#244275] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {lokasi}
              </button>
            ))}
          </div>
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
