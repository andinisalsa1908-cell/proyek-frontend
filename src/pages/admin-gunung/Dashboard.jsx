import React, { useEffect, useState } from "react";
import {
  Mountain,
  Tent,
  CalendarCheck,
  CheckCircle2,
  BadgeCheck,
  UserCheck,
  Wallet,
} from "lucide-react";

import StatCard from "../../components/admin-gunung/StatCard";
import ChartSection from "../../components/admin-gunung/ChartSection";
import { getDashboard } from "../../services/admin-gunung/adminGunungService";

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");

const formatRupiah = (number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(number || 0);

const AdminGunungDashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        const res = await getDashboard();

        if (!active) return;

        setData(res.data?.data || null);
      } catch (err) {
        if (!active) return;
        console.log("ERROR:", err.response?.data);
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

  const totalGunung = Number(data.total_gunung || 0);
  const totalBasecamp = Number(data.total_basecamp || 0);
  const totalBookings = Number(data.total_bookings || 0);
  const confirmedBookings = Number(data.confirmed_bookings || 0);
  const completedBookings = Number(data.completed_bookings || 0);
  const adminBasecampAktif = Number(data.admin_basecamp_aktif || 0);

  const cards = [
    {
      title: "Total Gunung",
      value: formatNumber(totalGunung),
      hint: "Gunung terdaftar",
      icon: Mountain,
    },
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
      title: "Admin Basecamp Aktif",
      value: formatNumber(adminBasecampAktif),
      hint: "Admin basecamp aktif",
      icon: UserCheck,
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
          Dashboard Admin Gunung
        </h1>
        <p className="text-gray-500 mt-2">
          Ringkasan data gunung, basecamp, dan aktivitas booking.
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

export default AdminGunungDashboard;
