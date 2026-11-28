import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Mountain,
  Package,
  RefreshCw,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import {
  getRecommendations,
  logRecommendationEvent,
} from "../../../services/user/recommendationService";

const resolveImage = (value) => {
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

const levelLabel = {
  beginner: "Pemula",
  intermediate: "Menengah",
  advanced: "Berpengalaman",
};

const difficultyLabel = {
  easy: "Mudah",
  medium: "Menengah",
  hard: "Menantang",
};

const difficultyClass = {
  easy: "bg-green-50 text-green-700 border-green-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  hard: "bg-red-50 text-red-700 border-red-200",
};

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function Rekomendasi() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      const res = await getRecommendations({ refresh });
      setData(res?.data?.data || null);
    } catch (err) {
      console.log("ERROR RECOMMENDATIONS:", err.response?.data || err);
      setError(err.response?.data?.message || "Gagal memuat rekomendasi.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const profile = data?.profile;
  const mountains = Array.isArray(data?.mountains) ? data.mountains : [];
  const equipments = Array.isArray(data?.equipments) ? data.equipments : [];

  return (
    <UserPrivateLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[#244275] text-sm font-medium mb-2">
              <Sparkles className="w-4 h-4" />
              <span>AI Rekomendasi</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">
              Rekomendasi untukmu
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Saran gunung dan peralatan berdasarkan profil dan riwayat pendakianmu.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Memperbarui..." : "Perbarui rekomendasi"}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          profile && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-500 text-sm">
                  <TrendingUp className="w-4 h-4" />
                  <span>Level pengalaman</span>
                </div>
                <p className="mt-2 text-lg font-semibold text-slate-800">
                  {levelLabel[profile.experience_level] || profile.experience_level || "-"}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-500 text-sm">
                  <Mountain className="w-4 h-4" />
                  <span>Total pendakian</span>
                </div>
                <p className="mt-2 text-lg font-semibold text-slate-800">
                  {profile.total_hikes ?? 0} perjalanan
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-500 text-sm">
                  <Compass className="w-4 h-4" />
                  <span>Ketinggian tertinggi</span>
                </div>
                <p className="mt-2 text-lg font-semibold text-slate-800">
                  {profile.max_altitude ? `${profile.max_altitude} mdpl` : "Belum ada data"}
                </p>
              </div>
            </div>
          )
        )}

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Mountain className="w-5 h-5 text-[#244275]" />
            <h2 className="text-lg font-semibold text-slate-800">Gunung yang direkomendasikan</h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-56 rounded-xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : mountains.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              Belum ada rekomendasi gunung saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mountains.map((gunung) => {
                const img = resolveImage(gunung.foto_utama);
                return (
                  <div key={gunung.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="h-40 bg-slate-100">
                      {img ? (
                        <img src={img} alt={gunung.nama} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Mountain className="w-10 h-10" />
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-800 truncate">{gunung.nama}</h3>
                          <p className="text-sm text-slate-500 truncate">{gunung.lokasi || "-"}</p>
                        </div>
                        <span
                          className={`shrink-0 text-xs px-2.5 py-1 rounded-full border ${
                            difficultyClass[gunung.difficulty] || "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {difficultyLabel[gunung.difficulty] || gunung.difficulty || "Info"}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                        <span>{gunung.ketinggian ? `${gunung.ketinggian} mdpl` : "-"}</span>
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-500" />
                          {gunung.rating || 0}
                          {gunung.reviews_count ? ` (${gunung.reviews_count})` : ""}
                        </span>
                        {gunung.estimasi_jam ? <span>{gunung.estimasi_jam} jam</span> : null}
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed">{gunung.reason}</p>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-slate-400">
                          Skor kecocokan: {Math.round((gunung.score || 0) * 100)}%
                        </span>
                        <Link
                          to={`/gunung/${gunung.id}`}
                          onClick={() =>
                            logRecommendationEvent({
                              event_type: "click",
                              target_type: "mountain",
                              target_id: gunung.id,
                              metadata: { source_page: "rekomendasi", score: gunung.score },
                            }).catch(() => {})
                          }
                          className="text-sm font-medium text-[#244275] hover:underline"
                        >
                          Lihat detail
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#244275]" />
            <h2 className="text-lg font-semibold text-slate-800">Peralatan yang direkomendasikan</h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-32 rounded-xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : equipments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              Belum ada rekomendasi peralatan saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {equipments.map((alat) => {
                const img = resolveImage(alat.foto);
                return (
                  <div key={alat.id} className="bg-white border border-slate-200 rounded-xl p-4 flex gap-4">
                    <div className="w-20 h-20 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-slate-400">
                      {img ? (
                        <img src={img} alt={alat.nama_alat} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-7 h-7" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-medium text-slate-800 truncate">{alat.nama_alat}</h3>
                          <p className="text-xs text-slate-500 truncate">
                            {alat.kategori || "Peralatan"}
                            {alat.basecamp?.gunung_nama ? ` • ${alat.basecamp.gunung_nama}` : ""}
                          </p>
                        </div>
                        <span className="text-sm font-medium text-[#244275] shrink-0">
                          {formatRupiah(alat.harga_sewa)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{alat.reason}</p>
                      <p className="text-xs text-slate-400 mt-2">Stok: {alat.stok ?? 0}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </UserPrivateLayout>
  );
}
