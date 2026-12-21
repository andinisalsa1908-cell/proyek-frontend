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
} from "lucide-react";

import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import AppDialog from "../../../components/common/AppDialog";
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
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "confirmed":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "checkin":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "completed":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "approved":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";
    case "cancelled":
    case "canceled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
};

const canTrack = (ticket) => Boolean(ticket?.checkin_at) && !ticket?.checkout_at;
const canCancel = (status) => String(status || "").toLowerCase() === "pending";
const canReschedule = (status) => String(status || "").toLowerCase() === "pending";
const canDownloadOrPrint = (status) =>
  ["confirmed", "completed"].includes(String(status || "").toLowerCase());

const toDateInputValue = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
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

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${getStatusColor(
      status
    )}`}
  >
    {status || "-"}
  </span>
);

function EmptyState({ icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        {icon}
      </div>
      <p className="text-sm text-slate-500">{message}</p>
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

  const [confirmDialog, setConfirmDialog] = useState({ open: false, item: null });
  const [feedback, setFeedback] = useState({ open: false, variant: "primary", title: "", message: "" });

  useRevealOnScroll([loadingPemesanan, loadingPendaftaran, activeTab, pemesanan.length, pendaftaran.length]);

  const showFeedback = (variant, title, message) => {
    setFeedback({ open: true, variant, title, message });
  };

  const closeFeedback = () => {
    setFeedback((prev) => ({ ...prev, open: false }));
  };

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
      showFeedback("danger", "Pembayaran Gagal", "Gagal mendapatkan tautan pembayaran.");
    } catch (err) {
      showFeedback("danger", "Pembayaran Gagal", err?.response?.data?.message || "Gagal memproses pembayaran.");
    } finally {
      setPayingId(null);
    }
  };

  const askCancel = (booking) => {
    if (!booking?.id) return;
    setConfirmDialog({ open: true, item: booking });
  };

  const closeCancelDialog = () => {
    if (cancelingId) return;
    setConfirmDialog({ open: false, item: null });
  };

  const handleCancel = async () => {
    const booking = confirmDialog.item;
    if (!booking?.id) return;

    try {
      setCancelingId(booking.id);
      await cancelBooking(booking.id);
      await loadPemesanan();
      setConfirmDialog({ open: false, item: null });
      showFeedback("success", "Pesanan Dibatalkan", "Pesanan berhasil dibatalkan.");
    } catch (err) {
      console.log("ERROR BATAL PESANAN:", err.response?.data || err);
      showFeedback("danger", "Gagal Membatalkan", err?.response?.data?.message || "Gagal membatalkan pesanan.");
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
      showFeedback("danger", "Gagal Mengunduh", await extractBlobError(err));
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
      showFeedback("danger", "Gagal Mencetak", "Gagal menyiapkan struk untuk dicetak.");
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

  const handleReschedule = async () => {
    if (!rescheduleTarget?.id) return;
    if (!rescheduleDate) {
      showFeedback("primary", "Tanggal Belum Dipilih", "Pilih tanggal naik baru terlebih dahulu.");
      return;
    }

    try {
      setRescheduling(true);
      await rescheduleBooking(rescheduleTarget.id, { tanggal_naik: rescheduleDate });
      await loadPemesanan();
      setRescheduleTarget(null);
      setRescheduleDate("");
      showFeedback("success", "Reschedule Berhasil", "Jadwal pendakian berhasil diubah.");
    } catch (err) {
      console.log("ERROR RESCHEDULE:", err.response?.data || err);
      showFeedback("danger", "Reschedule Gagal", err?.response?.data?.message || "Gagal mengubah jadwal pendakian.");
    } finally {
      setRescheduling(false);
    }
  };

  const tabs = [
    { key: "pemesanan", label: "Pemesanan Tiket", icon: <Ticket size={18} />, count: pemesanan.length },
    { key: "pendaftaran", label: "Pendaftaran Admin Gunung", icon: <Mountain size={18} />, count: pendaftaran.length },
  ];

  return (
    <UserPrivateLayout>
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
          <div className="home-reveal">
            <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
              <span className="h-px w-8 bg-[#244275]/30" />
              Aktivitas
            </p>
            <h1 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">Riwayat</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Pantau pemesanan tiket dan status pendaftaran admin gunung kamu.
            </p>
          </div>

          <div className="home-reveal flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm sm:flex-row">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                    isActive
                      ? "bg-[#244275] text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-50 hover:text-[#244275]"
                  }`}
                >
                  {tab.icon}
                  <span className="text-center">{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {activeTab === "pemesanan" && (
            <div className="home-reveal space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275]">
                    <Ticket size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Riwayat Pemesanan Tiket</h2>
                    <p className="text-xs text-slate-500">Seluruh tiket yang pernah kamu pesan.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadPemesanan}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#244275] transition-colors hover:bg-slate-50"
                >
                  <RefreshCcw size={15} />
                  <span className="hidden sm:inline">Muat Ulang</span>
                </button>
              </div>

              {loadingPemesanan ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
                        <div className="space-y-3">
                          <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
                          <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                          <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
                        </div>
                        <div className="space-y-2">
                          <div className="h-7 w-24 animate-pulse rounded-full bg-slate-200" />
                          <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : pemesanan.length === 0 ? (
                <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                  <EmptyState icon={<Ticket size={28} />} message="Belum ada riwayat pemesanan." />
                </div>
              ) : (
                <div className="space-y-4">
                  {pemesanan.map((item) => (
                    <div key={item.id} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-[0_12px_30px_-24px_rgba(15,23,42,0.28)] sm:p-6">
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 space-y-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2">
                              <Mountain size={18} className="shrink-0 text-[#244275]" />
                              <h3 className="text-base font-extrabold tracking-tight text-[#1a325a]">
                                {item.gunung?.nama || item.gunung_nama || item.gunung || "-"}
                              </h3>
                            </div>
                            <StatusBadge status={item.status} />
                          </div>

                          <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                            {item.basecamp?.nama && (
                              <p className="flex items-center gap-2">
                                <MapPin size={15} className="shrink-0 text-slate-400" />
                                Basecamp {item.basecamp.nama}
                              </p>
                            )}
                            <p className="flex items-center gap-2">
                              <CalendarDays size={15} className="shrink-0 text-slate-400" />
                              Naik: {formatTanggal(item.tanggal_naik || item.tanggal)}
                            </p>
                            {item.jumlah_pendaki && (
                              <p className="flex items-center gap-2">
                                <Users size={15} className="shrink-0 text-slate-400" />
                                {item.jumlah_pendaki} pendaki
                              </p>
                            )}
                            <p className="flex items-center gap-2">
                              <Ticket size={15} className="shrink-0 text-slate-400" />
                              <span className="font-mono text-xs font-semibold text-[#244275]">{item.kode_booking || "-"}</span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <p className="text-slate-600">
                              Total: <span className="font-bold text-[#244275]">Rp {Number(item.total_price || 0).toLocaleString("id-ID")}</span>
                            </p>
                            {Number(item.diskon || 0) > 0 && (
                              <p className="text-xs font-medium text-emerald-700">
                                Promo {item.kode_promo || item.promo?.kode_promo || ""}: -Rp {Number(item.diskon || 0).toLocaleString("id-ID")}
                              </p>
                            )}
                          </div>

                          {Array.isArray(item.detail_sewa) && item.detail_sewa.length > 0 && (
                            <p className="text-xs leading-relaxed text-slate-500">
                              Sewa alat: {item.detail_sewa.map((d) => `${d.peralatan?.nama_alat || "Alat"} x${d.jumlah}`).join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="w-full space-y-3 lg:w-[280px] lg:shrink-0">
                          {item.status === "pending" && (
                            <div className="space-y-2">
                              <label className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                Punya kode promo?
                              </label>
                              <div className="flex flex-col gap-2 sm:flex-row">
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
                                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:ring-4 focus:ring-[#244275]/10"
                                />
                                <button
                                  onClick={() => handlePayNow(item.id)}
                                  disabled={payingId === item.id}
                                  className="inline-flex items-center justify-center rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-green-700 disabled:opacity-60 sm:shrink-0"
                                >
                                  {payingId === item.id ? "Memproses..." : "Bayar Sekarang"}
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 lg:justify-end">
                            {canReschedule(item.status) && (
                              <button
                                type="button"
                                onClick={() => openReschedule(item)}
                                className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-100"
                              >
                                <CalendarClock size={15} />
                                Reschedule
                              </button>
                            )}
                            {canCancel(item.status) && (
                              <button
                                type="button"
                                onClick={() => askCancel(item)}
                                disabled={cancelingId === item.id}
                                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-60"
                              >
                                {cancelingId === item.id ? "Membatalkan..." : "Batalkan"}
                              </button>
                            )}
                          </div>

                          {canDownloadOrPrint(item.status) && (
                            <div className="flex flex-wrap gap-2 lg:justify-end">
                              <button
                                type="button"
                                onClick={() => handleDownloadTicket(item)}
                                disabled={downloadingId === item.id}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#244275] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1a325a] disabled:opacity-60"
                              >
                                {downloadingId === item.id ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                                {downloadingId === item.id ? "Mengunduh..." : "Download Tiket"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePrintReceipt(item)}
                                disabled={printingId === item.id}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#244275] transition-colors hover:bg-slate-50 disabled:opacity-60"
                              >
                                {printingId === item.id ? <Loader2 size={15} className="animate-spin" /> : <Printer size={15} />}
                                {printingId === item.id ? "Menyiapkan..." : "Cetak Struk"}
                              </button>
                            </div>
                          )}

                          {canTrack(item) && (
                            <div className="flex lg:justify-end">
                              <button
                                type="button"
                                onClick={() => navigate("/lacak-pendakian")}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#244275] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1a325a]"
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

          {activeTab === "pendaftaran" && (
            <div className="home-reveal space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275]">
                    <ClipboardList size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Riwayat Pendaftaran Admin Gunung</h2>
                    <p className="text-xs text-slate-500">Status pengajuan pendaftaran admin gunung kamu.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadPendaftaran}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#244275] transition-colors hover:bg-slate-50"
                >
                  <RefreshCcw size={15} />
                  <span className="hidden sm:inline">Muat Ulang</span>
                </button>
              </div>

              {loadingPendaftaran ? (
                <div className="space-y-4">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                      <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
                      <div className="mt-3 h-3 w-36 animate-pulse rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : pendaftaran.length === 0 ? (
                <div className="rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                  <EmptyState icon={<ClipboardList size={28} />} message="Belum ada riwayat pendaftaran admin gunung." />
                </div>
              ) : (
                <div className="space-y-4">
                  {pendaftaran.map((item) => (
                    <div key={item.id} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-[0_12px_30px_-24px_rgba(15,23,42,0.28)] sm:p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2">
                              <Mountain size={18} className="shrink-0 text-[#244275]" />
                              <h3 className="text-base font-extrabold tracking-tight text-[#1a325a]">
                                {item.nama_gunung || item.gunung?.nama || item.nama || "Pendaftaran Admin Gunung"}
                              </h3>
                            </div>
                            <StatusBadge status={item.status} />
                          </div>

                          {item.lokasi && (
                            <p className="flex items-center gap-2 text-sm text-slate-600">
                              <MapPin size={15} className="shrink-0 text-slate-400" />
                              {item.lokasi}
                            </p>
                          )}

                          <p className="flex items-center gap-2 text-sm text-slate-600">
                            <CalendarDays size={15} className="shrink-0 text-slate-400" />
                            Diajukan: {formatTanggal(item.created_at)}
                          </p>

                          {item.notes && <p className="max-w-xl whitespace-pre-line text-sm text-slate-600">{item.notes}</p>}

                          {item.status === "rejected" && (item.reason || item.alasan_penolakan) && (
                            <div className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                              <span className="font-semibold">Alasan penolakan:</span> {item.reason || item.alasan_penolakan}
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
      </div>

      <AppDialog
        open={!!rescheduleTarget}
        variant="primary"
        title="Reschedule Pendakian"
        message={rescheduleTarget ? `Ubah tanggal naik untuk pesanan ${rescheduleTarget.kode_booking || "-"}.` : ""}
        confirmLabel={rescheduling ? "Menyimpan..." : "Simpan Jadwal"}
        cancelLabel="Batal"
        loading={rescheduling}
        onConfirm={handleReschedule}
        onCancel={closeReschedule}
      >
        {rescheduleTarget ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 space-y-1.5">
              <p>
                <span className="text-slate-400">Gunung:</span>{" "}
                <span className="font-semibold text-[#244275]">
                  {rescheduleTarget.gunung?.nama || rescheduleTarget.gunung_nama || rescheduleTarget.gunung || "-"}
                </span>
              </p>
              <p>
                <span className="text-slate-400">Tanggal saat ini:</span>{" "}
                <span className="font-semibold">{formatTanggal(rescheduleTarget.tanggal_naik || rescheduleTarget.tanggal)}</span>
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                Tanggal naik baru
              </label>
              <input
                type="date"
                value={rescheduleDate}
                min={todayDateValue()}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition-all focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
              />
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Reschedule hanya tersedia untuk pesanan berstatus pending dan tergantung ketersediaan kuota.
              </p>
            </div>
          </div>
        ) : null}
      </AppDialog>

      <AppDialog
        open={confirmDialog.open}
        variant="danger"
        title="Batalkan Pesanan"
        message={`Yakin ingin membatalkan pesanan ${confirmDialog.item?.kode_booking || ""}? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Batalkan"
        cancelLabel="Batal"
        loading={!!cancelingId}
        onConfirm={handleCancel}
        onCancel={closeCancelDialog}
      />

      <AppDialog
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        confirmLabel="OK"
        showCancel={false}
        onConfirm={closeFeedback}
        onCancel={closeFeedback}
      />
    </UserPrivateLayout>
  );
}
