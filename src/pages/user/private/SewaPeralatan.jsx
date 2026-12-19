import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ShoppingBag, Sparkles, RefreshCw, Tag } from "lucide-react";
import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import { getPeralatanByBasecamp } from "../../../services/user/sewaService";
import { payBooking } from "../../../services/user/tiketService";
import { validatePromo } from "../../../services/user/promoService";
import {
  getRecommendations,
  logRecommendationEvent,
} from "../../../services/user/recommendationService";

const resolveImage = (value) => {
  if (!value) return "https://images.unsplash.com/photo-1508873696983-2df5c92091c7?auto=format&fit=crop&w=500&q=80";
  if (/^https?:\/\//i.test(value)) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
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
        const harga = Number(alat.harga || 0);
        const jumlah = Number(selected[alat.id] || 0);
        return { id: alat.id, nama: alat.nama, harga, jumlah, subtotal: harga * jumlah };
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

  const handleBatalPilih = (id) => {
    setSelected((prev) => {
      const updated = { ...prev };
      delete updated[id];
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

  return (
    <UserPrivateLayout>
      <div className="min-h-screen bg-gray-50 pb-16 relative -mx-4 -my-6 px-4 sm:px-6 lg:px-8 pt-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#244275]">Sewa Peralatan</h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#f3e03b]/30 text-[#244275] px-2.5 py-1 rounded-full">
                  Opsional
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-1">
                Pilih peralatan (opsional), lalu bayar tiket + sewa sekaligus lewat Midtrans.
              </p>
            </div>

            {bookingBasecampId && (
              <button
                type="button"
                onClick={loadAlat}
                disabled={loadingAlat}
                className="inline-flex items-center justify-center gap-2 bg-white border border-slate-200 text-[#244275] px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 disabled:opacity-60 w-fit"
              >
                <RefreshCw size={16} className={loadingAlat ? "animate-spin" : ""} />
                Muat Ulang
              </button>
            )}
          </div>

          {!bookingContext || !bookingId ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
              <p className="text-slate-600 mb-4">
                Sewa peralatan dilakukan bersama pemesanan tiket. Silakan mulai dari halaman pemesanan tiket basecamp.
              </p>
              <button
                onClick={() => navigate("/gunung")}
                className="bg-[#244275] text-white px-6 py-3 rounded-xl font-bold"
              >
                Lihat Daftar Gunung
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-slate-700">
                <p className="font-bold text-[#244275]">Booking: {bookingCode || bookingId}</p>
                <p className="mt-1 text-slate-600">
                  {bookingBasecampName ? `Basecamp ${bookingBasecampName}. ` : ""}
                  Penyewaan opsional — bisa langsung bayar tanpa memilih alat.
                </p>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-8">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-[#244275] flex items-center gap-2">
                      <ShoppingBag size={18} />
                      Ringkasan Pembayaran
                    </h2>
                    <div className="mt-2 text-sm text-slate-600 space-y-1">
                      <p>Total tiket: <span className="font-bold text-[#244275]">Rp {totalTiket.toLocaleString("id-ID")}</span></p>
                      <p>Total sewa alat: <span className="font-bold text-[#244275]">Rp {totalSewa.toLocaleString("id-ID")}</span></p>
                      {appliedPromo && diskonPromo > 0 && (
                        <p className="text-green-700">
                          Potongan promo ({appliedPromo.kode_promo}):{" "}
                          <span className="font-bold">- Rp {diskonPromo.toLocaleString("id-ID")}</span>
                        </p>
                      )}
                      <p className="text-base mt-2">Grand total: <span className="font-extrabold text-[#244275]">Rp {grandTotal.toLocaleString("id-ID")}</span></p>
                    </div>

                    <div className="mt-4 max-w-md">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Kode Promo
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={kodePromo}
                            onChange={(e) => {
                              setKodePromo(e.target.value.toUpperCase());
                              setPromoError("");
                            }}
                            placeholder="Masukkan kode promo"
                            className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#244275]/20"
                          />
                        </div>
                        {appliedPromo ? (
                          <button
                            type="button"
                            onClick={handleRemovePromo}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleApplyPromo}
                            disabled={promoChecking}
                            className="px-4 py-2.5 rounded-xl bg-[#244275] text-white text-sm font-semibold disabled:opacity-60"
                          >
                            {promoChecking ? "Mengecek..." : "Terapkan"}
                          </button>
                        )}
                      </div>
                      {appliedPromo && (
                        <p className="mt-2 text-xs text-green-700">
                          Promo {appliedPromo.kode_promo} berhasil diterapkan.
                        </p>
                      )}
                      {promoError && <p className="mt-2 text-xs text-red-600">{promoError}</p>}
                    </div>
                    {selectedItems.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selectedItems.map((item) => (
                          <span key={item.id} className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-full">
                            {item.nama} × {item.jumlah}
                            <button type="button" onClick={() => handleBatalPilih(item.id)} className="text-slate-400 hover:text-red-600 font-bold">×</button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={checkoutLoading}
                      className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white py-3 px-6 rounded-xl font-bold text-sm shadow-sm transition"
                    >
                      {checkoutLoading ? "Memproses..." : "Bayar Sekarang"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/riwayat")}
                      className="border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 rounded-xl font-semibold text-sm transition"
                    >
                      Bayar Nanti
                    </button>
                  </div>
                </div>
                {paymentError && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {paymentError}
                  </div>
                )}
              </div>

              <div className="bg-white p-4 rounded-2xl shadow-sm flex gap-3 overflow-x-auto mb-8 border border-gray-100">
                {kategoriList.map((kat) => (
                  <button
                    key={kat}
                    onClick={() => setKategoriAktif(kat)}
                    className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
                      kategoriAktif === kat ? "bg-[#244275] text-white shadow-md" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {kat}
                  </button>
                ))}
              </div>

              {(loadingRecommended || recommended.length > 0) && (
                <div className="mb-8 bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-4 h-4 text-[#244275]" />
                    <h2 className="text-base font-semibold text-slate-800">Disarankan untukmu</h2>
                  </div>
                  {loadingRecommended ? (
                    <p className="text-sm text-slate-500">Memuat rekomendasi...</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {recommended.map((item) => {
                        const matched = alatList.find((a) => String(a.id) === String(item.id));
                        const qty = Number(selected[item.id] || 0);
                        const stokNum = Number(matched?.stok ?? item.stok ?? 0);
                        const habis = Number.isFinite(stokNum) && stokNum <= 0;
                        return (
                          <div key={item.id} className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                            <p className="text-sm font-medium text-slate-800 truncate">{item.nama_alat}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{item.kategori || "Peralatan"}</p>
                            <p className="text-xs text-slate-600 mt-2 line-clamp-2">{item.reason}</p>
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#244275]">
                                Rp {Number(item.harga_sewa || 0).toLocaleString("id-ID")}
                              </span>
                              {matched ? (
                                qty > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => handleBatalPilih(matched.id)}
                                    className="text-xs px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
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
                                    className="text-xs px-2.5 py-1.5 rounded-lg bg-[#244275] text-white hover:bg-[#1a3159] disabled:opacity-50"
                                  >
                                    {habis ? "Habis" : "Tambah"}
                                  </button>
                                )
                              ) : (
                                <span className="text-xs text-slate-400">Stok: {item.stok ?? 0}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="mb-12">
                {loadingAlat ? (
                  <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">Memuat peralatan...</div>
                ) : error ? (
                  <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-red-500">{error}</div>
                ) : alatFiltered.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">Belum ada peralatan tersedia untuk basecamp ini.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {alatFiltered.map((alat) => {
                      const qty = Number(selected[alat.id] || 0);
                      const stokNum = Number(alat.stok);
                      const maxQty = getMaxQty(alat);
                      const habis = Number.isFinite(stokNum) && stokNum <= 0;
                      return (
                        <div key={alat.id} className={`bg-white rounded-2xl shadow-sm hover:shadow-md transition-all p-4 flex flex-col justify-between border group ${qty > 0 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-gray-100"}`}>
                          <div>
                            <div className="bg-gray-100 h-44 rounded-xl mb-4 overflow-hidden relative">
                              <img src={resolveImage(alat.gambar)} alt={alat.nama} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                              <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-xs font-semibold px-2.5 py-1 rounded-full text-gray-700 shadow-sm">Stok: {alat.stok}</span>
                              {qty > 0 && <span className="absolute top-2 left-2 bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">{qty} dipilih</span>}
                            </div>
                            <h3 className="font-bold text-lg text-gray-800">{alat.nama}</h3>
                            <p className="text-xs text-gray-500 mb-2">{alat.kategori}</p>
                            <p className="text-[#244275] font-bold text-lg">Rp {Number(alat.harga).toLocaleString("id-ID")}<span className="text-xs text-gray-500 font-normal">/Hari</span></p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-gray-100">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-semibold text-gray-600">Jumlah:</span>
                              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-gray-50">
                                <button onClick={() => handleUbahJumlah(alat, -1)} disabled={qty <= 0} className="px-3 py-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-40 text-gray-700 font-bold transition text-sm">-</button>
                                <span className="px-4 py-1 text-sm font-bold text-gray-800 bg-white">{qty}</span>
                                <button onClick={() => handleUbahJumlah(alat, 1)} disabled={habis || qty >= maxQty} className="px-3 py-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-40 text-gray-700 font-bold transition text-sm">+</button>
                              </div>
                            </div>
                            {qty > 0 ? (
                              <button onClick={() => handleBatalPilih(alat.id)} className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl font-semibold transition text-sm">Hapus dari Pilihan</button>
                            ) : (
                              <button onClick={() => handleUbahJumlah(alat, 1)} disabled={habis} className="w-full bg-[#244275] hover:bg-[#1a3159] disabled:opacity-60 disabled:cursor-not-allowed text-white py-2.5 rounded-xl font-semibold transition shadow-sm text-sm">{habis ? "Stok Habis" : "Tambah ke Pilihan"}</button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </UserPrivateLayout>
  );
}
