import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, MapPin, ShieldCheck, Tag } from "lucide-react";
import Navbar from "../../../components/user/navbar";
import { getBasecampDetail } from "../../../services/user/basecampService";
import { getPromos } from "../../../services/user/promoService";

const extractItem = (res) =>
  res?.data?.data || res?.data?.basecamp || res?.data || null;

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const resolveImage = (value, fallback) => {
  if (!value) return fallback;
  if (/^https?:\/\//i.test(value)) return value;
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

export default function DetailBasecamp() {
  const { id, basecampId } = useParams();
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem("token");

  const [basecamp, setBasecamp] = useState(null);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useRevealOnScroll([loading, error, promos.length]);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError("");

        const [basecampRes, promoRes] = await Promise.allSettled([
          getBasecampDetail(basecampId),
          getPromos(),
        ]);

        if (basecampRes.status === "fulfilled") {
          const data = extractItem(basecampRes.value);
          setBasecamp(data);
        } else {
          throw basecampRes.reason;
        }

        if (promoRes.status === "fulfilled") {
          const list = extractList(promoRes.value);
          setPromos(Array.isArray(list) ? list : []);
        } else {
          console.log("ERROR PROMO BASECAMP:", promoRes.reason);
          setPromos([]);
        }
      } catch (err) {
        console.log("ERROR DETAIL BASECAMP:", err.response?.data || err);
        setError("Gagal memuat detail basecamp. Silakan coba lagi.");
        setBasecamp(null);
      } finally {
        setLoading(false);
      }
    };

    if (basecampId) fetchDetail();
  }, [basecampId]);

  const relatedPromos = useMemo(() => {
    if (!basecamp) return promos;
    const gunungId = basecamp?.gunung_id || basecamp?.gunung?.id || id;
    const filtered = promos.filter((p) => {
      const pGunung =
        p.gunung_id ?? p.gunungId ?? p.mountain_id ?? p.gunung?.id;
      const pBasecamp = p.basecamp_id ?? p.basecampId ?? p.basecamp?.id;
      if (pBasecamp && String(pBasecamp) === String(basecampId)) return true;
      if (pGunung && String(pGunung) === String(gunungId)) return true;
      return false;
    });
    return filtered.length > 0 ? filtered : promos;
  }, [promos, basecamp, basecampId, id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
            <div className="h-[340px] animate-pulse bg-slate-200 sm:h-[420px]" />
            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-3">
              <div className="space-y-3 lg:col-span-2">
                <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                <div className="h-10 w-2/3 animate-pulse rounded bg-slate-200" />
                <div className="h-24 w-full animate-pulse rounded-2xl bg-slate-100" />
              </div>
              <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !basecamp) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-red-500">{error || "Data basecamp tidak ditemukan."}</p>
            <Link
              to={`/gunung/${id}`}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-[#244275] hover:bg-slate-50"
            >
              Kembali ke detail gunung
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const nama = basecamp.nama || basecamp.name || "Basecamp";
  const lokasi = basecamp.lokasi || basecamp.location || basecamp.alamat || "-";
  const deskripsi = basecamp.deskripsi || basecamp.description || "Informasi deskripsi basecamp belum tersedia.";
  const harga = basecamp.harga_tiket ?? basecamp.harga ?? basecamp.price;
  const image = resolveImage(
    basecamp.foto_utama || basecamp.foto || basecamp.image || basecamp.gambar,
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee"
  );
  const gunungNama = basecamp.gunung?.nama || basecamp.nama_gunung || "";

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
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="home-reveal lg:col-span-2">
              {gunungNama ? (
                <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {gunungNama}
                </span>
              ) : null}

              <p className="mt-5 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#f3e03b]">
                <span className="h-px w-8 bg-[#f3e03b]/70" />
                Basecamp Pendakian
              </p>

              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
                {nama}
              </h1>

              <p className="mt-4 inline-flex items-center gap-2 text-sm text-blue-100/90 sm:text-base">
                <MapPin size={16} className="shrink-0 text-[#f3e03b]" />
                {lokasi}
              </p>

              <div className="mt-8 max-w-2xl rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md sm:p-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-100/80">
                  Tentang Basecamp
                </p>
                <p className="mt-3 text-sm leading-relaxed text-white/90 whitespace-pre-line sm:text-[15px]">
                  {deskripsi}
                </p>
                {harga !== null && harga !== undefined && harga !== "" ? (
                  <div className="mt-5 inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
                    <span className="text-xs text-blue-100/80">Harga tiket</span>
                    <span className="text-base font-extrabold text-[#f3e03b]">
                      Rp {Number(harga).toLocaleString("id-ID")}
                    </span>
                    <span className="text-xs text-blue-100/70">/ orang</span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* CTA */}
            <div className="home-reveal lg:col-span-1" style={{ "--reveal-delay": "100ms" }}>
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_20px_50px_-25px_rgba(15,23,42,0.45)] lg:sticky lg:top-24">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Pemesanan
                </p>
                <h3 className="mt-2 text-xl font-black tracking-tight text-[#1a325a]">
                  Pesan tiket pendakian
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Isi jadwal, data diri, dan kartu identitas pendaki pada halaman pemesanan.
                </p>

                {harga !== null && harga !== undefined && harga !== "" ? (
                  <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">Harga tiket</p>
                    <p className="mt-1 text-2xl font-black tracking-tight text-[#244275]">
                      Rp {Number(harga).toLocaleString("id-ID")}
                      <span className="ml-1 text-xs font-medium text-slate-500">/ orang</span>
                    </p>
                  </div>
                ) : null}

                <div className="mt-5 space-y-3">
                  {isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/gunung/${id}/basecamp/${basecampId}/booking`)}
                      className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#244275] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#1a325a]"
                    >
                      Pesan Tiket Sekarang
                      <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                    </button>
                  ) : (
                    <>
                      <p className="text-sm text-slate-600">
                        Login terlebih dahulu untuk melakukan pemesanan tiket.
                      </p>
                      <Link
                        to="/login"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#244275] px-4 py-3.5 text-sm font-bold text-white transition-all duration-300 hover:bg-[#1a325a]"
                      >
                        Login untuk Booking
                      </Link>
                    </>
                  )}
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-500">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#244275]" />
                  <span>Data pendaki dan kartu identitas akan diverifikasi pada proses pemesanan.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROMO TERKAIT */}
      <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
        <div className="home-reveal mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
              <span className="h-px w-8 bg-[#244275]/30" />
              Promo
            </p>
            <h2 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">
              Promo terkait
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Penawaran yang bisa kamu manfaatkan untuk pendakian ini.
            </p>
          </div>
        </div>

        {relatedPromos.length === 0 ? (
          <div className="home-reveal rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#244275]/[0.06] text-[#244275]">
              <Tag size={20} />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#1a325a]">Belum ada promo terkait saat ini.</p>
            <p className="mt-1 text-sm text-slate-500">Cek kembali nanti untuk penawaran terbaru.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPromos.map((promo, idx) => {
              const title = promo.judul || promo.title || promo.nama || "Promo";
              const desc = promo.deskripsi || promo.description || "";
              const code = promo.kode || promo.code || promo.kode_promo;
              const valid =
                promo.masa_berlaku ||
                promo.masaBerlaku ||
                promo.berlaku_sampai ||
                promo.end_date;
              const pImg = resolveImage(
                promo.gambar || promo.image || promo.banner || promo.foto,
                "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=800&auto=format&fit=crop"
              );

              return (
                <div
                  key={promo.id ?? idx}
                  className="home-reveal group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_10px_28px_-20px_rgba(15,23,42,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_-20px_rgba(15,23,42,0.35)]"
                  style={{ "--reveal-delay": `${Math.min(idx, 6) * 70}ms` }}
                >
                  <div className="relative h-40 overflow-hidden bg-slate-100">
                    <img
                      src={pImg}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                    {code ? (
                      <span className="absolute left-3 top-3 rounded-full bg-[#f3e03b] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-[#244275] shadow-sm">
                        {code}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-5">
                    <h3 className="text-base font-extrabold tracking-tight text-[#1a325a]">{title}</h3>
                    {desc ? (
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{desc}</p>
                    ) : null}
                    {valid ? (
                      <div className="mt-4">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                          Berlaku s/d {valid}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
