import React, { useEffect, useState } from "react";
import {
  Tent,
  CalendarCheck,
  CheckCircle2,
  BadgeCheck,
  Clock3,
  LogIn,
  Users,
  Wallet,
} from "lucide-react";

import StatCard from "../../components/admin-basecamp/StatCard";
import ChartSection from "../../components/admin-basecamp/ChartSection";

// 🔹 SERVICE
import { getDashboard } from "../../services/admin-basecamp/adminBasecampService";

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");

const formatRupiah = (number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(number || 0);

const AdminBasecampDashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        const res = await getDashboard();

        if (!active) return;

        // ✅ sesuai response backend
        setData(res.data?.data || null);
      } catch (err) {
        if (!active) return;
        console.log(err.response?.data);
        setError("Gagal memuat data dashboard.");
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
        {error}
      </p>
    );
  }

  if (!data) {
    return <p className="py-10 text-gray-400 italic">Memuat dashboard...</p>;
  }

  const totalBasecamp = Number(data.total_basecamp || 0);
  const totalBookings = Number(data.total_bookings || 0);
  const confirmedBookings = Number(data.confirmed_bookings || 0);
  const completedBookings = Number(data.completed_bookings || 0);
  const pendingBookings = Number(data.pending_bookings || 0);
  const checkin = Number(data.checkin || 0);
  const pendakiAktif = Number(data.pendaki_aktif || 0);

  const cards = [
    {
      title: "Total Basecamp",
      value: formatNumber(totalBasecamp),
      hint: "Basecamp terdaftar",
      icon: Tent,
    },
    {
      title: "Total Booking",
      value: formatNumber(totalBookings),
      hint: "Semua booking",
      icon: CalendarCheck,
    },
    {
      title: "Booking Confirmed",
      value: formatNumber(confirmedBookings),
      hint: "Booking terkonfirmasi",
      icon: CheckCircle2,
    },
    {
      title: "Booking Selesai",
      value: formatNumber(completedBookings),
      hint: "Booking selesai",
      icon: BadgeCheck,
    },
    {
      title: "Pending Booking",
      value: formatNumber(pendingBookings),
      hint: pendingBookings > 0 ? "Perlu ditindaklanjuti" : "Tidak ada antrean",
      icon: Clock3,
      accent: pendingBookings > 0,
    },
    {
      title: "Check In",
      value: formatNumber(checkin),
      hint: "Pendaki sudah check-in",
      icon: LogIn,
    },
    {
      title: "Pendaki Aktif",
      value: formatNumber(pendakiAktif),
      hint: "Sedang mendaki",
      icon: Users,
    },
    {
      title: "Total Income",
      value: formatRupiah(data.total_income),
      hint: "Pendapatan tercatat",
      icon: Wallet,
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-[#24426d]">
          Dashboard Admin Basecamp
        </h1>
        <p className="text-gray-500 mt-2">
          Ringkasan data basecamp, booking, dan pendapatan.
        </p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
        {cards.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            hint={item.hint}
            icon={item.icon}
            accent={item.accent}
          />
        ))}
      </div>

      {/* ANALITIK */}
      <ChartSection data={data} />
    </div>
  );
};

export default AdminBasecampDashboard;
