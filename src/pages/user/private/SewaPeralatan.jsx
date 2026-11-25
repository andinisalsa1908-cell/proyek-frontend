import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, ShoppingBag } from "lucide-react";
import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import {
  getPeralatans,
  getSewaSaya,
  cancelSewa,
  checkoutSewa,
} from "../../../services/user/sewaService";
// Pembayaran Midtrans diproses di backend; frontend hanya redirect ke payment URL.

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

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

const PAID_STATUSES = [
  "paid",
  "dibayar",
  "settlement",
  "success",
  "berhasil",
  "confirmed",
  "dikonfirmasi",
  "active",
  "aktif",
  "disetujui",
  "completed",
  "selesai",
];

export default function SewaPeralatan() {
  const navigate = useNavigate();
  const location = useLocation();
  const bookingContext = location.state?.fromBooking ? location.state : null;
  const bookingId = bookingContext?.bookingId || "";
  const bookingCode = bookingContext?.bookingCode || "";
  const bookingBasecampName = bookingContext?.basecampName || "";

  const [alatList, setAlatList] = useState([]);
  const [pesananSewa, setPesananSewa] = useState([]);
  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [selected, setSelected] = useState({});
  const [loadingAlat, setLoadingAlat] = useState(true);
  const [loadingSewa, setLoadingSewa] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState("");
  const [notifikasi, setNotifikasi] = useState(null);
  const [paymentState, setPaymentState] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [paymentError, setPaymentError] = useState("");

  const loadAlat = useCallback(async () => {
    try {
      setLoadingAlat(true);
      setError("");
      const res = await getPeralatans();
      const list = extractList(res);
      setAlatList(Array.isArray(list) ? list : []);
    } catch (err) {
      console.log("ERROR GET PERALATAN:", err.response?.data || err);
      setError("Gagal memuat daftar peralatan.");
      setAlatList([]);
    } finally {
      setLoadingAlat(false);
    }
  }, []);

  const loadSewa = useCallback(async () => {
    try {
      setLoadingSewa(true);
      const res = await getSewaSaya();
      const list = extractList(res);
      setPesananSewa(Array.isArray(list) ? list : []);
    } catch (err) {
      console.log("ERROR GET SEWA:", err.response?.data || err);
      setPesananSewa([]);
    } finally {
      setLoadingSewa(false);
    }
  }, []);

  useEffect(() => {
    loadAlat();
    loadSewa();
  }, [loadAlat, loadSewa]);

  // Cek status pembayaran secara berkala selama menunggu konfirmasi
  useEffect(() => {
    if (paymentState !== "menunggu") return undefined;

    let cancelled = false;
    const checkStatus = async () => {
      try {
        const res = await getSewaSaya();
        const list = extractList(res);
        if (cancelled) return;

        const data = Array.isArray(list) ? list : [];
        setPesananSewa(data);

        const ids = paymentInfo?.rentalIds || [];
        const orderId = paymentInfo?.orderId;

        const related = data.filter((item) => {
          if (ids.length > 0 && ids.includes(String(item.id))) return true;
          const itemOrder =
            item.order_id || item.orderId || item.payment_order_id;
          if (orderId && itemOrder && String(itemOrder) === String(orderId)) {
            return true;
          }
          return false;
        });

        if (
          related.length > 0 &&
          related.every((item) =>
            PAID_STATUSES.includes(String(item.status || "").toLowerCase())
          )
        ) {
          setPaymentState("berhasil");
        }
      } catch (err) {
        // Diamkan, coba lagi pada interval berikutnya
        console.log("ERROR CEK STATUS SEWA:", err.response?.data || err);
      }
    };

    checkStatus();
    const timer = setInterval(checkStatus, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [paymentState, paymentInfo]);

  const kategoriList = useMemo(() => {
    const fromData = Array.from(
      new Set(
        alatList
          .map((a) => a.kategori || a.category || a.jenis)
          .filter(Boolean)
      )
    );
    return ["Semua", ...fromData];
  }, [alatList]);

  const alatFiltered = useMemo(() => {
    if (kategoriAktif === "Semua") return alatList;
    return alatList.filter(
      (item) => (item.kategori || item.category || item.jenis) === kategoriAktif
    );
  }, [alatList, kategoriAktif]);

  const getMaxQty = (alat) => {
    const stok = alat.stok ?? alat.stock ?? alat.jumlah;
    const num = Number(stok);
    return Number.isFinite(num) && num > 0 ? num : 999;
  };

  const selectedItems = useMemo(() => {
    return alatList
      .filter((alat) => Number(selected[alat.id] || 0) > 0)
      .map((alat) => {
        const harga = Number(alat.harga || alat.harga_sewa || alat.price || 0);
        const jumlah = Number(selected[alat.id] || 0);
        return {
          id: alat.id,
          nama: alat.nama || alat.name || "Peralatan",
          harga,
          jumlah,
          subtotal: harga * jumlah,
        };
      });
  }, [alatList, selected]);

  const totalHarga = useMemo(
    () => selectedItems.reduce((acc, item) => acc + item.subtotal, 0),
    [selectedItems]
  );

  const totalItem = useMemo(
    () => selectedItems.reduce((acc, item) => acc + item.jumlah, 0),
    [selectedItems]
  );

  const handleUbahJumlah = (alat, delta) => {
    const maxQty = getMaxQty(alat);
    setSelected((prev) => {
      const current = Number(prev[alat.id] || 0);
      const next = Math.min(Math.max(0, current + delta), maxQty);
      const updated = { ...prev };
      if (next <= 0) {
        delete updated[alat.id];
      } else {
        updated[alat.id] = next;
      }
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

  const handleCheckout = async () => {
    if (selectedItems.length === 0) {
      setNotifikasi("Pilih minimal satu peralatan atau gunakan tombol Lewati.");
      return;
    }

    setCheckoutLoading(true);
    setPaymentError("");
    setNotifikasi(null);

    try {
      const checkoutPayload = {
        items: selectedItems.map((item) => ({
          peralatan_id: item.id,
          jumlah: item.jumlah,
          harga: item.harga,
          subtotal: item.subtotal,
        })),
        total_harga: totalHarga,
      };

      if (bookingId) {
        checkoutPayload.booking_id = bookingId;
      }
      if (bookingCode) {
        checkoutPayload.booking_code = bookingCode;
      }

      const res = await checkoutSewa(checkoutPayload);

      const data = res?.data?.data || res?.data || {};
      const redirectUrl =
        data.redirect_url ||
        data.redirectUrl ||
        data.payment_url ||
        data.paymentUrl ||
        data?.payment?.redirect_url ||
        data?.payment?.payment_url;
      const orderId =
        data.order_id || data.orderId || data?.payment?.order_id || "";
      const rawIds =
        data.rental_ids ||
        data.rentalIds ||
        (Array.isArray(data.rentals)
          ? data.rentals.map((item) =>
              typeof item === "object" ? item.id : item
            )
          : []);
      const rentalIds = (Array.isArray(rawIds) ? rawIds : [])
        .filter(Boolean)
        .map(String);

      setPaymentInfo({ orderId, rentalIds, total: totalHarga });
      setSelected({});
      await loadSewa();

      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }

      setPaymentError(
        "Server tidak mengembalikan tautan pembayaran. Silakan coba lagi atau hubungi admin."
      );
    } catch (err) {
      console.log("ERROR CHECKOUT SEWA:", err.response?.data || err);
      setPaymentError(
        err.response?.data?.message ||
          err.message ||
          "Gagal memproses pembayaran. Silakan coba lagi."
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleBatalSewa = async (id) => {
    if (!id) return;
    if (!window.confirm("Batalkan pesanan sewa ini?")) return;

    try {
      await cancelSewa(id);
      setNotifikasi("Pesanan sewa peralatan berhasil dibatalkan.");
      setTimeout(() => setNotifikasi(null), 3000);
      await loadSewa();
    } catch (err) {
      console.log("ERROR CANCEL SEWA:", err.response?.data || err);
      alert(err.response?.data?.message || "Gagal membatalkan pesanan sewa.");
    }
  };

  return (
    <UserPrivateLayout>
      <div className="min-h-screen bg-gray-50 pb-16 relative -mx-4 -my-6 px-4 sm:px-6 lg:px-8 pt-6">
        {/* MODAL STATUS PEMBAYARAN */}
        {paymentState && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center">
              {paymentState === "berhasil" ? (
                <>
                  <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
                    <CheckCircle2 size={40} />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    Pembayaran Berhasil
                  </h3>
                  <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                    Pembayaran dan pesanan sewa peralatan kamu sudah dikonfirmasi.
                  </p>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-5">
                    <Clock size={40} />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    Menunggu Pembayaran
                  </h3>
                  <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                    Selesaikan pembayaran melalui Midtrans. Status pesanan akan
                    diperbarui otomatis setiap 5 detik.
                  </p>
                  {paymentInfo?.orderId || (paymentInfo?.rentalIds || []).length > 0 ? (
                    <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        {paymentInfo?.orderId ? "Order ID" : "ID Pesanan"}
                      </p>
                      <p className="text-sm font-mono font-bold text-[#244275] break-all">
                        {paymentInfo?.orderId ||
                          (paymentInfo?.rentalIds || []).join(", ")}
                      </p>
                    </div>
                  ) : null}
                </>
              )}

              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  onClick={async () => {
                    await loadSewa();
                    setPaymentState(null);
                  }}
                  className="w-full sm:w-auto bg-[#244275] hover:bg-[#1a3159] text-white py-3 px-6 rounded-xl font-semibold transition shadow-md"
                >
                  {paymentState === "berhasil" ? "Lihat Pesanan" : "Tutup"}
                </button>
                {paymentState !== "berhasil" ? (
                  <button
                    onClick={() => loadSewa()}
                    className="w-full sm:w-auto border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 rounded-xl font-semibold transition"
                  >
                    Cek Status
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#244275]">
                  Sewa Peralatan
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#f3e03b]/30 text-[#244275] px-2.5 py-1 rounded-full">
                  Opsional
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-1">
                Pilih peralatan pendakian yang ingin disewa, lalu bayar melalui
                Midtrans. Penyewaan tidak wajib.
              </p>
            </div>
          </div>

          {bookingContext ? (
            <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-slate-700">
              <p className="font-bold text-[#244275]">Booking berhasil dibuat.</p>
              <p className="mt-1 text-slate-600 leading-relaxed">
                Pilih peralatan pendakian jika diperlukan. Penyewaan bersifat
                opsional
                {bookingBasecampName ? ` untuk ${bookingBasecampName}` : ""}
                {bookingCode ? ` (Kode: ${bookingCode})` : ""}. Kamu bisa lewati
                langkah ini jika sudah punya peralatan sendiri.
              </p>
            </div>
          ) : null}

          {notifikasi && (
            <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl shadow-sm flex items-center justify-between">
              <span className="text-sm font-semibold">{notifikasi}</span>
              <button onClick={() => setNotifikasi(null)} className="text-emerald-700 font-bold text-lg">&times;</button>
            </div>
          )}

          {/* RINGKASAN PILIHAN */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-[#244275] flex items-center gap-2">
                  <ShoppingBag size={18} />
                  Pilihan Peralatan
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {selectedItems.length === 0
                    ? "Belum ada peralatan dipilih. Penyewaan bersifat opsional."
                    : `${totalItem} item dari ${selectedItems.length} jenis peralatan dipilih.`}
                </p>

                {selectedItems.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedItems.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-full"
                      >
                        {item.nama}
                        <span className="text-[#244275]">× {item.jumlah}</span>
                        <button
                          type="button"
                          onClick={() => handleBatalPilih(item.id)}
                          className="text-slate-400 hover:text-red-600 font-bold"
                          aria-label={`Hapus ${item.nama}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                <div className="sm:text-right">
                  <p className="text-xs text-slate-400">Total pembayaran</p>
                  <p className="text-xl font-extrabold text-[#244275]">
                    Rp {totalHarga.toLocaleString("id-ID")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={selectedItems.length === 0 || checkoutLoading}
                  className="w-full sm:w-auto bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 px-6 rounded-xl font-bold text-sm shadow-sm transition"
                >
                  {checkoutLoading ? "Memproses..." : "Bayar dengan Midtrans"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(bookingContext ? "/riwayat" : "/")}
                  className="w-full sm:w-auto border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 rounded-xl font-semibold text-sm transition"
                >
                  {bookingContext ? "Lewati, Lihat Riwayat" : "Lewati"}
                </button>
              </div>
            </div>

            {paymentError ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {paymentError}
              </div>
            ) : null}
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm flex gap-3 overflow-x-auto mb-8 border border-gray-100">
            {kategoriList.map((kat) => (
              <button
                key={kat}
                onClick={() => setKategoriAktif(kat)}
                className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
                  kategoriAktif === kat
                    ? "bg-[#244275] text-white shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {kat}
              </button>
            ))}
          </div>

          <div className="mb-12">
            {loadingAlat ? (
              <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">
                Memuat peralatan...
              </div>
            ) : error ? (
              <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-red-500">
                {error}
              </div>
            ) : alatFiltered.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">
                Belum ada peralatan yang tersedia.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {alatFiltered.map((alat) => {
                  const qty = Number(selected[alat.id] || 0);
                  const nama = alat.nama || alat.name || "Peralatan";
                  const kategori = alat.kategori || alat.category || alat.jenis || "-";
                  const harga = Number(alat.harga || alat.harga_sewa || alat.price || 0);
                  const stok = alat.stok ?? alat.stock ?? alat.jumlah ?? "-";
                  const stokNum = Number(stok);
                  const maxQty = getMaxQty(alat);
                  const habis = Number.isFinite(stokNum) && stokNum <= 0;

                  return (
                    <div
                      key={alat.id}
                      className={`bg-white rounded-2xl shadow-sm hover:shadow-md transition-all p-4 flex flex-col justify-between border group ${
                        qty > 0 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-gray-100"
                      }`}
                    >
                      <div>
                        <div className="bg-gray-100 h-44 rounded-xl mb-4 overflow-hidden relative">
                          <img
                            src={resolveImage(alat.gambar || alat.image || alat.foto || alat.thumbnail)}
                            alt={nama}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-xs font-semibold px-2.5 py-1 rounded-full text-gray-700 shadow-sm">
                            Stok: {stok}
                          </span>
                          {qty > 0 ? (
                            <span className="absolute top-2 left-2 bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
                              {qty} dipilih
                            </span>
                          ) : null}
                        </div>
                        <h3 className="font-bold text-lg text-gray-800">{nama}</h3>
                        <p className="text-xs text-gray-500 mb-2">{kategori}</p>
                        <p className="text-[#244275] font-bold text-lg">
                          Rp {harga.toLocaleString("id-ID")}
                          <span className="text-xs text-gray-500 font-normal">/Hari</span>
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-gray-100">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-semibold text-gray-600">Jumlah:</span>
                          <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-gray-50">
                            <button
                              onClick={() => handleUbahJumlah(alat, -1)}
                              disabled={qty <= 0}
                              className="px-3 py-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-40 text-gray-700 font-bold transition text-sm"
                            >
                              -
                            </button>
                            <span className="px-4 py-1 text-sm font-bold text-gray-800 bg-white">{qty}</span>
                            <button
                              onClick={() => handleUbahJumlah(alat, 1)}
                              disabled={habis || qty >= maxQty}
                              className="px-3 py-1 bg-gray-200 hover:bg-gray-300 disabled:opacity-40 text-gray-700 font-bold transition text-sm"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {qty > 0 ? (
                          <button
                            onClick={() => handleBatalPilih(alat.id)}
                            className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl font-semibold transition text-sm"
                          >
                            Hapus dari Pilihan
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUbahJumlah(alat, 1)}
                            disabled={habis}
                            className="w-full bg-[#244275] hover:bg-[#1a3159] disabled:opacity-60 disabled:cursor-not-allowed text-white py-2.5 rounded-xl font-semibold transition shadow-sm text-sm"
                          >
                            {habis ? "Stok Habis" : "Tambah ke Pilihan"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#244275]">Pesanan Sewa Saya</h2>
              <button
                onClick={loadSewa}
                className="text-sm font-semibold text-[#244275] hover:underline"
              >
                Muat ulang
              </button>
            </div>

            {loadingSewa ? (
              <p className="text-gray-500 italic py-4">Memuat pesanan sewa...</p>
            ) : pesananSewa.length === 0 ? (
              <p className="text-gray-500 italic py-4 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                Belum ada peralatan yang disewa saat ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-[#244275] text-white">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider rounded-l-lg">Nama Alat</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Kategori</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider">Jumlah</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Total</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider rounded-r-lg">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {pesananSewa.map((item, idx) => {
                      const nama =
                        item.peralatan?.nama ||
                        item.peralatan?.name ||
                        item.nama_alat ||
                        item.nama ||
                        "Peralatan";
                      const kategori =
                        item.peralatan?.kategori ||
                        item.peralatan?.category ||
                        item.kategori ||
                        "-";
                      const jumlah = item.jumlah ?? item.qty ?? 1;
                      const total = Number(item.total_harga || item.total || item.harga_total || 0);
                      const status = String(item.status || "pending");
                      const statusLower = status.toLowerCase();
                      const paid = PAID_STATUSES.includes(statusLower);
                      const canCancel = ["pending", "menunggu", "unpaid", "belum dibayar", "approved"].includes(statusLower);

                      return (
                        <tr key={item.id ?? idx} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">{nama}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{kategori}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-bold text-gray-800">{jumlah} Pcs</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-[#244275] font-bold">
                            Rp {total.toLocaleString("id-ID")}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span
                              className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full capitalize ${
                                paid
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                            {canCancel && item.id ? (
                              <button
                                onClick={() => handleBatalSewa(item.id)}
                                className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-1.5 rounded-lg border border-red-200 transition font-semibold text-xs"
                              >
                                Batalkan
                              </button>
                            ) : (
                              <span className="text-slate-400 text-xs">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </UserPrivateLayout>
  );
}
