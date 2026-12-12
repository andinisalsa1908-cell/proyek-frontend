import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { A11y, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  TicketPercent,
} from "lucide-react";

import UserLayout from "../../../layouts/UserLayout";
import CardGunung from "../cardGunung";
import { getGunungs } from "../../../services/user/gunungService";
import { getPromos } from "../../../services/user/promoService";

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const PROMO_INTERVAL_MS = 6000;

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const promoDiscountLabel = (promo) => {
  const nilai = Number(promo?.nilai_potongan || 0);
  if (!nilai) return "Promo Spesial";

  return String(promo?.jenis_potongan).toLowerCase() === "persen"
    ? `Diskon ${nilai}%`
    : `Potongan ${formatRupiah(nilai)}`;
};

const promoBadge = (promo) => {
  const nilai = Number(promo?.nilai_potongan || 0);
  if (!nilai) return "Promo";

  return String(promo?.jenis_potongan).toLowerCase() === "persen"
    ? `Hemat ${nilai}%`
    : `Hemat ${formatRupiah(nilai)}`;
};

const promoTitle = (promo) =>
  promo?.judul || promo?.title || promo?.nama || promoDiscountLabel(promo);

const promoDescription = (promo) => {
  const custom = promo?.deskripsi || promo?.description;
  if (custom) return custom;

  const kuota = Number(promo?.kuota || 0);
  return kuota > 0
    ? `Berlaku untuk semua pendakian. Sisa kuota ${kuota} penggunaan.`
    : "Berlaku untuk semua pendakian selama periode promo masih aktif.";
};

const promoExpiryLabel = (promo) => {
  const raw =
    promo?.berlaku_sampai || promo?.masaBerlaku || promo?.masa_berlaku;
  if (!raw) return "";

  const end = new Date(raw);
  if (Number.isNaN(end.getTime())) return String(raw);

  const endOfDay = new Date(
    end.getFullYear(),
    end.getMonth(),
    end.getDate(),
    23,
    59,
    59
  );
  const days = Math.ceil((endOfDay.getTime() - Date.now()) / 86400000);

  if (days < 0) return "Sudah berakhir";
  if (days === 0) return "Berakhir hari ini";
  if (days === 1) return "Berakhir besok";
  return `Berakhir ${days} hari lagi`;
};

const promoCode = (promo) =>
  promo?.kode_promo || promo?.kode || promo?.code || "";

const copyToClipboard = async (text) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // jatuh ke fallback di bawah
  }

  try {
    const input = document.createElement("textarea");
    input.value = text;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand("copy");
    input.remove();
    return ok;
  } catch {
    return false;
  }
};

export default function Home() {
  const [gunungs, setGunungs] = useState([]);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);
  const [copiedCode, setCopiedCode] = useState("");
  const [gunungIndex, setGunungIndex] = useState(0);
  const [gunungEdge, setGunungEdge] = useState({
    beginning: true,
    end: false,
  });

  const gunungSwiperRef = useRef(null);
  const touchStartX = useRef(null);
  const copiedTimer = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [gunungRes, promoRes] = await Promise.allSettled([
          getGunungs(),
          getPromos(),
        ]);

        if (gunungRes.status === "fulfilled") {
          const list = extractList(gunungRes.value);
          setGunungs(Array.isArray(list) ? list : []);
        } else {
          console.log("ERROR HOME GUNUNG:", gunungRes.reason);
          setGunungs([]);
        }

        if (promoRes.status === "fulfilled") {
          const list = extractList(promoRes.value);
          setPromos(Array.isArray(list) ? list : []);
        } else {
          console.log("ERROR HOME PROMO:", promoRes.reason);
          setPromos([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(
    () => () => {
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    },
    []
  );

  useEffect(() => {
    setCurrentPromoIndex(0);
  }, [promos.length]);

  useEffect(() => {
    if (promos.length <= 1 || promoPaused) return undefined;

    const timer = window.setInterval(() => {
      setCurrentPromoIndex((prev) => (prev + 1) % promos.length);
    }, PROMO_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [promos.length, promoPaused, currentPromoIndex]);

  const gunungPopuler = useMemo(() => gunungs.slice(0, 8), [gunungs]);

  const syncGunungState = (swiper) => {
    if (!swiper) return;

    setGunungIndex(swiper.realIndex ?? 0);
    setGunungEdge({
      beginning: swiper.isBeginning,
      end: swiper.isEnd,
    });
  };

  const handleGunungSwiper = (swiper) => {
    gunungSwiperRef.current = swiper;
    syncGunungState(swiper);
  };

  const prevGunung = () => gunungSwiperRef.current?.slidePrev();
  const nextGunung = () => gunungSwiperRef.current?.slideNext();

  const gunungLooping = gunungPopuler.length >= 6;
  const canPrevGunung =
    gunungPopuler.length > 1 && (gunungLooping || !gunungEdge.beginning);
  const canNextGunung =
    gunungPopuler.length > 1 && (gunungLooping || !gunungEdge.end);
  const gunungProgress = gunungPopuler.length
    ? ((gunungIndex + 1) / gunungPopuler.length) * 100
    : 0;

  const prevPromo = () => {
    if (promos.length === 0) return;
    setCurrentPromoIndex((prev) => (prev === 0 ? promos.length - 1 : prev - 1));
  };

  const nextPromo = () => {
    if (promos.length === 0) return;
    setCurrentPromoIndex((prev) => (prev === promos.length - 1 ? 0 : prev + 1));
  };

  const handlePromoKeyDown = (event) => {
    if (promos.length <= 1) return;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      prevPromo();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      nextPromo();
    }
  };

  const handlePromoTouchStart = (event) => {
    touchStartX.current = event.touches?.[0]?.clientX ?? null;
  };

  const handlePromoTouchEnd = (event) => {
    if (touchStartX.current === null) return;

    const endX = event.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;

    if (Math.abs(delta) > 40) {
      if (delta > 0) {
        prevPromo();
      } else {
        nextPromo();
      }
    }

    touchStartX.current = null;
  };

  const handleCopyCode = async (code) => {
    if (!code) return;

    const ok = await copyToClipboard(code);
    if (!ok) return;

    setCopiedCode(code);
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopiedCode(""), 1600);
  };

  const promoImage = (promo) => {
    const raw =
      promo?.bgImage || promo?.gambar || promo?.image || promo?.banner || promo?.foto;
    if (!raw)
      return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1200&auto=format&fit=crop";
    if (/^https?:\/\//i.test(raw)) return raw;
    try {
      const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
      return `${origin}/storage/${String(raw).replace(/^\/+/, "")}`;
    } catch {
      return raw;
    }
  };

  const activePromoIndex = promos.length
    ? Math.min(currentPromoIndex, promos.length - 1)
    : 0;

  return (
    <UserLayout>
      <section className="bg-[#244275] text-white pt-36 pb-24 px-6 text-center relative overflow-hidden">
        <div className="absolute top-[-100px] left-[-150px] w-[500px] h-[500px] bg-[#1a325a] rounded-full opacity-60 pointer-events-none"></div>
        <div className="absolute top-[-80px] right-[-80px] w-[300px] h-[300px] bg-[#1a325a] rounded-full opacity-60 pointer-events-none"></div>
        <div className="absolute bottom-[-200px] right-[-100px] w-[600px] h-[600px] bg-[#1a325a] rounded-full opacity-70 pointer-events-none"></div>

        <div className="max-w-4xl mx-auto relative z-10">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-wide leading-tight">
            Selamat Datang di Website <br />
            SummitGo
          </h1>

          <p className="text-blue-100 text-sm md:text-lg max-w-3xl mx-auto mb-10 leading-relaxed font-normal">
            SummitGo adalah platform pemesanan tiket pendakian gunung dan
            penyewaan perlengkapan outdoor secara online yang terintegrasi untuk
            mempermudah pengalaman petualanganmu di seluruh Indonesia.
          </p>

          <Link
            to="/gunung"
            className="inline-block bg-[#f3e03b] hover:bg-yellow-400 text-[#244275] font-extrabold text-base px-12 py-3.5 rounded-full transition-all duration-300 shadow-md transform hover:-translate-y-0.5 tracking-wider"
          >
            SEE MORE
          </Link>
        </div>
      </section>

      <div className="bg-[#f1f5f9] py-12 px-6">
        <div className="max-w-5xl mx-auto space-y-12">
          {/* BANNER PROMO */}
          <div>
            {loading ? (
              <div className="min-h-[260px] animate-pulse rounded-3xl bg-slate-200/70 md:min-h-[340px]"></div>
            ) : promos.length === 0 ? (
              <div className="relative flex min-h-[260px] items-center overflow-hidden rounded-3xl shadow-[0_24px_60px_-28px_rgba(15,23,42,0.6)] md:min-h-[340px]">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url(https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1600&auto=format&fit=crop)",
                  }}
                ></div>
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/10"></div>

                <div className="relative z-10 w-full max-w-2xl p-6 text-white sm:p-9 md:p-12">
                  <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#f3e03b] px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#244275] shadow-sm">
                    <TicketPercent size={13} strokeWidth={2.5} /> Promo
                  </span>
                  <h3 className="text-2xl font-black leading-tight tracking-tight drop-shadow md:text-4xl">
                    Promo Spesial SummitGo
                  </h3>
                  <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-200 md:text-sm">
                    Pantau terus halaman ini untuk informasi promo dan
                    penawaran menarik dari SummitGo.
                  </p>
                  <Link
                    to="/gunung"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#244275] transition-all hover:-translate-y-0.5 hover:bg-slate-100 md:text-sm"
                  >
                    Jelajahi Gunung <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className="group relative overflow-hidden rounded-3xl shadow-[0_24px_60px_-28px_rgba(15,23,42,0.6)] outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-[#244275]"
                onMouseEnter={() => setPromoPaused(true)}
                onMouseLeave={() => setPromoPaused(false)}
                onFocus={() => setPromoPaused(true)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setPromoPaused(false);
                  }
                }}
                onKeyDown={handlePromoKeyDown}
                onTouchStart={handlePromoTouchStart}
                onTouchEnd={handlePromoTouchEnd}
                tabIndex={promos.length > 1 ? 0 : -1}
                role={promos.length > 1 ? "region" : undefined}
                aria-roledescription={promos.length > 1 ? "carousel" : undefined}
                aria-label="Promo SummitGo"
              >
                <div className="relative min-h-[260px] md:min-h-[340px]">
                  {promos.map((promo, index) => {
                    const isActive = index === activePromoIndex;
                    const code = promoCode(promo);
                    const expiry = promoExpiryLabel(promo);

                    return (
                      <div
                        key={promo.id ?? index}
                        className={`absolute inset-0 transition-all duration-700 ease-out ${
                          isActive
                            ? "translate-x-0 scale-100 opacity-100"
                            : "pointer-events-none translate-x-6 scale-[1.03] opacity-0"
                        }`}
                        aria-hidden={!isActive}
                        inert={isActive ? undefined : true}
                      >
                        <img
                          src={promoImage(promo)}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover"
                          loading={index === 0 ? "eager" : "lazy"}
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/10"></div>

                        <div className="relative z-10 flex h-full min-h-[260px] items-center p-6 sm:p-9 md:min-h-[340px] md:p-12">
                          <div className="max-w-xl">
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3e03b] px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#244275] shadow-sm">
                                <TicketPercent size={13} strokeWidth={2.5} />
                                {promoBadge(promo)}
                              </span>

                              {expiry ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200 backdrop-blur-md">
                                  <Clock size={12} /> {expiry}
                                </span>
                              ) : null}
                            </div>

                            <h3 className="text-2xl font-black leading-tight tracking-tight drop-shadow md:text-4xl">
                              {promoTitle(promo)}
                            </h3>

                            <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-200 md:text-sm">
                              {promoDescription(promo)}
                            </p>

                            <div className="mt-5 flex flex-wrap items-center gap-3">
                              {code ? (
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(code)}
                                  className="inline-flex items-center gap-2 rounded-xl border border-dashed border-white/40 bg-white/10 px-3 py-2 backdrop-blur-md transition-colors hover:border-[#f3e03b] hover:bg-white/15"
                                  title="Salin kode promo"
                                >
                                  <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-300">
                                    Kode
                                  </span>
                                  <span className="font-mono text-sm font-bold tracking-[0.16em] text-[#f3e03b]">
                                    {code}
                                  </span>
                                  {copiedCode === code ? (
                                    <Check size={14} className="text-emerald-300" />
                                  ) : (
                                    <Copy size={14} className="text-slate-300" />
                                  )}
                                </button>
                              ) : null}

                              <Link
                                to="/gunung"
                                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#244275] transition-all hover:-translate-y-0.5 hover:bg-slate-100 md:text-sm"
                              >
                                Klaim Promo <ArrowRight size={15} />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {promos.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={prevPromo}
                      aria-label="Promo sebelumnya"
                      className="absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white opacity-0 backdrop-blur-md transition-all hover:bg-white/30 focus-visible:opacity-100 group-hover:opacity-100 md:flex"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={nextPromo}
                      aria-label="Promo selanjutnya"
                      className="absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white opacity-0 backdrop-blur-md transition-all hover:bg-white/30 focus-visible:opacity-100 group-hover:opacity-100 md:flex"
                    >
                      <ChevronRight size={20} />
                    </button>

                    <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-1.5 bg-gradient-to-t from-slate-950/80 to-transparent px-5 pb-4 pt-10 md:px-8">
                      {promos.map((promo, index) => (
                        <button
                          key={promo.id ?? index}
                          type="button"
                          onClick={() => setCurrentPromoIndex(index)}
                          aria-label={`Tampilkan promo ${index + 1}`}
                          aria-current={index === activePromoIndex}
                          className="h-1 flex-1 overflow-hidden rounded-full bg-white/30 transition-colors hover:bg-white/50"
                        >
                          <span
                            className={`block h-full rounded-full bg-[#f3e03b] ${
                              index < activePromoIndex
                                ? "w-full"
                                : index === activePromoIndex
                                ? "w-full promo-progress-fill"
                                : "w-0"
                            } ${promoPaused ? "promo-progress-paused" : ""}`}
                          />
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            )}
          </div>

          <section>
            <div className="mb-7 flex flex-col gap-4 text-left sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-3xl font-extrabold text-[#244275] mb-2">
                  Gunung Populer
                </h2>
                <p className="text-slate-500 text-sm">
                  Nikmati pengalaman mendaki yang tak tergantikan
                </p>
              </div>

              {gunungPopuler.length > 1 ? (
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={prevGunung}
                    disabled={!canPrevGunung}
                    aria-label="Gunung sebelumnya"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#244275] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#244275] hover:bg-[#244275] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-[#244275]"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={nextGunung}
                    disabled={!canNextGunung}
                    aria-label="Gunung selanjutnya"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#244275] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#244275] hover:bg-[#244275] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-[#244275]"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              ) : null}
            </div>

            {loading ? (
              <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-200 text-slate-500">
                Memuat data gunung...
              </div>
            ) : gunungPopuler.length > 0 ? (
              <>
                <Swiper
                  modules={[Keyboard, A11y]}
                  className="gunung-swiper text-left"
                  onSwiper={handleGunungSwiper}
                  onSlideChange={syncGunungState}
                  spaceBetween={20}
                  slidesPerView="auto"
                  speed={600}
                  loop={gunungLooping}
                  watchOverflow
                  grabCursor
                  keyboard={{ enabled: true }}
                  a11y={{ enabled: true }}
                >
                  {gunungPopuler.map((gunung) => (
                    <SwiperSlide key={gunung.id} style={{ width: "auto" }}>
                      <div className="w-[300px] max-w-[82vw] sm:w-[330px]">
                        <CardGunung gunung={gunung} />
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>

                <div className="mt-6 flex items-center gap-4 px-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#244275] transition-[width] duration-500 ease-out"
                      style={{ width: `${gunungProgress}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums tracking-[0.18em] text-slate-500">
                    {String(gunungIndex + 1).padStart(2, "0")}
                    <span className="mx-1 text-slate-300">/</span>
                    {String(gunungPopuler.length).padStart(2, "0")}
                  </span>
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl p-10 shadow-sm border border-slate-200 text-slate-500">
                Belum ada data gunung yang tersedia.
              </div>
            )}

            <div className="mt-8">
              <Link to="/gunung" className="text-[#244275] font-bold hover:underline">
                Lihat semua gunung →
              </Link>
            </div>
          </section>

          <section className="bg-gradient-to-r from-[#244275] to-[#1a325a] text-white rounded-2xl p-8 md:p-10 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h2 className="text-2xl md:text-3xl font-extrabold mb-2">
                Butuh Perlengkapan Pendakian?
              </h2>
              <p className="text-blue-100 text-xs md:text-sm max-w-xl leading-relaxed">
                Tidak perlu repot membawa beban berat dari rumah. Nikmati
                kemudahan sewa peralatan outdoor berkualitas secara praktis.
              </p>
            </div>
            <Link
              to="/sewa-alat"
              className="bg-[#f3e03b] hover:bg-yellow-400 text-[#244275] font-extrabold text-sm px-8 py-3.5 rounded-full transition-all duration-300 shadow-md whitespace-nowrap transform hover:-translate-y-0.5"
            >
              Lihat Katalog Alat →
            </Link>
          </section>

          <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
            <h2 className="text-2xl font-extrabold text-center text-[#244275] mb-2">
              Cara Pemesanan Tiket
            </h2>
            <p className="text-center text-slate-500 text-xs md:text-sm mb-8">
              4 langkah mudah untuk memulai petualangan pendakianmu
            </p>

            <div className="grid md:grid-cols-4 gap-6 text-center">
              {[
                ["1", "Daftar & Login", "Buat akun pengguna baru atau masuk dengan akun terdaftar."],
                ["2", "Pilih Gunung & Jalur", "Cari gunung tujuan, cek kuota, dan tentukan jalur pendakian."],
                ["3", "Isi Data & Pesan", "Tentukan tanggal pendakian dan isi data pemesanan."],
                ["4", "Bayar & E-Tiket", "Lakukan pembayaran dan dapatkan e-tiket resmi untuk check-in."],
              ].map(([step, title, desc]) => (
                <div
                  key={step}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-200 hover:shadow-md transition-all duration-300 flex flex-col items-center"
                >
                  <div className="w-12 h-12 mb-3 rounded-full bg-[#244275] text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
                    {step}
                  </div>
                  <h3 className="font-bold text-[#244275] text-base mb-1">{title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </UserLayout>
  );
}
