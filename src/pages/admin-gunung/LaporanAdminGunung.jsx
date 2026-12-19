import React, { useEffect, useState } from "react";
import { Calendar, Download } from "lucide-react";

import {
  getReports,
  downloadReportPDF
} from "../../services/admin-gunung/adminGunungService";

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const labelTingkatKesulitan = {
  mudah: "Mudah",
  sedang: "Sedang",
  sulit: "Sulit",
};

const Laporan = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedFilter, setAppliedFilter] = useState({ from: "", to: "" });

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    fetchReports(appliedFilter);
  }, [appliedFilter]);

  const fetchReports = async (filter) => {
    try {
      setLoading(true);
      setError("");

      const params = {};
      if (filter.from) params.from = filter.from;
      if (filter.to) params.to = filter.to;

      const res = await getReports(params);
      const report = res.data.data || {};

      setData({
        summary: report.summary || {},
        bookings_by_status: report.bookings_by_status || {},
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

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setAppliedFilter({ from, to });
  };

  const handleResetFilter = () => {
    setFrom("");
    setTo("");
    setAppliedFilter({ from: "", to: "" });
  };

  const handleDownload = async () => {
    try {
      setExporting(true);
      setExportError("");

      const params = {};
      if (appliedFilter.from) params.from = appliedFilter.from;
      if (appliedFilter.to) params.to = appliedFilter.to;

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

  if (loading) {
    return (
      <div className="text-center py-10 text-gray-400">
        Loading...
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 p-2">
        <h1 className="text-4xl font-bold text-[#24426d] mb-8">
          Laporan Admin Gunung
        </h1>
        <div className="px-5 py-4 rounded-2xl text-white font-medium shadow-md bg-red-500">
          {error}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-10 text-gray-400">
        Tidak ada data laporan
      </div>
    );
  }

  const summary = data.summary;
  const statusBooking = data.bookings_by_status;
  const daftarGunung = data.gunung_data;

  const stats = [
    { label: "Total Gunung", value: summary.total_gunung },
    { label: "Gunung Aktif", value: summary.gunung_aktif },
    { label: "Gunung Tidak Aktif", value: summary.gunung_tidak_aktif },
    { label: "Total Basecamp", value: summary.total_basecamp },
    { label: "Total Galeri", value: summary.total_galeri },
    { label: "Total Booking", value: summary.total_bookings },
    { label: "Total Pendapatan", value: formatRupiah(summary.total_income) },
    { label: "Total Request", value: summary.total_request },
  ];

  const statusItems = [
    { label: "Pending", value: statusBooking.pending, color: "bg-yellow-100 text-yellow-700" },
    { label: "Confirmed", value: statusBooking.confirmed, color: "bg-blue-100 text-blue-700" },
    { label: "Completed", value: statusBooking.completed, color: "bg-green-100 text-green-700" },
    { label: "Cancelled", value: statusBooking.cancelled, color: "bg-red-100 text-red-700" },
  ];

  return (
    <div className="space-y-6 p-2">

      {/* TITLE */}
      <h1 className="text-4xl font-bold text-[#24426d] mb-8">
        Laporan Admin Gunung
      </h1>

      {/* FILTER */}
      <form
        onSubmit={handleFilterSubmit}
        className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-[30px] border border-gray-100 shadow-sm"
      >
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-5 py-2">
          <Calendar size={18} className="text-[#24426d]" />
          <input
            type="date"
            className="bg-transparent outline-none text-sm text-gray-700 font-bold"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span className="text-gray-400 font-bold px-2">s/d</span>
          <input
            type="date"
            className="bg-transparent outline-none text-sm text-gray-700 font-bold"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="bg-[#24426d] text-white px-6 py-2 rounded-full font-bold text-sm hover:bg-[#1a3152]"
        >
          Terapkan Filter
        </button>

        <button
          type="button"
          onClick={handleResetFilter}
          className="bg-gray-200 text-[#24426d] px-6 py-2 rounded-full font-bold text-sm hover:bg-gray-300"
        >
          Reset
        </button>

        <span className="text-xs text-gray-500">
          Filter berdasarkan tanggal naik
        </span>
      </form>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">

        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
          />
        ))}

      </div>

      {/* STATUS BOOKING */}
      <div className="bg-white p-6 rounded-[30px] shadow-lg border-4 border-[#b9d1f1]">
        <h2 className="text-[#24426d] font-bold text-sm mb-4 uppercase tracking-widest">
          Status Booking
        </h2>

        <div className="flex flex-wrap gap-4">
          {statusItems.map((item) => (
            <span
              key={item.label}
              className={`px-5 py-2 rounded-full text-xs font-bold ${item.color}`}
            >
              {item.label}: {item.value ?? 0}
            </span>
          ))}
        </div>
      </div>

      {/* TABLE PER GUNUNG */}
      <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#b9d1f1] text-[#24426d]">
                {[
                  "Nama Gunung",
                  "Lokasi",
                  "Status",
                  "Tingkat Kesulitan",
                  "Ketinggian",
                  "Basecamp",
                  "Galeri",
                  "Booking",
                  "Pendapatan",
                ].map((head) => (
                  <th
                    key={head}
                    className="px-4 py-4 text-center font-black uppercase text-xs tracking-wider"
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {daftarGunung.length > 0 ? (
                daftarGunung.map((gunung) => (
                  <tr key={gunung.id}>
                    <td className="px-4 py-4 text-center font-bold text-[#24426d]">
                      {gunung.nama}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {gunung.lokasi}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span
                        className={`px-4 py-1 rounded-full text-xs font-bold ${
                          gunung.status
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {gunung.status ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      {gunung.tingkat_kesulitan
                        ? labelTingkatKesulitan[gunung.tingkat_kesulitan] ||
                          gunung.tingkat_kesulitan
                        : "-"}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {gunung.ketinggian
                        ? `${gunung.ketinggian} mdpl`
                        : "-"}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {gunung.basecamp_count}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {gunung.galeri_count}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {gunung.booking_count}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {formatRupiah(gunung.income)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="py-16 text-center text-gray-400 italic"
                  >
                    Belum ada data gunung
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
          className="flex items-center gap-3 bg-[#e74c3c] text-white font-bold py-4 px-12 rounded-full text-xl shadow-xl hover:bg-[#c0392b] disabled:opacity-60"
        >
          <Download size={24} />
          {exporting ? "Menyiapkan PDF..." : "Export PDF"}
        </button>

      </div>
    </div>
  );
};

/* =========================
   CARD COMPONENT
========================= */
const StatCard = ({ label, value }) => (
  <div className="bg-white p-6 rounded-[30px] text-center shadow-lg border-4 border-[#b9d1f1]">

    <p className="text-[#24426d] font-bold text-xs mb-2 uppercase tracking-widest">
      {label}
    </p>

    <p className="text-2xl md:text-3xl font-black text-[#24426d]">
      {value ?? 0}
    </p>

  </div>
);

export default Laporan;
