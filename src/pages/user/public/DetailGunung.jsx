import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, MapPin, Sparkles } from "lucide-react";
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

const DEFAULT_MOUNTAIN_IMAGE =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b";
const DEFAULT_EQUIPMENT_IMAGE =
  "https://images.unsplash.com/photo-1508873696983-2df5c92091c7?auto=format&fit=crop&w=800&q=80";

const resolveImage = (value, fallback = DEFAULT_MOUNTAIN_IMAGE) => {
  if (!value) return fallback;
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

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

export default function DetailGunung() {
  const { id } = useParams();
  const [gunung, setGunung] = useState(null);
  const [basecamps, setBasecamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recommendedEquipments, setRecommendedEquipments] = useState([]);
  const [loadingRecommended, setLoadingRecommended] = useState(false);

  useRevealOnScroll([loading, error, basecamps.length, recommendedEquipments.length]);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
            <div className="h-[340px] animate-pulse bg-slate-200 sm:h-[420px]" />
            <div className="space-y-4 p-6 sm:p-8">
              <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
              <div className="h-10 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="h-24 w-full animate-pulse rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !gunung) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-red-500">{error || "Data gunung tidak ditemukan."}</p>
            <Link
              to="/gunung"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-[#244275] hover:bg-slate-50"
            >
              Kembali ke daftar gunung
            </Link>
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
    <div className="min-h-screen bg-[#f6f8fb] pb-16">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#1a325a]">
        <img
          src={image}
          alt={nama}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#162f57]/90 via-[#1f3f70]/65 to-[#244275]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#12284a]/70 via-transparent to-[#12284a]/10" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14">
          <div className="home-reveal max-w-4xl">
            <p className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#f3e03b]">
              <span className="h-px w-8 bg-[#f3e03b]/70" />
              Destinasi Pendakian
            </p>

            <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
              {nama}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-blue-100/90">
              <span className="inline-flex items-center gap-2">
                <MapPin size={15} className="text-[#f3e03b]" />
                {lokasi || "-"}
              </span>
              {ketinggian !== null && ketinggian !== undefined && ketinggian !== "" ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-white/40" />
                  {Number(ketinggian).toLocaleString("id-ID")} mdpl
                </span>
              ) : null}
              <span className="inline-flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-white/40" />
                {normalizedBasecamps.length} basecamp tersedia
              </span>
            </div>

            <div className="mt-8 rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md sm:p-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-100/80">
                Tentang Gunung
              </p>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/90 whitespace-pre-line sm:text-[15px]">
                {deskripsi}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/75">
                    <MapPin size={12} />
                    Lokasi
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-white break-words">
                    {lokasi || "-"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/75">
                    Ketinggian
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-white">
                    {ketinggian !== null && ketinggian !== undefined && ketinggian !== ""
                      ? `${Number(ketinggian).toLocaleString("id-ID")} mdpl`
                      : "-"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/75">
                    Basecamp
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-white">
                    {normalizedBasecamps.length} tersedia
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DAFTAR BASECAMP */}
      <section
        id="daftar-basecamp"
        className="mx-auto mt-10 max-w-6xl scroll-mt-24 px-4 sm:px-6"
      >
        <div className="home-reveal mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
              <span className="h-px w-8 bg-[#244275]/30" />
              Basecamp
            </p>
            <h2 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">
              Pilih jalur pendakianmu
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Pilih basecamp untuk melihat detail, kuota, dan melakukan pemesanan.
            </p>
          </div>
          <span className="inline-flex self-start rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200 sm:self-auto">
            {normalizedBasecamps.length} basecamp
          </span>
        </div>

        {normalizedBasecamps.length === 0 ? (
          <div className="home-reveal rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="text-base font-extrabold text-[#1a325a]">Belum ada basecamp tersedia</p>
            <p className="mt-2 text-sm text-slate-500">Informasi basecamp untuk gunung ini belum tersedia saat ini.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {normalizedBasecamps.map((bc, index) => (
              <div
                key={bc.id}
                className="home-reveal group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_10px_28px_-20px_rgba(15,23,42,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_-20px_rgba(15,23,42,0.35)]"
                style={{ "--reveal-delay": `${Math.min(index, 6) * 70}ms` }}
              >
                <div className="relative h-44 overflow-hidden bg-slate-100">
                  <img
                    src={resolveImage(bc.foto)}
                    alt={bc.nama}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <MapPin size={12} className="text-[#244275]" />
                    <span className="truncate">{bc.lokasi}</span>
                  </p>
                  <h3 className="mt-2 text-lg font-extrabold tracking-tight text-[#1a325a]">
                    {bc.nama}
                  </h3>
                  {bc.deskripsi ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{bc.deskripsi}</p>
                  ) : null}

                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Harga tiket</p>
                      {bc.harga_tiket !== null && bc.harga_tiket !== undefined && bc.harga_tiket !== "" ? (
                        <p className="mt-1 text-sm font-bold text-[#244275]">
                          Rp {Number(bc.harga_tiket).toLocaleString("id-ID")}
                          <span className="ml-1 text-[11px] font-medium text-slate-500">/ orang</span>
                        </p>
                      ) : (
                        <p className="mt-1 text-sm font-medium text-slate-500">Lihat detail</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-1">
                    <Link
                      to={`/gunung/${id}/basecamp/${bc.id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#244275] px-4 py-3 text-sm font-bold text-white transition-all duration-300 hover:bg-[#1a325a] group-hover:translate-y-0"
                    >
                      Lihat Detail Basecamp
                      <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(loadingRecommended || recommendedEquipments.length > 0) && (
        <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
          <div className="home-reveal mb-6 flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275] ring-1 ring-[#244275]/10">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#244275]/70">
                Rekomendasi
              </p>
              <h2 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">
                Peralatan yang disarankan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Perlengkapan yang bisa membantu pendakianmu di gunung ini.
              </p>
            </div>
          </div>

          <div className="home-reveal rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            {loadingRecommended ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-200" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-3/4 animate-pulse rounded bg-slate-200" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                      </div>
                    </div>
                    <div className="mt-4 h-10 animate-pulse rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {recommendedEquipments.map((item, index) => {
                  const gambar = resolveImage(
                    item.foto || item.gambar || item.image || item.foto_utama || item.gambar_url,
                    DEFAULT_EQUIPMENT_IMAGE
                  );
                  return (
                    <div
                      key={item.id}
                      className="home-reveal flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/40 transition-all duration-300 hover:border-slate-300 hover:bg-white hover:shadow-sm"
                      style={{ "--reveal-delay": `${Math.min(index, 6) * 60}ms` }}
                    >
                      <div className="h-36 overflow-hidden bg-slate-100">
                        <img
                          src={gambar}
                          alt={item.nama_alat || "Peralatan"}
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                          loading="lazy"
                        />
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <p className="truncate text-sm font-bold text-[#1a325a]">{item.nama_alat}</p>
                        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">
                          {item.kategori || "Peralatan"}
                        </p>

                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">{item.reason}</p>

                        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                          <span className="text-sm font-bold text-[#244275]">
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
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#244275] hover:underline"
                            >
                              Lihat
                              <ArrowRight size={12} />
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
