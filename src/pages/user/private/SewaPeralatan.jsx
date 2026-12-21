import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Package,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import { getPeralatanByBasecamp } from "../../../services/user/sewaService";
import { payBooking } from "../../../services/user/tiketService";
import { validatePromo } from "../../../services/user/promoService";
import {
  getRecommendations,
  logRecommendationEvent,
} from "../../../services/user/recommendationService";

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

const useRevealOnScroll = (deps = []) => {
  useEffect(() => {
    const nodes = document.querySelectorAll(".home-reveal");
    if (!nodes.length) return undefined;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

export default function SewaPeralatan() {
  const navigate = useNavigate();
  const location = useLocation();
  const bookingContext = location.state?.fromBooking ? location.state : null;
  const bookingId = bookingContext?.bookingId || "";
  const bookingCode = bookingContext?.bookingCode || "";
  const bookingBasecampName = bookingContext?.basecampName || "";
  const bookingBasecampId = bookingContext?.basecampId || "";
  const totalTiket = Number(bookingContext?.totalTiket || 0);

  const [alatList, setAlatList] = useState([]);
  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [selected, setSelected] = useState({});
  const [loadingAlat, setLoadingAlat] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [recommended, setRecommended] = useState([]);
  const [loadingRecommended, setLoadingRecommended] = useState(false);
  const [kodePromo, setKodePromo] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoChecking, setPromoChecking] = useState(false);
  const [promoError, setPromoError] = useState("");

  const loadAlat = useCallback(async () => {
    if (!bookingBasecampId) {
      setLoadingAlat(false);
      setAlatList([]);
      return;
    }
    try {
      setLoadingAlat(true);
      setError("");
      const res = await getPeralatanByBasecamp(bookingBasecampId);
      const grouped = res?.data?.data || [];
      // flatten grouped [{category, items}]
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
      setAlatList(flat);
    } catch (err) {
      console.log("ERROR GET PERALATAN:", err.response?.data || err);
      setError("Gagal memuat daftar peralatan.");
      setAlatList([]);
    } finally {
      setLoadingAlat(false);
    }
  }, [bookingBasecampId]);

  useEffect(() => {
    loadAlat();
  }, [loadAlat]);

  useEffect(() => {
    const fetchRecommended = async () => {
      if (!bookingBasecampId) return;
      try {
        setLoadingRecommended(true);
        const res = await getRecommendations({ basecampId: bookingBasecampId });
        const list = res?.data?.data?.equipments || [];
        setRecommended(Array.isArray(list) ? list.slice(0, 4) : []);
      } catch (err) {
        console.log("ERROR RECOMMENDED EQUIPMENT:", err.response?.data || err);
        setRecommended([]);
      } finally {
        setLoadingRecommended(false);
      }
    };

    fetchRecommended();
  }, [bookingBasecampId]);

  const kategoriList = useMemo(() => {
    const fromData = Array.from(new Set(alatList.map((a) => a.kategori).filter(Boolean)));
    return ["Semua", ...fromData];
  }, [alatList]);

  const alatFiltered = useMemo(() => {
    if (kategoriAktif === "Semua") return alatList;
    return alatList.filter((item) => item.kategori === kategoriAktif);
  }, [alatList, kategoriAktif]);

  const getMaxQty = (alat) => {
    const stok = Number(alat.stok);
    return Number.isFinite(stok) && stok > 0 ? stok : 999;
  };

  const selectedItems = useMemo(() => {
    return alatList
      .filter((alat) => Number(selected[alat.id] || 0) > 0)
      .map((alat) => {
        const hargaItem = Number(alat.harga || 0);
        const jumlah = Number(selected[alat.id] || 0);
        return { id: alat.id, nama: alat.nama, harga: hargaItem, jumlah, subtotal: hargaItem * jumlah };
      });
  }, [alatList, selected]);

  const totalSewa = useMemo(
    () => selectedItems.reduce((acc, item) => acc + item.subtotal, 0),
    [selectedItems]
  );
  const subtotalPembayaran = totalTiket + totalSewa;
  const diskonPromo = useMemo(() => {
    if (!appliedPromo) return 0;
    const nilai = Math.max(0, Number(appliedPromo.nilai_potongan || 0));
    const jenis = String(appliedPromo.jenis_potongan || "").toLowerCase();
    const raw = jenis === "persen"
      ? Math.floor(subtotalPembayaran * Math.min(nilai, 100) / 100)
      : nilai;
    return Math.min(Math.max(0, raw), subtotalPembayaran);
  }, [appliedPromo, subtotalPembayaran]);
  const grandTotal = Math.max(0, subtotalPembayaran - diskonPromo);

  useRevealOnScroll([loadingAlat, error, alatFiltered.length, recommended.length, selectedItems.length]);

  const handleUbahJumlah = (alat, delta) => {
    const maxQty = getMaxQty(alat);
    setSelected((prev) => {
      const current = Number(prev[alat.id] || 0);
      const next = Math.min(Math.max(0, current + delta), maxQty);
      const updated = { ...prev };
      if (next <= 0) delete updated[alat.id];
      else updated[alat.id] = next;
      return updated;
    });
  };

  const handleBatalPilih = (idAlat) => {
    setSelected((prev) => {
      const updated = { ...prev };
      delete updated[idAlat];
      return updated;
    });
  };

  const handleApplyPromo = async () => {
    const kode = kodePromo.trim().toUpperCase();
    if (!kode) {
      setAppliedPromo(null);
      setPromoError("Masukkan kode promo terlebih dahulu.");
      return;
    }

    try {
      setPromoChecking(true);
      setPromoError("");
      const res = await validatePromo({ kode_promo: kode, subtotal: subtotalPembayaran });
      const promo = res?.data?.data?.promo;
      if (!promo) throw new Error("Promo tidak valid.");
      setAppliedPromo(promo);
      setKodePromo(promo.kode_promo || kode);
    } catch (err) {
      console.log("ERROR VALIDATE PROMO:", err.response?.data || err);
      setAppliedPromo(null);
      setPromoError(err.response?.data?.message || "Kode promo tidak valid.");
    } finally {
      setPromoChecking(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoError("");
    setKodePromo("");
  };

  const handleCheckout = async () => {
    if (!bookingId) {
      setPaymentError("Data booking tidak ditemukan. Silakan mulai dari pemesanan tiket.");
      return;
    }
    setCheckoutLoading(true);
    setPaymentError("");
    try {
      const payload = selectedItems.length > 0
        ? { items: selectedItems.map((i) => ({ peralatan_id: i.id, jumlah: i.jumlah })) }
        : {};
      if (appliedPromo?.kode_promo) {
        payload.kode_promo = appliedPromo.kode_promo;
      }
      const res = await payBooking(bookingId, payload);
      const redirectUrl = res?.data?.redirect_url || res?.data?.data?.redirect_url;
      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }
      setPaymentError("Server tidak mengembalikan tautan pembayaran. Silakan coba lagi.");
    } catch (err) {
      console.log("ERROR PAY BOOKING:", err.response?.data || err);
      setPaymentError(err.response?.data?.message || "Gagal memproses pembayaran. Silakan coba lagi.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const steps = [
    {
      id: "pilih",
      title: "Pilih peralatan",
      desc: "Opsional, pilih alat yang kamu butuhkan.",
      icon: Package,
      done: selectedItems.length > 0,
      active: selectedItems.length === 0,
    },
    {
      id: "promo",
      title: "Cek ringkasan & promo",
      desc: "Pastikan total dan kode promo sudah benar.",
      icon: Tag,
      done: !!appliedPromo,
      active: selectedItems.length > 0 && !appliedPromo,
    },
    {
      id: "bayar",
      title: "Bayar via Midtrans",
      desc: "Selesaikan pembayaran tiket + sewa.",
      icon: CreditCard,
      done: false,
      active: true,
    },
  ];

  const renderStepper = () => (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-20px_rgba(15,23,42,0.3)]">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Alur Sewa</p>
      <h3 className="mt-2 text-base font-black tracking-tight text-[#1a325a]">Langkah pembayaran</h3>
      <div className="mt-5 space-y-0">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isLast = index === steps.length - 1;
          return (
            <div key={step.id} className="grid grid-cols-[36px_1fr] gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                    step.done
                      ? "border-emerald-200 bg-emerald-500 text-white"
                      : step.active
                      ? "border-[#244275] bg-[#244275] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  {step.done ? <Check size={14} strokeWidth={2.5} /> : <Icon size={14} />}
                </div>
                {!isLast ? (
                  <div className={`my-1 min-h-[24px] w-px flex-1 ${step.done ? "bg-emerald-300" : "bg-slate-200"}`} />
                ) : null}
              </div>
              <div className={`${isLast ? "pb-0" : "pb-4"} pt-1`}>
                <p className={`text-sm font-bold ${step.done ? "text-emerald-700" : step.active ? "text-[#1a325a]" : "text-slate-500"}`}>
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <UserPrivateLayout>
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="home-reveal mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
                <span className="h-px w-8 bg-[#244275]/30" />
                Sewa Peralatan
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">
                  Lengkapi perlengkapanmu
                </h1>
                <span className="inline-flex rounded-full bg-[#f3e03b]/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#244275]">
                  Opsional
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pilih peralatan yang kamu butuhkan, lalu bayar tiket + sewa sekaligus lewat Midtrans.
              </p>
            </div>

            {bookingBasecampId && (
              <button
                type="button"
                onClick={loadAlat}
                disabled={loadingAlat}
                className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#244275] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-50 disabled:opacity-60 sm:self-auto"
              >
                <RefreshCw size={16} className={loadingAlat ? "animate-spin" : ""} />
                Muat Ulang
              </button>
            )}
          </div>

          {!bookingContext || !bookingId ? (
            <div className="home-reveal rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#244275]/[0.06] text-[#244275]">
                <Package size={24} />
              </div>
              <h2 className="mt-4 text-lg font-extrabold tracking-tight text-[#1a325a]">Mulai dari pemesanan tiket</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Sewa peralatan dilakukan bersama pemesanan tiket. Silakan pilih gunung dan basecamp terlebih dahulu.
              </p>
              <button
                onClick={() => navigate("/gunung")}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#244275] px-6 py-3 text-sm font-bold text-white transition-all hover:bg-[#1a325a]"
              >
                Lihat Daftar Gunung
                <ArrowLeft size={15} className="rotate-180" />
              </button>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
              <div className="space-y-6">
                <div className="home-reveal rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3.5 text-sm text-slate-700">
                  <p className="font-bold text-[#244275]">Booking: {bookingCode || bookingId}</p>
                  <p className="mt-1 text-slate-600">
                    {bookingBasecampName ? `Basecamp ${bookingBasecampName}. ` : ""}
                    Penyewaan opsional — kamu bisa langsung bayar tanpa memilih alat.
                  </p>
                </div>

                {(loadingRecommended || recommended.length > 0) && (
                  <div className="home-reveal rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#244275]/[0.07] text-[#244275]">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold tracking-tight text-[#1a325a]">Disarankan untukmu</h2>
                        <p className="text-xs text-slate-500">Rekomendasi berdasarkan basecamp & kebutuhan.</p>
                      </div>
                    </div>
                    {loadingRecommended ? (
                      <p className="text-sm text-slate-500">Memuat rekomendasi...</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {recommended.map((item) => {
                          const matched = alatList.find((a) => String(a.id) === String(item.id));
                          const qty = Number(selected[item.id] || 0);
                          const stokNum = Number(matched?.stok ?? item.stok ?? 0);
                          const habis = Number.isFinite(stokNum) && stokNum <= 0;
                          const gambar = resolveImage(
                            matched?.gambar || item.gambar || item.foto || item.image || item.foto_utama
                          );
                          return (
                            <div key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/50">
                              <div className="h-32 overflow-hidden bg-slate-100">
                                <img
                                  src={gambar}
                                  alt={item.nama_alat || "Peralatan"}
                                  className="h-full w-full object-cover"
                                  loading="lazy"
                                />
                              </div>
                              <div className="p-4">
                                <p className="truncate text-sm font-bold text-[#1a325a]">{item.nama_alat}</p>
                                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">{item.kategori || "Peralatan"}</p>
                                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">{item.reason}</p>
                                <div className="mt-3 flex items-center justify-between gap-2">
                                  <span className="text-sm font-bold text-[#244275]">
                                    Rp {Number(item.harga_sewa || 0).toLocaleString("id-ID")}
                                  </span>
                                  {matched ? (
                                    qty > 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => handleBatalPilih(matched.id)}
                                        className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                                      >
                                        Hapus
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          logRecommendationEvent({
                                            event_type: "click",
                                            target_type: "equipment",
                                            target_id: item.id,
                                            metadata: { source_page: "sewa-peralatan", basecamp_id: bookingBasecampId },
                                          }).catch(() => {});
                                          handleUbahJumlah(matched, 1);
                                        }}
                                        disabled={habis}
                                        className="rounded-lg bg-[#244275] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a325a] disabled:opacity-50"
                                      >
                                        {habis ? "Habis" : "Tambah"}
                                      </button>
                                    )
                                  ) : (
                                    <span className="text-xs text-slate-400">Stok: {item.stok ?? 0}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className="home-reveal rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Katalog peralatan</h2>
                      <p className="mt-1 text-sm text-slate-500">Pilih perlengkapan yang ingin disewa.</p>
                    </div>
                    <span className="text-xs font-medium text-slate-400">{alatFiltered.length} item</span>
                  </div>

                  <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                    {kategoriList.map((kat) => (
                      <button
                        key={kat}
                        onClick={() => setKategoriAktif(kat)}
                        className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                          kategoriAktif === kat
                            ? "bg-[#244275] text-white shadow-sm"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {kat}
                      </button>
                    ))}
                  </div>

                  <div className="mt-5">
                    {loadingAlat ? (
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                            <div className="h-44 animate-pulse bg-slate-200" />
                            <div className="space-y-3 p-4">
                              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
                              <div className="h-9 w-full animate-pulse rounded-xl bg-slate-100" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : error ? (
                      <div className="rounded-2xl border border-red-100 bg-red-50/50 p-10 text-center text-sm font-medium text-red-600">
                        {error}
                      </div>
                    ) : alatFiltered.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center">
                        <p className="text-sm font-semibold text-[#1a325a]">Belum ada peralatan tersedia</p>
                        <p className="mt-1 text-sm text-slate-500">Coba kategori lain atau muat ulang.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {alatFiltered.map((alat) => {
                          const qty = Number(selected[alat.id] || 0);
                          const stokNum = Number(alat.stok);
                          const maxQty = getMaxQty(alat);
                          const habis = Number.isFinite(stokNum) && stokNum <= 0;
                          return (
                            <div
                              key={alat.id}
                              className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_35px_-20px_rgba(15,23,42,0.35)] ${
                                qty > 0 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"
                              }`}
                            >
                              <div className="relative h-44 overflow-hidden bg-slate-100">
                                <img
                                  src={resolveImage(alat.gambar)}
                                  alt={alat.nama}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                  loading="lazy"
                                />
                                <span className="absolute right-2 top-2 rounded-full bg-white/92 px-2.5 py-1 text-[10px] font-bold text-slate-600 shadow-sm backdrop-blur-sm">
                                  Stok: {alat.stok}
                                </span>
                                {qty > 0 && (
                                  <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                                    {qty} dipilih
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-1 flex-col p-4">
                                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{alat.kategori}</p>
                                <h3 className="mt-1 text-base font-extrabold tracking-tight text-[#1a325a]">{alat.nama}</h3>
                                <p className="mt-2 text-sm font-bold text-[#244275]">
                                  Rp {Number(alat.harga).toLocaleString("id-ID")}
                                  <span className="ml-1 text-[11px] font-medium text-slate-500">/ hari</span>
                                </p>

                                <div className="mt-auto pt-4">
                                  <div className="mb-3 flex items-center justify-between gap-3">
                                    <span className="text-xs font-semibold text-slate-500">Jumlah</span>
                                    <div className="inline-flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                                      <button
                                        type="button"
                                        onClick={() => handleUbahJumlah(alat, -1)}
                                        disabled={qty <= 0}
                                        className="px-3 py-1.5 text-sm font-bold text-slate-600 transition hover:bg-slate-200 disabled:opacity-40"
                                      >
                                        -
                                      </button>
                                      <span className="min-w-10 bg-white px-2 py-1.5 text-center text-sm font-bold text-slate-800">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleUbahJumlah(alat, 1)}
                                        disabled={habis || qty >= maxQty}
                                        className="px-3 py-1.5 text-sm font-bold text-slate-600 transition hover:bg-slate-200 disabled:opacity-40"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>

                                  {qty > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => handleBatalPilih(alat.id)}
                                      className="w-full rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                                    >
                                      Hapus dari Pilihan
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleUbahJumlah(alat, 1)}
                                      disabled={habis}
                                      className="w-full rounded-xl bg-[#244275] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a325a] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                      {habis ? "Stok Habis" : "Tambah ke Pilihan"}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <aside className="space-y-5 lg:sticky lg:top-6">
                <div className="home-reveal rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-20px_rgba(15,23,42,0.3)] sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275] ring-1 ring-[#244275]/10">
                      <ShoppingBag size={18} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Ringkasan</p>
                      <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Pembayaran</h2>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-3 text-slate-600">
                      <span>Total tiket</span>
                      <span className="font-semibold text-[#1a325a]">Rp {totalTiket.toLocaleString("id-ID")}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-slate-600">
                      <span>Total sewa alat</span>
                      <span className="font-semibold text-[#1a325a]">Rp {totalSewa.toLocaleString("id-ID")}</span>
                    </div>
                    {appliedPromo && diskonPromo > 0 && (
                      <div className="flex items-center justify-between gap-3 text-emerald-700">
                        <span>Potongan promo</span>
                        <span className="font-semibold">- Rp {diskonPromo.toLocaleString("id-ID")}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-slate-700">Grand total</span>
                        <span className="text-xl font-black tracking-tight text-[#244275]">
                          Rp {grandTotal.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      Kode Promo
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={kodePromo}
                          onChange={(e) => {
                            setKodePromo(e.target.value.toUpperCase());
                            setPromoError("");
                          }}
                          placeholder="Masukkan kode promo"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
                        />
                      </div>
                      {appliedPromo ? (
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Hapus
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          disabled={promoChecking}
                          className="rounded-xl bg-[#244275] px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a325a] disabled:opacity-60"
                        >
                          {promoChecking ? "..." : "Terapkan"}
                        </button>
                      )}
                    </div>
                    {appliedPromo && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        Promo {appliedPromo.kode_promo} berhasil diterapkan.
                      </p>
                    )}
                    {promoError && <p className="mt-2 text-xs text-red-600">{promoError}</p>}
                  </div>

                  {selectedItems.length > 0 && (
                    <div className="mt-5">
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        Peralatan dipilih ({selectedItems.length})
                      </p>
                      <div className="space-y-2">
                        {selectedItems.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-700">{item.nama}</p>
                              <p className="text-[11px] text-slate-500">{item.jumlah} × Rp {item.harga.toLocaleString("id-ID")}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleBatalPilih(item.id)}
                              className="shrink-0 text-[11px] font-bold text-red-600 hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {paymentError && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                      {paymentError}
                    </div>
                  )}

                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={checkoutLoading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-green-700 disabled:opacity-60 disabled:hover:translate-y-0"
                    >
                      <CheckCircle2 size={16} />
                      {checkoutLoading ? "Memproses..." : "Bayar Sekarang"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/riwayat")}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                    >
                      Bayar Nanti
                    </button>
                  </div>
                </div>

                {renderStepper()}
              </aside>
            </div>
          )}
        </div>
      </div>
    </UserPrivateLayout>
  );
}
