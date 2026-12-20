import React, { useEffect, useState } from 'react';
import {
  Search,
  Calendar,
  CheckCircle,
  LogOut,
  BadgeCheck,
  Loader2,
  XCircle
} from 'lucide-react';

// 🔹 SERVICES
import {
  getBookings,
  confirmBooking,
  checkinBooking,
  checkoutBooking,
  cancelBooking
} from '../../services/admin-basecamp/adminBasecampService';
import AppDialog from '../../components/common/AppDialog';

const ambilPesanError = (err, fallback) => {
  const data = err?.response?.data;

  if (data?.errors) {
    const pesan = Object.values(data.errors).flat().join(', ');
    if (pesan) return pesan;
  }

  return data?.message || fallback;
};

const KelolaPendaki = () => {

  const [daftarPendaki, setDaftarPendaki] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  // 🔹 DIALOG
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    type: null,
    item: null
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [reasonText, setReasonText] = useState('');
  const [feedback, setFeedback] = useState({
    open: false,
    variant: 'success',
    title: '',
    message: ''
  });

  // 🔹 FILTER
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTanggal, setFilterTanggal] = useState('');

  // =========================
  // FETCH BOOKINGS
  // =========================
  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setLoading(true);

    try {

      const res = await getBookings();

      setDaftarPendaki(
        res.data.data?.data || res.data.data || []
      );

    } catch (err) {

      console.log(err.response?.data);

    } finally {
      setLoading(false);
    }
  };

  // =========================
  // DIALOG KONFIRMASI AKSI
  // =========================
  const showFeedback = (variant, title, message = '') => {
    setFeedback({ open: true, variant, title, message });
  };

  const closeFeedback = () => {
    setFeedback((prev) => ({ ...prev, open: false }));
  };

  const openConfirm = (type, item) => {
    setReasonText(type === 'cancel' ? 'Data pendaki tidak valid' : '');
    setConfirmDialog({ open: true, type, item });
  };

  const closeConfirm = () => {
    if (confirmLoading) return;
    setConfirmDialog({ open: false, type: null, item: null });
    setReasonText('');
  };

  const getConfirmConfig = () => {
    const item = confirmDialog.item;

    if (!item) {
      return {
        title: '',
        message: '',
        variant: 'primary',
        confirmLabel: 'Konfirmasi'
      };
    }

    const kode = item.kode_booking || item.id;
    const nama = item.user?.name || '-';

    if (confirmDialog.type === 'confirm') {
      const belumBayar = !item.order_id;
      return {
        title: 'Konfirmasi Booking',
        message: belumBayar
          ? `Booking ${kode} milik ${nama} belum memiliki transaksi pembayaran. Konfirmasi ditolak untuk mencegah tiket lolos tanpa bayar.`
          : `Konfirmasi booking ${kode} milik ${nama}? Sistem akan memverifikasi pembayaran terlebih dahulu.`,
        variant: belumBayar ? 'danger' : 'primary',
        confirmLabel: 'Konfirmasi'
      };
    }

    if (confirmDialog.type === 'checkin') {
      return {
        title: 'Konfirmasi Check-in',
        message: `Check-in pendaki ${nama}?`,
        variant: 'primary',
        confirmLabel: 'Check-in'
      };
    }

    if (confirmDialog.type === 'checkout') {
      return {
        title: 'Konfirmasi Check-out',
        message: `Check-out pendaki ${nama}?`,
        variant: 'danger',
        confirmLabel: 'Check-out'
      };
    }

    return {
      title: 'Batalkan Tiket',
      message: `Batalkan tiket ${kode} milik ${nama}?\n\nKuota dan stok peralatan akan dikembalikan.`,
      variant: 'danger',
      confirmLabel: 'Batalkan Tiket'
    };
  };

  const submitConfirm = async () => {
    const { type, item } = confirmDialog;
    if (!type || !item) return;

    if (type === 'confirm' && !item.order_id) {
      showFeedback('danger', 'Belum Dibayar', 'Booking belum memiliki transaksi pembayaran. Konfirmasi dibatalkan.');
      return;
    }

    setConfirmLoading(true);
    setProcessingId(item.id);

    try {

      if (type === 'confirm') {
        await confirmBooking(item.id);
        showFeedback(
          'success',
          'Booking Dikonfirmasi',
          `Booking ${item.kode_booking || item.id} berhasil dikonfirmasi.`
        );
      } else if (type === 'checkin') {
        await checkinBooking(item.id);
        showFeedback(
          'success',
          'Check-in Berhasil',
          `Pendaki ${item.user?.name || '-'} berhasil check-in.`
        );
      } else if (type === 'checkout') {
        await checkoutBooking(item.id);
        showFeedback(
          'success',
          'Check-out Berhasil',
          `Pendaki ${item.user?.name || '-'} berhasil check-out.`
        );
      } else {
        await cancelBooking(item.id, { alasan: reasonText.trim() });
        showFeedback(
          'success',
          'Tiket Dibatalkan',
          `Tiket ${item.kode_booking || item.id} berhasil dibatalkan.`
        );
      }

      setConfirmDialog({ open: false, type: null, item: null });
      setReasonText('');
      await fetchBookings();

    } catch (err) {

      console.log(err.response?.data);

      setConfirmDialog({ open: false, type: null, item: null });
      showFeedback(
        'danger',
        'Aksi gagal',
        ambilPesanError(err, 'Aksi gagal')
      );
    } finally {
      setConfirmLoading(false);
      setProcessingId(null);
    }
  };

  // =========================
  // FILTER DATA
  // =========================
  const dataTerfilter = daftarPendaki.filter((item) => {

    const nama =
      item.user?.name?.toLowerCase() || '';

    const email =
      item.user?.email?.toLowerCase() || '';

    const kode =
      (item.kode_booking || item.order_id || '').toLowerCase();

    const tanggal =
      item.tanggal_naik || '';

    const keyword = searchTerm.toLowerCase();

    return (
      (nama.includes(keyword) ||
        email.includes(keyword) ||
        kode.includes(keyword)) &&

      (filterTanggal === '' ||
        tanggal === filterTanggal)
    );
  });

  // =========================
  // STATUS BADGE
  // =========================
  const getStatusBadge = (status) => {

    switch (status) {

      case 'pending':
        return 'bg-yellow-100 text-yellow-700';

      case 'confirmed':
        return 'bg-blue-100 text-blue-700';

      case 'checkin':
        return 'bg-green-100 text-green-700';

      case 'completed':
        return 'bg-gray-200 text-gray-700';

      case 'cancelled':
        return 'bg-red-100 text-red-700';

      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const renderAksi = (item) => {
    const sedangProses = processingId === item.id;

    if (sedangProses) {
      return (
        <Loader2 size={22} className="text-[#24426d] animate-spin" />
      );
    }

    // Tombol batal (untuk tiket yang datanya tidak valid).
    const tombolBatal = (
      <button
        onClick={() => openConfirm('cancel', item)}
        className="text-red-500 hover:scale-110"
        title="Batalkan tiket"
      >
        <XCircle size={22} />
      </button>
    );

    // Belum dibayar / belum dikonfirmasi
    if (item.status === 'pending') {
      return (
        <>
          <button
            onClick={() => openConfirm('confirm', item)}
            className="text-blue-600 hover:scale-110"
            title="Konfirmasi booking"
          >
            <BadgeCheck size={22} />
          </button>
          {tombolBatal}
        </>
      );
    }

    // Sudah selesai
    if (item.status === 'completed' || item.checkout_at) {
      return (
        <span
          className="text-green-600"
          title={`Selesai ${item.checkout_at ? new Date(item.checkout_at).toLocaleString('id-ID') : ''}`}
        >
          <CheckCircle size={22} />
        </span>
      );
    }

    // Sudah check-in, belum checkout
    if (item.checkin_at) {
      return (
        <>
          <button
            onClick={() => openConfirm('checkout', item)}
            className="text-red-600 hover:scale-110"
            title="Checkout pendaki"
          >
            <LogOut size={22} />
          </button>
          {tombolBatal}
        </>
      );
    }

    // Sudah dikonfirmasi, belum check-in
    if (item.status === 'confirmed') {
      return (
        <>
          <button
            onClick={() => openConfirm('checkin', item)}
            className="text-green-600 hover:scale-110"
            title="Check-in pendaki"
          >
            <CheckCircle size={22} />
          </button>
          {tombolBatal}
        </>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6 p-2">

      {/* TITLE */}
      <h1 className="text-4xl font-bold text-[#24426d] mb-8">
        Kelola Pendaki
      </h1>

      {/* FILTER */}
      <div className="grid grid-cols-2 gap-4 mb-8">

        {/* SEARCH */}
        <div className="relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            size={20}
          />

          <input
            type="text"
            placeholder="Cari Nama / Email / Kode Booking..."
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-full"
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(e.target.value)
            }
          />
        </div>

        {/* DATE */}
        <div className="relative">
          <Calendar
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            size={20}
          />

          <input
            type="date"
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-full"
            value={filterTanggal}
            onChange={(e) =>
              setFilterTanggal(e.target.value)
            }
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="w-full">

        {/* HEADER */}
        <div className="grid grid-cols-7 bg-[#b9d1f1] p-4 rounded-full mb-6 shadow-sm">
          <div className="text-center font-bold">Nama</div>
          <div className="text-center font-bold">Email</div>
          <div className="text-center font-bold">Basecamp</div>
          <div className="text-center font-bold">Tanggal</div>
          <div className="text-center font-bold">Total</div>
          <div className="text-center font-bold">Status</div>
          <div className="text-center font-bold">Aksi</div>
        </div>

        {/* DATA */}
        <div className="space-y-4">

          {loading ? (

            <div className="text-center py-20 text-gray-400 flex flex-col items-center gap-3">
              <Loader2 size={40} className="animate-spin" />
              Memuat data pendaki...
            </div>

          ) : dataTerfilter.length > 0 ? (

            dataTerfilter.map((item) => (

              <div
                key={item.id}
                className="grid grid-cols-7 bg-white border-4 border-[#b9d1f1] p-4 rounded-full items-center shadow-sm"
              >

                {/* NAMA */}
                <div className="text-center font-bold">
                  {item.user?.name || '-'}
                </div>

                {/* EMAIL / KODE */}
                <div className="text-center text-sm truncate px-2">
                  <div className="truncate">{item.user?.email || '-'}</div>
                  <div className="text-[10px] text-gray-400 font-semibold truncate">
                    {item.kode_booking || item.order_id || '-'}
                  </div>
                </div>

                {/* BASECAMP */}
                <div className="text-center">
                  {item.basecamp?.nama || '-'}
                </div>

                {/* TANGGAL */}
                <div className="text-center">
                  {item.tanggal_naik || '-'}
                </div>

                {/* TOTAL */}
                <div className="text-center">
                  Rp {Number(item.total_price || 0).toLocaleString('id-ID')}
                </div>

                {/* STATUS */}
                <div className="text-center">
                  <span
                    className={`px-4 py-1 rounded-full text-xs font-bold uppercase ${getStatusBadge(item.status)}`}
                  >
                    {item.status}
                  </span>

                  {item.status === 'pending' && !item.order_id && (
                    <div className="text-[10px] text-red-500 font-bold mt-1 uppercase">
                      Belum bayar
                    </div>
                  )}

                  {item.status === 'pending' && item.order_id && (
                    <div className="text-[10px] text-amber-600 font-bold mt-1 uppercase">
                      Perlu verifikasi bayar
                    </div>
                  )}

                  {item.checkin_at && !item.checkout_at && (
                    <div className="text-[10px] text-green-600 font-bold mt-1 uppercase">
                      Sedang mendaki
                    </div>
                  )}
                </div>

                {/* AKSI */}
                <div className="flex justify-center gap-3">
                  {renderAksi(item)}
                </div>
              </div>
            ))

          ) : (

            <div className="text-center py-20 text-gray-400 italic">
              Tidak ada data booking
            </div>
          )}
        </div>
      </div>

      {/* DIALOG KONFIRMASI AKSI */}
      <AppDialog
        open={confirmDialog.open}
        variant={getConfirmConfig().variant}
        title={getConfirmConfig().title}
        message={getConfirmConfig().message}
        confirmLabel={getConfirmConfig().confirmLabel}
        cancelLabel="Batal"
        loading={confirmLoading}
        confirmDisabled={confirmDialog.type === 'confirm' && !confirmDialog.item?.order_id}
        onConfirm={submitConfirm}
        onCancel={closeConfirm}
      >
        {confirmDialog.type === 'confirm' && (
          <div className={`rounded-2xl border px-4 py-3 text-sm ${confirmDialog.item?.order_id ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
            {confirmDialog.item?.order_id ? (
              <p><span className="font-semibold">Catatan:</span> Konfirmasi hanya akan berhasil jika pembayaran sudah lunas (diverifikasi ke Midtrans).</p>
            ) : (
              <p><span className="font-semibold">Tidak bisa dikonfirmasi.</span> Booking ini belum memiliki transaksi pembayaran. Minta pendaki menyelesaikan pembayaran terlebih dahulu.</p>
            )}
          </div>
        )}

        {confirmDialog.type === 'cancel' && (
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
              Alasan Pembatalan (opsional)
            </label>

            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Tulis alasan pembatalan..."
              className="w-full p-3 rounded-2xl border border-gray-200 outline-none focus:border-[#24426d] resize-none text-sm"
            />
          </div>
        )}
      </AppDialog>

      {/* DIALOG FEEDBACK */}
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
    </div>
  );
};

export default KelolaPendaki;
