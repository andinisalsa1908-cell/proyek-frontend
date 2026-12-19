import React, { useEffect, useState } from "react";
import { Calendar, Filter } from "lucide-react";

import {
  getReports,
  downloadReportPDF
} from "../../services/admin-gunung/adminGunungService";

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const Laporan = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FILTER
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    fetchReports();
  }, [startDate, endDate]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};
      if (startDate) params.from = startDate;
      if (endDate) params.to = endDate;

      const res = await getReports(params);
      const report = res.data.data || {};

      setData({
        summary: report.summary || {},
        gunung_data: report.gunung_data || [],
      });

    } catch (err) {
      console.log(err.response?.data);
      setError(
        err.response?.data?.message || "Gagal memuat data laporan"
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      setExporting(true);
      setExportError("");

      const params = {};
      if (startDate) params.from = startDate;
      if (endDate) params.to = endDate;

      const res = await downloadReportPDF(params);

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);

      let filename = "laporan-admin-gunung.pdf";
      const disposition =
        res.headers?.["content-disposition"] ||
        res.headers?.["Content-Disposition"];

      if (disposition) {
        const match = disposition.match(
          /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i
        );
        if (match?.[1]) {
          filename = decodeURIComponent(match[1]);
        }
      }

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (err) {
      let message = "Gagal download PDF";

      if (err.response?.data instanceof Blob) {
        try {
          const parsed = JSON.parse(await err.response.data.text());
          message = parsed.message || message;
        } catch {
          // abaikan jika body bukan JSON
        }
      } else if (err.response?.data?.message) {
        message = err.response.data.message;
      }

      setExportError(message);
    } finally {
      setExporting(false);
    }
  };

  const summary = data?.summary || {};
  const daftarGunung = data?.gunung_data || [];

  const stats = [
    { label: "Total Gunung", value: summary.total_gunung ?? 0 },
    { label: "Total Basecamp", value: summary.total_basecamp ?? 0 },
    { label: "Total Galeri", value: summary.total_galeri ?? 0 },
    { label: "Total Booking", value: summary.total_bookings ?? 0 },
  ];

  return (
    <div className="space-y-6 p-2">

      {/* TITLE */}
      <h1 className="text-4xl font-bold text-[#24426d] mb-8">
        Laporan Admin Gunung
      </h1>

      {/* FILTER */}
      <div className="flex flex-wrap gap-4 mb-8 items-center bg-white p-4 rounded-[30px] border border-gray-100 shadow-sm">

        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-5 py-2">

          <Calendar
            size={18}
            className="text-[#24426d]"
          />

          <input
            type="date"
            className="bg-transparent outline-none text-sm text-gray-700 font-bold"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <span className="text-gray-400 font-bold px-2">
            s/d
          </span>

          <input
            type="date"
            className="bg-transparent outline-none text-sm text-gray-700 font-bold"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <button
          onClick={() => {
            setStartDate("");
            setEndDate("");
          }}
          className="bg-[#24426d] text-white px-8 py-2 rounded-full font-bold flex items-center gap-2 hover:bg-[#1a3152]"
        >
          Reset
          <Filter size={16} />
        </button>

        <span className="text-xs text-gray-500">
          Filter berdasarkan tanggal naik
        </span>
      </div>

      {error && (
        <div className="px-5 py-4 rounded-2xl text-white font-medium shadow-md bg-red-500">
          {error}
        </div>
      )}

      {/* STAT */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">

        {stats.map((item) => (
          <div
            key={item.label}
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
            "Gunung",
            "Status",
            "Basecamp",
            "Booking",
            "Pendapatan"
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
          ) : daftarGunung.length > 0 ? (
            daftarGunung.map((gunung) => (
              <div
                key={gunung.id}
                className="grid grid-cols-5 bg-white border-4 border-[#b9d1f1] p-4 rounded-full items-center shadow-sm"
              >

                {/* GUNUNG */}
                <div className="text-center">
                  <p className="font-bold text-[#24426d]">
                    {gunung.nama}
                  </p>
                  <p className="text-xs text-gray-500">
                    {gunung.lokasi || "-"}
                  </p>
                </div>

                {/* STATUS */}
                <div className="text-center">
                  <span
                    className={`px-4 py-1 rounded-full text-xs font-bold ${
                      gunung.status
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {gunung.status ? "Aktif" : "Nonaktif"}
                  </span>
                </div>

                {/* BASECAMP */}
                <div className="text-center font-bold text-gray-700">
                  {gunung.basecamp_count ?? 0}
                </div>

                {/* BOOKING */}
                <div className="text-center font-bold text-gray-700">
                  {gunung.booking_count ?? 0}
                </div>

                {/* PENDAPATAN */}
                <div className="text-center font-black text-lg text-[#24426d]">
                  {formatRupiah(gunung.income)}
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

      {exportError && (
        <div className="px-5 py-4 rounded-2xl text-white font-medium shadow-md bg-red-500">
          {exportError}
        </div>
      )}

      {/* ACTION */}
      <div className="flex justify-end gap-5 mt-10">

        <button
          onClick={handleDownload}
          disabled={exporting}
          className="bg-[#e74c3c] text-white font-bold py-4 px-12 rounded-full text-xl shadow-xl hover:bg-[#c0392b] disabled:opacity-60"
        >
          {exporting ? "Menyiapkan PDF..." : "Export PDF"}
        </button>

      </div>
    </div>
  );
};

export default Laporan;
