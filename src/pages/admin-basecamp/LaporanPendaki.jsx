import React, { useEffect, useState } from 'react';
import { Calendar, Filter } from 'lucide-react';

// 🔹 SERVICES
import {
  getReports,
  downloadReportPdf
} from '../../services/admin-basecamp/adminBasecampService';
import AppDialog from '../../components/common/AppDialog';

const LaporanPendaki = () => {

  // =========================
  // STATE
  // =========================
  const [laporan, setLaporan] = useState([]);
  const [summary, setSummary] = useState({});

  const [loading, setLoading] = useState(true);

  // FILTER
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Dialog feedback
  const [feedback, setFeedback] = useState({
    open: false,
    variant: 'success',
    title: '',
    message: ''
  });

  const showFeedback = (variant, title, message = '') => {
    setFeedback({ open: true, variant, title, message });
  };

  const closeFeedback = () => {
    setFeedback((prev) => ({ ...prev, open: false }));
  };

  // =========================
  // FETCH REPORTS
  // =========================
  const buildParams = () => {

    const params = {};

    if (startDate) params.from = startDate;
    if (endDate) params.to = endDate;

    return params;
  };

  useEffect(() => {

    fetchReports();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  const fetchReports = async () => {

    try {

      setLoading(true);

      const res = await getReports(buildParams());

      console.log("REPORTS:", res.data);

      setLaporan(
        res.data.data?.data || res.data.data || []
      );

      // Ringkasan dari backend (total_income, total_bookings, dll).
      setSummary(res.data.summary || {});

    } catch (err) {

      console.log(err.response?.data);

    } finally {

      setLoading(false);
    }
  };

  // =========================
  // STATS
  // =========================
  const stats = [

    {
      label: 'Total Booking',
      value: laporan.length
    },

    {
      label: 'Check-in',
      value: laporan.filter(
        (i) => i.status === 'checkin'
      ).length
    },

    {
      label: 'Selesai',
      value: laporan.filter(
        (i) => i.status === 'completed'
      ).length
    },

    {
      label: 'Pending',
      value: laporan.filter(
        (i) => i.status === 'pending'
      ).length
    },
  ];

  // =========================
  // EXPORT PDF
  // =========================
  const handleExportPdf = async () => {

    try {

      const res = await downloadReportPdf(buildParams());

      const url = window.URL.createObjectURL(
        new Blob([res.data])
      );

      const link = document.createElement('a');

      link.href = url;

      link.setAttribute(
        'download',
        'laporan-pendaki.pdf'
      );

      document.body.appendChild(link);

      link.click();

    } catch (err) {

      console.log(err);

      if (err.response?.data instanceof Blob) {

        const text = await err.response.data.text();

        console.log("PDF ERROR:", JSON.parse(text));
      }

      showFeedback(
        'danger',
        'Gagal export PDF',
        'Laporan PDF gagal dibuat. Silakan coba lagi.'
      );
    }
  };

  const formatRupiah = (value) =>
    `Rp ${Number(value || 0).toLocaleString('id-ID')}`;

  // =========================
  // STATUS COLOR
  // =========================
  const getStatusColor = (status) => {

    switch (status) {

      case 'pending':
        return 'text-yellow-600';

      case 'confirmed':
        return 'text-blue-600';

      case 'checkin':
        return 'text-green-600';

      case 'completed':
        return 'text-gray-700';

      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className="space-y-6 p-2">

      {/* TITLE */}
      <h1 className="text-4xl font-bold text-[#24426d] mb-8">
        Laporan Pendakian
      </h1>

      {/* FILTER */}
      <div className="flex flex-wrap gap-4 mb-8 items-center bg-white p-4 rounded-[30px] border border-gray-100 shadow-sm">

        {/* DATE */}
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-5 py-2">

          <Calendar
            size={18}
            className="text-[#24426d]"
          />

          <input
            type="date"
            className="bg-transparent outline-none text-sm text-gray-700 font-bold"
            value={startDate}
            onChange={(e) =>
              setStartDate(e.target.value)
            }
          />

          <span className="text-gray-400 font-bold px-2">
            s/d
          </span>

          <input
            type="date"
            className="bg-transparent outline-none text-sm text-gray-700 font-bold"
            value={endDate}
            onChange={(e) =>
              setEndDate(e.target.value)
            }
          />
        </div>

        {/* RESET */}
        <button
          onClick={() => {

            setStartDate('');
            setEndDate('');
          }}
          className="bg-[#24426d] text-white px-8 py-2 rounded-full font-bold flex items-center gap-2 hover:bg-[#1a3152]"
        >
          Reset
          <Filter size={16} />
        </button>
      </div>

      {/* STAT */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">

        {stats.map((item, idx) => (

          <div
            key={idx}
            className="bg-white p-6 rounded-[30px] text-center shadow-lg border-4 border-[#b9d1f1]"
          >

            <p className="text-[#24426d] font-bold text-xs mb-2 uppercase tracking-widest">
              {item.label}
            </p>

            <p className="text-5xl font-black text-[#24426d]">
              {item.value}
            </p>
          </div>
        ))}

        {/* TOTAL PENDAPATAN */}
        <div className="bg-[#24426d] p-6 rounded-[30px] text-center shadow-lg border-4 border-[#b9d1f1] col-span-2 md:col-span-1">
          <p className="text-white/80 font-bold text-xs mb-2 uppercase tracking-widest">
            Total Pendapatan
          </p>

          <p className="text-3xl font-black text-white break-words">
            {formatRupiah(summary.total_income)}
          </p>
        </div>
      </div>

      {/* TABLE */}
      <div className="w-full">

        {/* HEADER */}
        <div className="grid grid-cols-5 bg-[#b9d1f1] p-5 rounded-full mb-6 shadow-sm">

          {[
            'Pendaki',
            'Basecamp',
            'Tanggal',
            'Status',
            'Total'
          ].map((h) => (

            <div
              key={h}
              className="text-center font-black text-[#24426d] uppercase text-xs tracking-wider"
            >
              {h}
            </div>
          ))}
        </div>

        {/* CONTENT */}
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">

          {loading ? (

            <div className="text-center py-10 text-gray-400">
              Loading...
            </div>

          ) : laporan.length > 0 ? (

            laporan.map((item) => (

              <div
                key={item.id}
                className="grid grid-cols-5 bg-white border-4 border-[#b9d1f1] p-4 rounded-full items-center shadow-sm"
              >

                {/* USER */}
                <div className="text-center font-bold text-gray-700">
                  {item.user?.name || '-'}
                </div>

                {/* BASECAMP */}
                <div className="text-center font-bold text-[#24426d]">
                  {item.basecamp?.nama || '-'}
                </div>

                {/* DATE */}
                <div className="text-center font-bold text-gray-700">
                  {item.created_at
                    ? new Date(
                        item.created_at
                      ).toLocaleDateString()
                    : '-'}
                </div>

                {/* STATUS */}
                <div
                  className={`text-center font-black uppercase ${getStatusColor(item.status)}`}
                >
                  {item.status}
                </div>

                {/* TOTAL */}
                <div className="text-center font-black text-lg text-[#24426d]">
                  {formatRupiah(item.total_price ?? item.total_harga)}
                </div>
              </div>
            ))

          ) : (

            <div className="text-center py-20 text-gray-400 italic bg-gray-50 rounded-[40px] border-2 border-dashed">
              Tidak ada data laporan.
            </div>
          )}
        </div>
      </div>

      {/* ACTION */}
      <div className="flex justify-end gap-5 mt-10">

        <button
          onClick={handleExportPdf}
          className="bg-[#e74c3c] text-white font-bold py-4 px-12 rounded-full text-xl shadow-xl hover:bg-[#c0392b]"
        >
          Export PDF
        </button>

      </div>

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

export default LaporanPendaki;