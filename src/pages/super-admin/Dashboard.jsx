import React, { useEffect, useState } from 'react';
import { Users, ShieldCheck, Mountain, Tent, Clock3, CheckCircle2 } from 'lucide-react';

import StatCard from '../../components/super-admin/StatCard';
import ChartSection from '../../components/super-admin/ChartSection';
import { getDashboard, getDashboardCharts } from '../../services/super-admin/superAdminService';

const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID');

const SuperAdminDashboard = () => {
  const [data, setData] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        const [dashboardRes, chartRes] = await Promise.all([
          getDashboard(),
          getDashboardCharts().catch(() => null),
        ]);

        if (!active) return;

        setData(dashboardRes.data?.data || null);
        setChartData(chartRes?.data?.data || null);
      } catch (err) {
        if (!active) return;
        console.log("ERROR:", err.response?.data);
        setError('Gagal memuat data dashboard.');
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

  const adminGunung = Number(data.total_admin_gunung || 0);
  const adminBasecamp = Number(data.total_admin_basecamp || 0);
  const pending = Number(data.pending_requests || 0);
  const approved = Number(data.approved_requests || 0);
  const rejected = Number(data.rejected_requests || 0);

  const cards = [
    {
      title: 'Total User',
      value: formatNumber(data.total_users),
      hint: 'Akun terdaftar',
      icon: Users,
    },
    {
      title: 'Total Admin',
      value: formatNumber(adminGunung + adminBasecamp),
      hint: `${formatNumber(adminGunung)} gunung · ${formatNumber(adminBasecamp)} basecamp`,
      icon: ShieldCheck,
    },
    {
      title: 'Total Gunung',
      value: formatNumber(data.total_gunung),
      hint: 'Gunung terdaftar',
      icon: Mountain,
    },
    {
      title: 'Total Basecamp',
      value: formatNumber(data.total_basecamp),
      hint: 'Basecamp terdaftar',
      icon: Tent,
    },
    {
      title: 'Pending Request',
      value: formatNumber(pending),
      hint: pending > 0 ? 'Perlu ditinjau' : 'Tidak ada antrean',
      icon: Clock3,
      accent: pending > 0,
    },
    {
      title: 'Approved Request',
      value: formatNumber(approved),
      hint: `${formatNumber(rejected)} request ditolak`,
      icon: CheckCircle2,
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-[#24426d]">
          Dashboard Super Admin
        </h1>
        <p className="text-gray-500 mt-2">
          Ringkasan data platform dan aktivitas permintaan admin.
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
      <ChartSection stats={data} chart={chartData} />
    </div>
  );
};

export default SuperAdminDashboard;
