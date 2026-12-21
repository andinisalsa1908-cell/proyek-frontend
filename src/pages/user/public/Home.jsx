import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  Backpack,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Download,
  MapPinned,
  Mountain,
  ShieldCheck,
  Ticket,
  TicketPercent,
} from "lucide-react";

import UserLayout from "../../../layouts/UserLayout";
import CardGunung from "../cardGunung";
import { getGunungs } from "../../../services/user/gunungService";
import { getPromos } from "../../../services/user/promoService";
import { getBasecampsByGunung } from "../../../services/user/basecampService";
import { getPeralatanByBasecamp } from "../../../services/user/sewaService";

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const PROMO_INTERVAL_MS = 6000;

// Ganti URL ini saat link unduhan aplikasi sudah tersedia.
const APP_DOWNLOAD_URL =
  "https://github.com/hafis46921-netizen/pendakian_mobile/releases/download/v1.0.4/app-release.apk";

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const resolveImage = (value) => {
  if (!value)
    return "https://images.unsplash.com/photo-1508873696983-2df5c92091c7?auto=format&fit=crop&w=800&q=80";
  if (/^https?:\/\//i.test(value)) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

const normalizePeralatan = (res) => {
  const grouped = res?.data?.data || [];
  const flat = [];
  if (Array.isArray(grouped)) {
    grouped.forEach((g) => {
      const cat = g.category || g.nama_kategori || "Lainnya";
      const items = g.items || [];
      items.forEach((it) => {
        flat.push({
          id: it.id,
          nama: it.nama_alat || it.nama || "Peralatan",
          kategori: cat,
          harga: Number(it.harga_sewa ?? it.harga ?? 0),
          stok: it.stok ?? it.stock ?? 0,
          gambar: it.foto || it.gambar || it.image || it.foto_utama,
        });
      });
    });
  }
  return flat;
};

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

const useRevealOnScroll = () => {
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
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
};

export default function Home() {
  const [gunungs, setGunungs] = useState([]);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);
  const [copiedCode, setCopiedCode] = useState("");
  const [gunungIndex, setGunungIndex] = useState(0);
  const [peralatanPreview, setPeralatanPreview] = useState([]);
  const [loadingPeralatan, setLoadingPeralatan] = useState(true);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false
  );

  const touchStartX = useRef(null);
  const copiedTimer = useRef(null);

  useRevealOnScroll();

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

  useEffect(() => {
    const fetchPeralatanPreview = async () => {
      if (!gunungs.length) {
        setPeralatanPreview([]);
        setLoadingPeralatan(false);
        return;
      }

      try {
        setLoadingPeralatan(true);

        const sourceGunungs = gunungs.slice(0, 6);
        const basecampResults = await Promise.allSettled(
          sourceGunungs.map((g) => getBasecampsByGunung(g.id))
        );

        const basecampSources = [];
        basecampResults.forEach((result, idx) => {
          if (result.status !== "fulfilled") return;
          const g = sourceGunungs[idx];
          const list = extractList(result.value);
          const arr = Array.isArray(list) ? list : [];
          arr.slice(0, 2).forEach((basecamp) => {
            if (basecamp?.id && g?.id) {
              basecampSources.push({
                gunungId: g.id,
                gunungNama: g?.nama || g?.nama_gunung || g?.name || "Gunung",
                basecampId: basecamp.id,
                basecampName:
                  basecamp?.nama || basecamp?.nama_basecamp || basecamp?.name || "Basecamp",
              });
            }
          });
        });

        if (!basecampSources.length) {
          setPeralatanPreview([]);
          return;
        }

        const unique = [];
        const seen = new Set();
        for (const src of basecampSources) {
          if (unique.length >= 4) break;
          try {
            const result = await getPeralatanByBasecamp(src.basecampId);
            const items = normalizePeralatan(result);
            for (const item of items) {
              const key = `${src.basecampId}-${item.id}`;
              if (seen.has(key)) continue;
              seen.add(key);
              unique.push({ ...item, ...src });
              if (unique.length >= 4) break;
            }
          } catch (err) {
            // lanjut ke basecamp berikutnya
          }
        }

        setPeralatanPreview(unique);
      } catch (err) {
        console.log("ERROR HOME PERALATAN:", err);
        setPeralatanPreview([]);
      } finally {
        setLoadingPeralatan(false);
      }
    };

    if (!loading) {
      fetchPeralatanPreview();
    }
  }, [gunungs, loading]);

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

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  const gunungPopuler = useMemo(() => gunungs.slice(0, 8), [gunungs]);

  const prevGunung = () => {
    if (gunungPopuler.length <= 1) return;
    setGunungIndex((prev) => (prev === 0 ? gunungPopuler.length - 1 : prev - 1));
  };
  const nextGunung = () => {
    if (gunungPopuler.length <= 1) return;
    setGunungIndex((prev) => (prev === gunungPopuler.length - 1 ? 0 : prev + 1));
  };

  const canPrevGunung = gunungPopuler.length > 1;
  const canNextGunung = gunungPopuler.length > 1;
  const gunungProgress = gunungPopuler.length
    ? ((gunungIndex + 1) / gunungPopuler.length) * 100
    : 0;

  useEffect(() => {
    if (gunungPopuler.length > 0 && gunungIndex >= gunungPopuler.length) {
      setGunungIndex(0);
    }
  }, [gunungIndex, gunungPopuler.length]);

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

  const scrollToCaraPesan = (event) => {
    event.preventDefault();
    const target = document.getElementById("cara-pemesanan");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const activePromoIndex = promos.length
    ? Math.min(currentPromoIndex, promos.length - 1)
    : 0;

  return (
    <UserLayout>
      {/* HERO */}
      <section className="relative isolate min-h-[92vh] overflow-hidden bg-[#244275] text-white">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-36 -top-28 h-[520px] w-[520px] rounded-full bg-[#1a325a]/70" />
          <div className="absolute -right-20 -top-16 h-[320px] w-[320px] rounded-full bg-[#1a325a]/60" />
          <div className="absolute -bottom-44 -right-24 h-[620px] w-[620px] rounded-full bg-[#1a325a]/70" />
          <div className="absolute left-[18%] top-[18%] h-40 w-40 rounded-full border border-white/10" />
          <div className="absolute bottom-[18%] right-[18%] h-56 w-56 rounded-full border border-[#f3e03b]/10" />
          <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.45)_1px,transparent_1px)] [background-size:72px_72px]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#18345f]/70 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-end px-6 pb-14 pt-36 sm:px-8 lg:px-10 lg:pb-20 lg:pt-40">
          <div className="max-w-3xl">
            <p
              className="hero-stagger mb-6 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.28em] text-[#f3e03b]"
              style={{ "--delay": "80ms" }}
            >
              <span className="h-px w-10 bg-[#f3e03b]/80" />
              Platform Pendakian Indonesia
            </p>

            <h1
              className="hero-stagger text-[2.6rem] font-black leading-[0.95] tracking-tight sm:text-6xl lg:text-[5.2rem]"
              style={{ "--delay": "180ms" }}
            >
              Temukan Gunungmu.
              <span className="mt-2 block text-[#f3e03b]">Mulai Petualanganmu.</span>
            </h1>

            <p
              className="hero-stagger mt-7 max-w-xl text-[15px] leading-relaxed text-slate-200/90 sm:text-lg"
              style={{ "--delay": "320ms" }}
            >
              Pesan tiket pendakian resmi, cek informasi gunung, dan kelola
              perjalananmu dalam satu tempat. Dari rencana sampai puncak,
              SummitGo menemani langkahmu.
            </p>

            <div
              className="hero-stagger mt-10 flex flex-wrap items-center gap-4"
              style={{ "--delay": "460ms" }}
            >
              <Link
                to="/gunung"
                className="group inline-flex items-center gap-3 rounded-full bg-[#f3e03b] px-7 py-3.5 text-sm font-extrabold tracking-wide text-[#1a325a] shadow-[0_12px_30px_-10px_rgba(243,224,59,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-yellow-300"
              >
                Jelajahi Gunung
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
              <a
                href="#cara-pemesanan"
                onClick={scrollToCaraPesan}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:border-white/60 hover:bg-white/10"
              >
                Cara Pesan
                <ArrowDown size={15} />
              </a>
            </div>
          </div>

          <div
            className="hero-stagger mt-14 grid max-w-3xl grid-cols-1 gap-4 border-t border-white/15 pt-7 sm:grid-cols-3 sm:gap-6"
            style={{ "--delay": "620ms" }}
          >
            {[
              {
                icon: Ticket,
                label: "Booking terintegrasi",
                desc: "Tiket resmi, satu alur.",
              },
              {
                icon: MapPinned,
                label: "Info gunung lengkap",
                desc: "Jalur, kuota, dan basecamp.",
              },
              {
                icon: ShieldCheck,
                label: "Pendakian lebih aman",
                desc: "Data pendaki tercatat rapi.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#f3e03b] ring-1 ring-white/15">
                    <Icon size={17} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.label}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hero-fade absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 md:block" style={{ "--delay": "900ms" }}>
          <div className="relative flex h-10 w-6 items-start justify-center rounded-full border border-white/35 p-1">
            <span className="scroll-hint-dot absolute left-1/2 top-2 h-1.5 w-1.5 rounded-full bg-[#f3e03b]" />
          </div>
        </div>
      </section>

      <div className="bg-[#f6f8fb] px-6 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl">
          {/* PROMO */}
          <section className="home-reveal">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
                  <span className="h-px w-8 bg-[#244275]/30" />
                  Penawaran
                </p>
                <h2 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">
                  Promo untuk pendakianmu
                </h2>
              </div>
            </div>

            {loading ? (
              <div className="min-h-[260px] animate-pulse rounded-3xl bg-slate-200/70 md:min-h-[340px]" />
            ) : promos.length === 0 ? (
              <div className="relative flex min-h-[260px] items-center overflow-hidden rounded-3xl shadow-[0_24px_60px_-28px_rgba(15,23,42,0.55)] md:min-h-[340px]">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url(https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1600&auto=format&fit=crop)",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/10" />
                <div className="relative z-10 w-full max-w-2xl p-6 text-white sm:p-9 md:p-12">
                  <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#f3e03b] px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#244275] shadow-sm">
                    <TicketPercent size={13} strokeWidth={2.5} /> Promo
                  </span>
                  <h3 className="text-2xl font-black leading-tight tracking-tight text-[#f3e03b] drop-shadow md:text-4xl">
                    Promo Spesial SummitGo
                  </h3>
                  <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-200 md:text-sm">
                    Pantau terus halaman ini untuk informasi promo dan penawaran
                    menarik dari SummitGo.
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
                className="group relative overflow-hidden rounded-3xl shadow-[0_24px_60px_-28px_rgba(15,23,42,0.55)] outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-[#244275]"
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
                        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/10" />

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

                            <h3 className="text-2xl font-black leading-tight tracking-tight text-[#f3e03b] drop-shadow md:text-4xl">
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

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center gap-1.5 bg-gradient-to-t from-slate-950/80 to-transparent px-5 pb-4 pt-10 md:px-8">
                      {promos.map((promo, index) => (
                        <button
                          key={promo.id ?? index}
                          type="button"
                          onClick={() => setCurrentPromoIndex(index)}
                          aria-label={`Tampilkan promo ${index + 1}`}
                          aria-current={index === activePromoIndex}
                          className="pointer-events-auto h-1 flex-1 overflow-hidden rounded-full bg-white/30 transition-colors hover:bg-white/50"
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
          </section>
        </div>
      </div>

      <div className="bg-[#244275] px-6 py-14 text-white sm:py-16">
        <div className="mx-auto max-w-6xl">
          {/* GUNUNG POPULER */}
          <section className="home-reveal">
            <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#dbe8ff]/80">
                  <span className="h-px w-8 bg-[#f3e03b]/70" />
                  Destinasi
                </p>
                <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                  Gunung yang layak
                  <span className="block text-[#f3e03b]">masuk rencanamu.</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-200/90 sm:text-[15px]">
                  Dari jalur ramah pemula sampai puncak yang menantang. Pilih
                  tujuan, cek detailnya, lalu berangkat dengan lebih siap.
                </p>
              </div>

              {gunungPopuler.length > 1 ? (
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={prevGunung}
                    disabled={!canPrevGunung}
                    aria-label="Gunung sebelumnya"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-sm backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white hover:text-[#244275] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:bg-white/10 disabled:hover:text-white"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={nextGunung}
                    disabled={!canNextGunung}
                    aria-label="Gunung selanjutnya"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-sm backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white hover:text-[#244275] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:bg-white/10 disabled:hover:text-white"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              ) : null}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-white/10 bg-white/10 p-10 text-slate-200 shadow-sm backdrop-blur-sm">
                Memuat data gunung...
              </div>
            ) : gunungPopuler.length > 0 ? (
              <>
                <div className="relative mx-auto max-w-5xl overflow-x-clip px-1 sm:px-8">
                  <div className="relative flex min-h-[420px] items-center justify-center sm:min-h-[460px]">
                    {gunungPopuler.map((gunung, idx) => {
                      const total = gunungPopuler.length;
                      let diff = idx - gunungIndex;
                      if (diff > total / 2) diff -= total;
                      if (diff < -total / 2) diff += total;

                      const isActive = diff === 0;
                      const isPrev = diff === -1;
                      const isNext = diff === 1;
                      const isVisible = isActive || isPrev || isNext;

                      const sideOffset = isMobile ? "38%" : "62%";
                      const sideScale = isMobile ? "0.8" : "0.84";
                      const sideRotate = isMobile ? "3deg" : "4deg";

                      let transform = "translateX(0px) scale(0.72)";
                      let zIndex = 0;
                      let opacity = 0;
                      let filter = "blur(2px)";
                      let pointer = "none";

                      if (isActive) {
                        transform = "translateX(0px) scale(1) rotate(0deg)";
                        zIndex = 30;
                        opacity = 1;
                        filter = "none";
                        pointer = "auto";
                      } else if (isPrev) {
                        transform = `translateX(-${sideOffset}) scale(${sideScale}) rotate(-${sideRotate})`;
                        zIndex = 20;
                        opacity = isMobile ? 0.45 : 0.72;
                        filter = "saturate(0.7) brightness(0.96)";
                        pointer = "auto";
                      } else if (isNext) {
                        transform = `translateX(${sideOffset}) scale(${sideScale}) rotate(${sideRotate})`;
                        zIndex = 20;
                        opacity = isMobile ? 0.45 : 0.72;
                        filter = "saturate(0.7) brightness(0.96)";
                        pointer = "auto";
                      }

                      return (
                        <div
                          key={gunung.id}
                          className="absolute w-[280px] max-w-[76vw] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[330px]"
                          style={{
                            transform,
                            zIndex,
                            opacity: isVisible ? opacity : 0,
                            filter,
                            pointerEvents: pointer,
                          }}
                          onClick={() => {
                            if (isPrev) prevGunung();
                            if (isNext) nextGunung();
                          }}
                          onKeyDown={(e) => {
                            if ((isPrev || isNext) && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              if (isPrev) prevGunung();
                              if (isNext) nextGunung();
                            }
                          }}
                          role={isPrev || isNext ? "button" : undefined}
                          tabIndex={isPrev || isNext ? 0 : -1}
                          aria-label={isPrev ? `Lihat ${gunung.nama}` : isNext ? `Lihat ${gunung.nama}` : undefined}
                        >
                          <div className={isActive ? "" : "cursor-pointer select-none"}>
                            <div className={isActive ? "" : "pointer-events-none"}>
                              <CardGunung gunung={gunung} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mx-auto mt-6 flex max-w-3xl items-center gap-4 px-1">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#f3e03b] transition-[width] duration-500 ease-out"
                      style={{ width: `${gunungProgress}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums tracking-[0.18em] text-slate-200/80">
                    {String(gunungIndex + 1).padStart(2, "0")}
                    <span className="mx-1 text-white/30">/</span>
                    {String(gunungPopuler.length).padStart(2, "0")}
                  </span>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/10 p-10 text-slate-200 shadow-sm backdrop-blur-sm">
                Belum ada data gunung yang tersedia.
              </div>
            )}

            <div className="mt-8">
              <Link
                to="/gunung"
                className="group inline-flex items-center gap-2 text-sm font-bold text-[#f3e03b] transition-colors hover:text-white"
              >
                Lihat semua gunung
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </div>
          </section>
        </div>
      </div>

      <div className="bg-[#f6f8fb] px-6 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl">
          {/* PERLENGKAPAN PREVIEW */}
          <section className="home-reveal">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
                  <span className="h-px w-8 bg-[#244275]/30" />
                  Perlengkapan
                </p>
                <h2 className="text-3xl font-black tracking-tight text-[#1a325a] sm:text-4xl">
                  Siapkan gear,
                  <span className="block text-[#244275]">fokus ke pendakiannya.</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  Lihat perlengkapan yang tersedia di basecamp. Pilih item, lalu lanjut ke basecamp untuk pemesanan.
                </p>
              </div>
              <Link
                to="/gunung"
                className="group inline-flex items-center gap-2 self-start text-sm font-bold text-[#244275] transition-colors hover:text-[#1a325a] sm:self-auto"
              >
                Jelajahi basecamp
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </div>

            {loadingPeralatan ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="aspect-[4/3] animate-pulse bg-slate-200" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : peralatanPreview.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {peralatanPreview.map((item) => (
                  <Link
                    key={`${item.basecampId}-${item.id}`}
                    to={`/gunung/${item.gunungId}/basecamp/${item.basecampId}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      <img
                        src={resolveImage(item.gambar)}
                        alt={item.nama}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        loading="lazy"
                      />
                      <div className="absolute left-3 top-3">
                        <span className="inline-flex rounded-full bg-white/92 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#244275] shadow-sm backdrop-blur-sm">
                          {item.kategori || "Peralatan"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        {item.basecampName}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-sm font-extrabold tracking-tight text-[#1a325a] sm:text-[15px]">
                        {item.nama}
                      </h3>
                      <p className="mt-2 text-sm font-bold text-[#244275]">
                        {formatRupiah(item.harga)}
                        <span className="ml-1 text-[11px] font-medium text-slate-500">/ hari</span>
                      </p>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                        <span className={`text-[11px] font-medium ${Number(item.stok) > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                          {Number(item.stok) > 0 ? `Stok ${item.stok}` : "Cek ketersediaan"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#244275]">
                          Lihat
                          <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#244275]/[0.06] text-[#244275]">
                  <Backpack size={22} />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#1a325a]">Perlengkapan belum tersedia untuk ditampilkan</p>
                <p className="mt-1 text-sm text-slate-500">Jelajahi gunung dan pilih basecamp untuk melihat perlengkapan.</p>
                <Link
                  to="/gunung"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#244275] hover:underline"
                >
                  Lihat gunung <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="bg-[#244275] px-6 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl">
          {/* DOWNLOAD APLIKASI */}
          <section className="home-reveal">
            <div className="relative overflow-hidden rounded-[1.5rem] bg-[#162f57] text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.6)]">
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#f3e03b]/10 blur-3xl" />
                <div className="absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
              </div>

              <div className="relative grid items-center gap-6 px-5 py-7 sm:px-8 sm:py-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:px-10 lg:py-9">
                <div className="max-w-xl">
                  <p className="mb-3 inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-[#f3e03b]">
                    <span className="h-px w-7 bg-[#f3e03b]/70" />
                    Aplikasi SummitGo
                  </p>
                  <h2 className="text-2xl font-black leading-[1.1] tracking-tight sm:text-3xl">
                    Rencana pendakian,
                    <span className="block text-[#f3e03b]">dalam genggaman.</span>
                  </h2>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-200/90">
                    Akses SummitGo lebih cepat lewat aplikasi. Cek gunung, simpan e-tiket,
                    dan kelola perjalananmu langsung dari ponsel.
                  </p>

                  <div className="mt-5 space-y-3">
                    {[
                      {
                        icon: Ticket,
                        title: "E-tiket & booking praktis",
                        desc: "Pesan dan simpan tiket langsung dari ponsel.",
                      },
                      {
                        icon: Mountain,
                        title: "Info gunung siap dibuka",
                        desc: "Cek jalur, basecamp, dan detail pendakian cepat.",
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.title} className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#f3e03b] ring-1 ring-white/10">
                            <Icon size={15} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">{item.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6">
                    <a
                      href={APP_DOWNLOAD_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2.5 rounded-xl bg-[#f3e03b] px-4 py-2.5 text-[#1a325a] shadow-[0_10px_24px_-10px_rgba(243,224,59,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-yellow-300"
                    >
                      <Download size={18} className="shrink-0" />
                      <span className="text-left leading-none">
                        <span className="block text-[9px] font-bold uppercase tracking-[0.16em] opacity-70">
                          Download
                        </span>
                        <span className="mt-0.5 block text-[13px] font-extrabold tracking-wide">
                          APK Android
                        </span>
                      </span>
                    </a>
                  </div>

                  <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
                    *Tautan unduhan dapat diperbarui sesuai rilis aplikasi.
                  </p>
                </div>

                <div className="relative mx-auto hidden w-full max-w-[280px] sm:block lg:max-w-[320px]">
                  <div className="float-soft relative mx-auto w-[220px] sm:w-[240px]">
                    <div className="rounded-[2rem] border border-white/15 bg-[#0f1f3a] p-2.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/10">
                      <div className="relative overflow-hidden rounded-[1.6rem] bg-[#f6f8fb]">
                        <div className="bg-[#244275] px-4 pb-6 pt-4 text-white">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-[8px] font-bold uppercase tracking-[0.22em] text-blue-200">
                                SummitGo
                              </p>
                              <p className="mt-1 text-base font-black tracking-tight">
                                Halo, Pendaki
                              </p>
                            </div>
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
                              <Mountain size={14} className="text-[#f3e03b]" />
                            </div>
                          </div>
                          <div className="mt-4 rounded-xl bg-white/10 p-2.5 ring-1 ring-white/10 backdrop-blur-sm">
                            <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-blue-200">
                              Pendakian berikutnya
                            </p>
                            <p className="mt-1 text-[13px] font-bold text-white">Gunung Merbabu</p>
                            <div className="mt-2 flex items-center gap-2 text-[9px] text-blue-100">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f3e03b] px-2 py-0.5 font-bold text-[#1a325a]">
                                <Ticket size={9} /> E-Tiket aktif
                              </span>
                              <span>Via Selo</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2.5 px-3.5 pb-4 pt-3">
                          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                            Menu cepat
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { icon: Ticket, label: "Pesan Tiket", tone: "bg-[#244275] text-white" },
                              { icon: MapPinned, label: "Jelajah Gunung", tone: "bg-[#f3e03b]/20 text-[#244275]" },
                              { icon: ShieldCheck, label: "E-Tiket", tone: "bg-emerald-50 text-emerald-700" },
                              { icon: Compass, label: "Rute & Info", tone: "bg-slate-100 text-slate-700" },
                            ].map((m) => {
                              const Icon = m.icon;
                              return (
                                <div
                                  key={m.label}
                                  className="rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-sm"
                                >
                                  <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${m.tone}`}>
                                    <Icon size={13} />
                                  </div>
                                  <p className="mt-1.5 text-[10px] font-semibold leading-tight text-slate-700">
                                    {m.label}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="bg-[#f6f8fb] px-6 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl">
          {/* CARA PEMESANAN */}
          <section id="cara-pemesanan" className="home-reveal scroll-mt-28">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-2 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
                <span className="h-px w-8 bg-[#244275]/30" />
                Cara Pesan
                <span className="h-px w-8 bg-[#244275]/30" />
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#1a325a] sm:text-4xl">
                Empat langkah sampai gerbang pendakian.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                Prosesnya dibuat sederhana, supaya kamu bisa fokus menyiapkan pendakian, bukan urusan administrasi.
              </p>
            </div>

            <div className="relative mt-12">
              <div className="pointer-events-none absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent md:block" />
              <div className="grid gap-8 md:grid-cols-4 md:gap-6">
                {[
                  {
                    step: "01",
                    title: "Daftar & masuk",
                    desc: "Buat akun SummitGo atau masuk dengan akun yang sudah terdaftar.",
                  },
                  {
                    step: "02",
                    title: "Pilih gunung & jalur",
                    desc: "Cari tujuan pendakian, cek kuota, lalu tentukan basecamp dan jalur.",
                  },
                  {
                    step: "03",
                    title: "Isi data pendaki",
                    desc: "Lengkapi tanggal dan data pemesanan sesuai jumlah pendaki.",
                  },
                  {
                    step: "04",
                    title: "Bayar & dapat e-tiket",
                    desc: "Selesaikan pembayaran dan simpan e-tiket resmi untuk check-in.",
                  },
                ].map((item, index) => (
                  <div
                    key={item.step}
                    className="home-reveal relative"
                    style={{ "--reveal-delay": `${index * 90}ms` }}
                  >
                    <div className="flex items-start gap-4 md:flex-col md:items-start">
                      <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#244275] text-sm font-black tracking-[0.12em] text-[#f3e03b] shadow-[0_10px_24px_-10px_rgba(36,66,117,0.7)] ring-4 ring-[#f6f8fb]">
                        {item.step}
                      </div>
                      <div className="pt-1 md:pt-2">
                        <h3 className="text-base font-extrabold tracking-tight text-[#1a325a]">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 flex justify-center">
              <Link
                to="/gunung"
                className="group inline-flex items-center gap-2 rounded-full bg-[#244275] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#1a325a]"
              >
                Mulai rencanakan pendakian
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </UserLayout>
  );
}
