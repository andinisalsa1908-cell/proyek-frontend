import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CalendarClock,
  ClipboardList,
  Download,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  Printer,
  RefreshCcw,
  Ticket,
  Users,
  X,
} from "lucide-react";

import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import {
  getBookings,
  payBooking,
  getBookingPaymentStatus,
  cancelBooking,
  rescheduleBooking,
  downloadBookingPdf,
} from "../../../services/user/tiketService";
import { getPengajuan } from "../../../services/user/pengajuanService";
import {
  buildQrDataUrl,
  buildReceiptHtml,
  buildTicketFilename,
  extractBlobError,
  getCurrentUser,
  printHtmlDocument,
  triggerBlobDownload,
} from "../../../utils/ticketDocument";

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const formatTanggal = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const getStatusColor = (status) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-700 border-yellow-300";
    case "confirmed":
      return "bg-blue-100 text-blue-700 border-blue-300";
    case "checkin":
      return "bg-green-100 text-green-700 border-green-300";
    case "completed":
      return "bg-slate-200 text-slate-700 border-slate-300";
    case "approved":
      return "bg-green-100 text-green-700 border-green-300";
    case "rejected":
      return "bg-red-100 text-red-700 border-red-300";
    case "cancelled":
    case "canceled":
      return "bg-red-100 text-red-700 border-red-300";
    default:
      return "bg-slate-100 text-slate-600 border-slate-300";
  }
};

// Tracking hanya tersedia setelah admin basecamp melakukan check-in
// dan pendakian belum di-checkout.
const canTrack = (ticket) =>
  Boolean(ticket?.checkin_at) && !ticket?.checkout_at;

const canCancel = (status) => String(status || "").toLowerCase() === "pending";

const canReschedule = (status) =>
  String(status || "").toLowerCase() === "pending";

const canDownloadOrPrint = (status) =>
  ["confirmed", "completed"].includes(String(status || "").toLowerCase());

const toDateInputValue = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    // handle YYYY-MM-DD strings
    const m = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : "";
  }
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
};

const todayDateValue = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
};

const StatusBadge = ({ status }) => (
  <span
    className={`inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase border-2 ${getStatusColor(
      status
    )}`}
  >
    {status || "-"}
  </span>
);

function EmptyState({ icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="text-slate-300 mb-4">{icon}</div>
      <p className="text-slate-400 italic">{message}</p>
    </div>
  );
}

export default function Riwayat() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("pemesanan");
  const [searchParams, setSearchParams] = useSearchParams();

  const [pemesanan, setPemesanan] = useState([]);
  const [pendaftaran, setPendaftaran] = useState([]);
  const [payingId, setPayingId] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);
  const [promoCodes, setPromoCodes] = useState({});
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduling, setRescheduling] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [printingId, setPrintingId] = useState(null);

  const [loadingPemesanan, setLoadingPemesanan] = useState(true);
  const [loadingPendaftaran, setLoadingPendaftaran] = useState(true);

  const loadPemesanan = useCallback(async () => {
    try {
      setLoadingPemesanan(true);
      const res = await getBookings();
      setPemesanan(extractList(res));
    } catch (err) {
      console.log("ERROR PEMESANAN:", err.response?.data || err);
    } finally {
      setLoadingPemesanan(false);
    }
  }, []);

  const loadPendaftaran = useCallback(async () => {
    try {
      setLoadingPendaftaran(true);
      const res = await getPengajuan();
      const list = extractList(res);
      setPendaftaran(
        list.filter(
          (item) =>
            !item.request_type ||
            String(item.request_type).toLowerCase().includes("gunung")
        )
      );
    } catch (err) {
      console.log("ERROR PENDAFTARAN:", err.response?.data || err);
    } finally {
      setLoadingPendaftaran(false);
    }
  }, []);

  useEffect(() => {
    loadPemesanan();
    loadPendaftaran();
  }, [loadPemesanan, loadPendaftaran]);

  useEffect(() => {
    const payment = searchParams.get("payment");
    const bookingId = searchParams.get("booking");
    if (payment === "finish" && bookingId) {
      (async () => {
        try {
          await getBookingPaymentStatus(bookingId);
        } catch (e) {
          console.log("ERR payment-status", e);
        }
        setSearchParams({});
        await loadPemesanan();
      })();
    }
  }, [searchParams, setSearchParams, loadPemesanan]);

  const handlePayNow = async (bookingId) => {
    try {
      setPayingId(bookingId);
      const kode = String(promoCodes[bookingId] || "").trim().toUpperCase();
      const payload = kode ? { kode_promo: kode } : {};
      const res = await payBooking(bookingId, payload);
      const redirectUrl = res?.data?.redirect_url;
      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }
      alert("Gagal mendapatkan tautan pembayaran.");
    } catch (err) {
      alert(err?.response?.data?.message || "Gagal memproses pembayaran.");
    } finally {
      setPayingId(null);
    }
  };

  const handleCancel = async (booking) => {
    if (!booking?.id) return;
    if (!window.confirm(`Yakin ingin membatalkan pesanan ${booking.kode_booking || ""}?`)) return;

    try {
      setCancelingId(booking.id);
      await cancelBooking(booking.id);
      await loadPemesanan();
      alert("Pesanan berhasil dibatalkan.");
    } catch (err) {
      console.log("ERROR BATAL PESANAN:", err.response?.data || err);
      alert(err?.response?.data?.message || "Gagal membatalkan pesanan.");
    } finally {
      setCancelingId(null);
    }
  };

  const handleDownloadTicket = async (booking) => {
    if (!booking?.id) return;

    try {
      setDownloadingId(booking.id);
      const res = await downloadBookingPdf(booking.id);
      triggerBlobDownload(res.data, buildTicketFilename(booking));
    } catch (err) {
      console.log("ERROR DOWNLOAD TIKET:", err?.response?.data || err);
      alert(await extractBlobError(err));
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePrintReceipt = async (booking) => {
    if (!booking?.id) return;

    try {
      setPrintingId(booking.id);
      const kode = booking.kode_booking || `BOOK-${booking.id}`;
      const qrDataUrl = await buildQrDataUrl(kode);
      const html = buildReceiptHtml({
        booking,
        user: getCurrentUser(),
        qrDataUrl,
      });
      await printHtmlDocument(html);
    } catch (err) {
      console.log("ERROR CETAK STRUK:", err);
      alert("Gagal menyiapkan struk untuk dicetak.");
    } finally {
      setPrintingId(null);
    }
  };

  const openReschedule = (booking) => {
    setRescheduleTarget(booking);
    setRescheduleDate(toDateInputValue(booking?.tanggal_naik || booking?.tanggal));
  };

  const closeReschedule = () => {
    if (rescheduling) return;
    setRescheduleTarget(null);
    setRescheduleDate("");
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget?.id) return;
    if (!rescheduleDate) {
      alert("Pilih tanggal naik baru terlebih dahulu.");
      return;
    }

    try {
      setRescheduling(true);
      await rescheduleBooking(rescheduleTarget.id, { tanggal_naik: rescheduleDate });
      await loadPemesanan();
      setRescheduleTarget(null);
      setRescheduleDate("");
      alert("Jadwal pendakian berhasil diubah.");
    } catch (err) {
      console.log("ERROR RESCHEDULE:", err.response?.data || err);
      alert(err?.response?.data?.message || "Gagal mengubah jadwal pendakian.");
    } finally {
      setRescheduling(false);
    }
  };

  const tabs = [
    {
      key: "pemesanan",
      label: "Pemesanan",
      icon: <Ticket size={18} />,
      count: pemesanan.length,
    },
    {
      key: "pendaftaran",
      label: "Riwayat Pendaftaran Admin Gunung",
      icon: <Mountain size={18} />,
      count: pendaftaran.length,
    },
  ];

  return (
    <UserPrivateLayout>
      <div className="bg-[#f8fafc] min-h-screen -mx-4 -my-6 px-4 sm:px-6 py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* HEADER */}
          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#244275] tracking-tight">
              Riwayat
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Lihat riwayat pemesanan tiket dan pendaftaran admin gunung kamu.
            </p>
          </div>

          {/* TABS */}
          <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    isActive
                      ? "bg-[#244275] text-white shadow"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {tab.icon}
                  <span className="text-center">{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* TAB PEMESANAN */}
          {activeTab === "pemesanan" && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#244275]/10 flex items-center justify-center text-[#244275]">
                    <Ticket size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#244275]">
                      Riwayat Pemesanan Tiket
                    </h2>
                    <p className="text-xs text-slate-400">
                      Seluruh tiket yang pernah kamu pesan.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={loadPemesanan}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#244275] text-sm font-bold transition-all"
                >
                  <RefreshCcw size={16} />
                  Muat Ulang
                </button>
              </div>

              {loadingPemesanan ? (
                <div className="py-16 text-center text-slate-400">
                  Memuat riwayat pemesanan...
                </div>
              ) : pemesanan.length === 0 ? (
                <EmptyState
                  icon={<Ticket size={56} />}
                  message="Belum ada riwayat pemesanan."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {pemesanan.map((item) => (
                    <div
                      key={item.id}
                      className="p-5 sm:p-6 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Mountain
                              size={18}
                              className="text-[#244275] shrink-0"
                            />
                            <h3 className="font-bold text-[#244275]">
                              {item.gunung?.nama ||
                                item.gunung_nama ||
                                item.gunung ||
                                "-"}
                            </h3>
                          </div>

                          {item.basecamp?.nama && (
                            <p className="flex items-center gap-2 text-sm text-slate-500">
                              <MapPin size={15} className="shrink-0" />
                              Basecamp {item.basecamp.nama}
                            </p>
                          )}

                          <p className="flex items-center gap-2 text-sm text-slate-500">
                            <CalendarDays size={15} className="shrink-0" />
                            Tanggal naik:{" "}
                            {formatTanggal(
                              item.tanggal_naik || item.tanggal
                            )}
                          </p>

                          {item.jumlah_pendaki && (
                            <p className="flex items-center gap-2 text-sm text-slate-500">
                              <Users size={15} className="shrink-0" />
                              {item.jumlah_pendaki} pendaki
                            </p>
                          )}
                          <p className="text-sm text-slate-500">
                            Total: <span className="font-bold text-[#244275]">Rp {Number(item.total_price || 0).toLocaleString("id-ID")}</span>
                          </p>
                          {Number(item.diskon || 0) > 0 && (
                            <p className="text-xs text-green-700">
                              Promo {item.kode_promo || item.promo?.kode_promo || ""}: -Rp {Number(item.diskon || 0).toLocaleString("id-ID")}
                            </p>
                          )}
                          {Array.isArray(item.detail_sewa) && item.detail_sewa.length > 0 && (
                            <p className="text-xs text-slate-400">
                              Sewa alat: {item.detail_sewa.map(d => `${d.peralatan?.nama_alat || "Alat"} x${d.jumlah}`).join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="sm:text-right space-y-2">
                          <StatusBadge status={item.status} />
                          <p className="text-xs uppercase tracking-widest text-slate-400">Kode Booking</p>
                          <p className="font-extrabold tracking-widest text-[#244275] break-all">{item.kode_booking || "-"}</p>
                          {item.status === "pending" && (
                            <div className="mt-2 space-y-2 sm:max-w-xs sm:ml-auto">
                              <input
                                type="text"
                                value={promoCodes[item.id] ?? item.kode_promo ?? ""}
                                onChange={(e) =>
                                  setPromoCodes((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value.toUpperCase(),
                                  }))
                                }
                                placeholder="Kode promo (opsional)"
                                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#244275]/20"
                              />
                              <button
                                onClick={() => handlePayNow(item.id)}
                                disabled={payingId === item.id}
                                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-sm font-bold"
                              >
                                {payingId === item.id ? "Memproses..." : "Bayar Sekarang"}
                              </button>
                            </div>
                          )}

                          {(canReschedule(item.status) || canCancel(item.status)) && (
                            <div className="flex flex-col sm:items-end gap-2 pt-1">
                              {canReschedule(item.status) && (
                                <button
                                  type="button"
                                  onClick={() => openReschedule(item)}
                                  className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
                                >
                                  <CalendarClock size={16} />
                                  Reschedule
                                </button>
                              )}
                              {canCancel(item.status) && (
                                <button
                                  type="button"
                                  onClick={() => handleCancel(item)}
                                  disabled={cancelingId === item.id}
                                  className="inline-flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
                                >
                                  {cancelingId === item.id ? "Membatalkan..." : "Batalkan Pesanan"}
                                </button>
                              )}
                            </div>
                          )}

                          {canDownloadOrPrint(item.status) && (
                            <div className="flex flex-col sm:items-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleDownloadTicket(item)}
                                disabled={downloadingId === item.id}
                                className="inline-flex items-center justify-center gap-2 bg-[#244275] hover:bg-[#1b3150] disabled:opacity-60 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
                              >
                                {downloadingId === item.id ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <Download size={16} />
                                )}
                                {downloadingId === item.id ? "Mengunduh..." : "Download Tiket"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePrintReceipt(item)}
                                disabled={printingId === item.id}
                                className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 disabled:cursor-not-allowed text-[#244275] px-4 py-2 rounded-xl text-sm font-bold transition-all"
                              >
                                {printingId === item.id ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <Printer size={16} />
                                )}
                                {printingId === item.id ? "Menyiapkan..." : "Cetak Struk"}
                              </button>
                            </div>
                          )}

                          {canTrack(item) && (
                            <div>
                              <button
                                type="button"
                                onClick={() => navigate("/lacak-pendakian")}
                                className="inline-flex items-center gap-2 bg-[#244275] hover:bg-[#1b3150] text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
                              >
                                <Navigation size={16} />
                                Lacak Pendakian
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB RIWAYAT PENDAFTARAN ADMIN GUNUNG */}
          {activeTab === "pendaftaran" && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#244275]/10 flex items-center justify-center text-[#244275]">
                    <ClipboardList size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#244275]">
                      Riwayat Pendaftaran Admin Gunung
                    </h2>
                    <p className="text-xs text-slate-400">
                      Status pengajuan pendaftaran admin gunung kamu.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={loadPendaftaran}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#244275] text-sm font-bold transition-all"
                >
                  <RefreshCcw size={16} />
                  Muat Ulang
                </button>
              </div>

              {loadingPendaftaran ? (
                <div className="py-16 text-center text-slate-400">
                  Memuat riwayat pendaftaran...
                </div>
              ) : pendaftaran.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList size={56} />}
                  message="Belum ada riwayat pendaftaran admin gunung."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendaftaran.map((item) => (
                    <div
                      key={item.id}
                      className="p-5 sm:p-6 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Mountain
                              size={18}
                              className="text-[#244275] shrink-0"
                            />
                            <h3 className="font-bold text-[#244275]">
                              {item.nama_gunung ||
                                item.gunung?.nama ||
                                item.nama ||
                                "Pendaftaran Admin Gunung"}
                            </h3>
                          </div>

                          {item.lokasi && (
                            <p className="flex items-center gap-2 text-sm text-slate-500">
                              <MapPin size={15} className="shrink-0" />
                              {item.lokasi}
                            </p>
                          )}

                          <p className="flex items-center gap-2 text-sm text-slate-500">
                            <CalendarDays size={15} className="shrink-0" />
                            Diajukan: {formatTanggal(item.created_at)}
                          </p>

                          {item.notes && (
                            <p className="text-sm text-slate-500 max-w-xl whitespace-pre-line">
                              {item.notes}
                            </p>
                          )}

                          {item.status === "rejected" && (item.reason || item.alasan_penolakan) && (
                            <p className="text-sm text-red-500">
                              Alasan penolakan: {item.reason || item.alasan_penolakan}
                            </p>
                          )}
                        </div>

                        <div className="sm:text-right">
                          <StatusBadge status={item.status} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
          onClick={closeReschedule}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-[#244275]">Reschedule Pendakian</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Ubah tanggal naik untuk pesanan{" "}
                  <span className="font-semibold text-[#244275]">
                    {rescheduleTarget.kode_booking || "-"}
                  </span>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={closeReschedule}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReschedule} className="px-6 py-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-600 space-y-1">
                <p>
                  <span className="text-slate-400">Gunung:</span>{" "}
                  <span className="font-semibold text-[#244275]">
                    {rescheduleTarget.gunung?.nama ||
                      rescheduleTarget.gunung_nama ||
                      rescheduleTarget.gunung ||
                      "-"}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">Tanggal saat ini:</span>{" "}
                  <span className="font-semibold">
                    {formatTanggal(rescheduleTarget.tanggal_naik || rescheduleTarget.tanggal)}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Tanggal naik baru
                </label>
                <input
                  type="date"
                  value={rescheduleDate}
                  min={todayDateValue()}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#244275]/30 focus:border-[#244275]"
                  required
                />
                <p className="text-xs text-slate-400 mt-2">
                  Reschedule hanya tersedia untuk pesanan berstatus pending dan tergantung ketersediaan kuota.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeReschedule}
                  disabled={rescheduling}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={rescheduling}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#244275] hover:bg-[#1b3150] disabled:opacity-60 transition-all"
                >
                  <CalendarClock size={16} />
                  {rescheduling ? "Menyimpan..." : "Simpan Jadwal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </UserPrivateLayout>
  );
}
