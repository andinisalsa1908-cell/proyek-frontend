import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, Mountain, Package, Sparkles } from "lucide-react";
import Navbar from "../../../components/user/navbar";
import { getGunungDetail } from "../../../services/user/gunungService";
import { getBasecampsByGunung } from "../../../services/user/basecampService";
import {
  getRecommendations,
  logRecommendationEvent,
} from "../../../services/user/recommendationService";

const extractItem = (res) =>
  res?.data?.data || res?.data?.gunung || res?.data || null;

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const resolveImage = (value) => {
  if (!value) return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b";
  if (/^https?:\/\//i.test(value)) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

export default function DetailGunung() {
  const { id } = useParams();
  const [gunung, setGunung] = useState(null);
  const [basecamps, setBasecamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recommendedEquipments, setRecommendedEquipments] = useState([]);
  const [loadingRecommended, setLoadingRecommended] = useState(false);

  useEffect(() => {
    const fetchRecommended = async () => {
      const token = localStorage.getItem("token");
      if (!token || !id) return;
      try {
        setLoadingRecommended(true);
        const res = await getRecommendations({ gunungId: id });
        const list = res?.data?.data?.equipments || [];
        setRecommendedEquipments(Array.isArray(list) ? list.slice(0, 4) : []);
      } catch (err) {
        console.log("ERROR RECOMMENDATION GUNUNG:", err.response?.data || err);
        setRecommendedEquipments([]);
      } finally {
        setLoadingRecommended(false);
      }
    };

    fetchRecommended();
  }, [id]);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError("");

        const gunungRes = await getGunungDetail(id);
        const gunungData = extractItem(gunungRes);
        setGunung(gunungData);

        // Coba ambil basecamp dari relasi gunung dulu, jika tidak ada fetch endpoint khusus
        let bcList = [];
        const embedded =
          gunungData?.basecamps ||
          gunungData?.basecamp ||
          gunungData?.base_camps ||
          gunungData?.basecamp_list ||
          gunungData?.data?.basecamps;

        if (Array.isArray(embedded) && embedded.length > 0) {
          bcList = embedded;
        } else {
          try {
            const bcRes = await getBasecampsByGunung(id);
            const list = extractList(bcRes);
            bcList = Array.isArray(list) ? list : [];
          } catch (err) {
            console.log("ERROR BASECAMP BY GUNUNG:", err.response?.data || err);
            bcList = Array.isArray(embedded) ? embedded : [];
          }
        }

        // Filter berdasarkan gunung jika endpoint mengembalikan semua basecamp
        const filtered = (Array.isArray(bcList) ? bcList : []).filter((bc) => {
          const bcGunungId =
            bc.gunung_id ??
            bc.gunungId ??
            bc.mountain_id ??
            bc.gunung?.id ??
            bc.mountain?.id;
          if (bcGunungId === undefined || bcGunungId === null || bcGunungId === "") return true;
          return String(bcGunungId) === String(id);
        });

        setBasecamps(filtered.length > 0 ? filtered : (Array.isArray(bcList) ? bcList : []));
      } catch (err) {
        console.log("ERROR DETAIL GUNUNG:", err.response?.data || err);
        setError("Gagal memuat detail gunung. Silakan coba lagi.");
        setGunung(null);
        setBasecamps([]);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchDetail();
  }, [id]);

  const normalizedBasecamps = useMemo(() => {
    return basecamps.map((bc, idx) => ({
      id: bc.id ?? idx,
      nama: bc.nama || bc.name || `Basecamp ${idx + 1}`,
      lokasi: bc.lokasi || bc.location || bc.alamat || "-",
      harga_tiket: bc.harga_tiket ?? bc.harga ?? bc.price ?? null,
      foto: bc.foto_utama || bc.foto || bc.image || bc.gambar || null,
      deskripsi: bc.deskripsi || bc.description || "",
      raw: bc,
    }));
  }, [basecamps]);

  const scrollToBasecamp = () => {
    document
      .getElementById("daftar-basecamp")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) {
    return (
      <div className="bg-[#f8fafc] min-h-screen">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">
            Memuat detail gunung...
          </div>
        </div>
      </div>
    );
  }

  if (error || !gunung) {
    return (
      <div className="bg-[#f8fafc] min-h-screen">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
            <p className="text-red-500">{error || "Data gunung tidak ditemukan."}</p>
          </div>
        </div>
      </div>
    );
  }

  const nama = gunung.nama || gunung.name || "Gunung";
  const lokasi = gunung.lokasi || gunung.location || gunung.provinsi || "-";
  const deskripsi = gunung.deskripsi || gunung.description || "Informasi deskripsi gunung belum tersedia.";
  const ketinggian = gunung.ketinggian || gunung.elevasi || gunung.tinggi || null;
  const image = resolveImage(gunung.gambar || gunung.image || gunung.foto || gunung.foto_utama);

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-16">
      <Navbar />

      {/* HERO: foto gunung (opacity < 100) + informasi gunung */}
      <section className="relative overflow-hidden">
        <img
          src={image}
          alt={nama}
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#244275]/85 via-[#244275]/55 to-[#244275]/35"></div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-10">
          <div className="text-white space-y-4 max-w-4xl">
            <span className="inline-block bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
              Destinasi Pendakian
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">{nama}</h1>

            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-5 md:p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-blue-100 mb-2">Tentang Gunung</h2>
              <p className="text-sm md:text-base text-white/95 leading-relaxed whitespace-pre-line">
                {deskripsi}
              </p>

              {/* Info ringkasan (dipindah dari kontainer kanan) */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-100">
                    <MapPin size={12} />
                    Lokasi
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white break-words">
                    {lokasi || "-"}
                  </p>
                </div>
                <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-100">
                    Ketinggian
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {ketinggian !== null && ketinggian !== undefined && ketinggian !== ""
                      ? `${Number(ketinggian).toLocaleString("id-ID")} mdpl`
                      : "-"}
                  </p>
                </div>
                <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-100">
                    Basecamp
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {normalizedBasecamps.length} tersedia
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={scrollToBasecamp}
                className="mt-4 inline-flex items-center justify-center gap-2 bg-[#f3e03b] hover:bg-yellow-400 text-[#244275] text-sm font-bold py-3 px-5 rounded-xl shadow-sm transition-all"
              >
                <Mountain size={18} />
                Lihat Daftar Basecamp
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* DAFTAR BASECAMP */}
      <section
        id="daftar-basecamp"
        className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 scroll-mt-24"
      >
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-[#244275]">Daftar Basecamp</h2>
            <p className="text-sm text-slate-500">
              Pilih basecamp untuk melihat detail dan melakukan pemesanan
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {normalizedBasecamps.length} basecamp
          </span>
        </div>

        {normalizedBasecamps.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 shadow-sm">
            <p className="font-semibold text-[#244275] mb-1">Belum ada basecamp tersedia</p>
            <p className="text-sm">Informasi basecamp untuk gunung ini belum tersedia saat ini.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {normalizedBasecamps.map((bc) => (
              <div
                key={bc.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="h-36 overflow-hidden bg-slate-100">
                  <img
                    src={resolveImage(bc.foto)}
                    alt={bc.nama}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2 flex flex-col flex-1">
                  <h3 className="font-bold text-[#244275]">{bc.nama}</h3>
                  <p className="text-xs text-slate-500">{bc.lokasi}</p>
                  {bc.deskripsi ? (
                    <p className="text-sm text-slate-600 line-clamp-2">{bc.deskripsi}</p>
                  ) : null}
                  {bc.harga_tiket !== null && bc.harga_tiket !== undefined && bc.harga_tiket !== "" ? (
                    <p className="text-sm font-semibold text-green-700">
                      Rp {Number(bc.harga_tiket).toLocaleString("id-ID")}
                      <span className="text-xs font-normal text-slate-400"> / tiket</span>
                    </p>
                  ) : null}
                  <div className="mt-auto pt-3">
                    <Link
                      to={`/gunung/${id}/basecamp/${bc.id}`}
                      className="inline-flex items-center justify-center w-full bg-[#244275] hover:bg-[#1a325a] text-white text-xs font-bold py-2.5 px-4 rounded-lg transition-all"
                    >
                      Lihat Detail Basecamp
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(loadingRecommended || recommendedEquipments.length > 0) && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-[#244275]" />
            <h2 className="text-xl md:text-2xl font-extrabold text-[#244275]">Peralatan disarankan</h2>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            {loadingRecommended ? (
              <p className="text-sm text-slate-500">Memuat rekomendasi peralatan...</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recommendedEquipments.map((item) => (
                  <div key={item.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/40">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{item.nama_alat}</p>
                        <p className="text-xs text-slate-500">{item.kategori || "Peralatan"}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 mt-3 leading-relaxed line-clamp-3">{item.reason}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#244275]">
                        Rp {Number(item.harga_sewa || 0).toLocaleString("id-ID")}
                      </span>
                      {item.basecamp?.id ? (
                        <Link
                          to={`/gunung/${id}/basecamp/${item.basecamp.id}`}
                          onClick={() =>
                            logRecommendationEvent({
                              event_type: "click",
                              target_type: "equipment",
                              target_id: item.id,
                              metadata: { source_page: "detail-gunung", gunung_id: id },
                            }).catch(() => {})
                          }
                          className="text-xs font-medium text-[#244275] hover:underline"
                        >
                          Lihat basecamp
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
