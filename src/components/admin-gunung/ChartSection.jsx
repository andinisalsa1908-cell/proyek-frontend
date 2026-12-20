import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID');

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #e5e7eb',
  fontSize: 12,
  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
};

const ChartSection = ({ data }) => {
  if (!data) return null;

  // 🔹 BAR CHART (Statistik utama)
  const dataBar = [
    { name: "Gunung", value: data.total_gunung || 0 },
    { name: "Basecamp", value: data.total_basecamp || 0 },
    { name: "Booking", value: data.total_bookings || 0 },
    { name: "Admin BC", value: data.admin_basecamp_aktif || 0 },
  ];

  // 🔹 PIE CHART (Status Booking)
  const dataPie = [
    { name: "Confirmed", value: data.confirmed_bookings || 0, color: "#24426d" },
    { name: "Completed", value: data.completed_bookings || 0, color: "#f39c12" },
  ];

  const totalBookingStatus = dataPie.reduce((sum, item) => sum + Number(item.value || 0), 0);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

      {/* 🔹 BAR CHART */}
      <div className="xl:col-span-2 bg-white border border-[#dbe8f7] rounded-2xl p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="font-bold text-[#24426d]">Statistik Admin Gunung</h3>
          <p className="text-xs text-gray-400 mt-1">
            Jumlah gunung, basecamp, booking, dan admin basecamp aktif.
          </p>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dataBar} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: '#6b7280' }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: '#6b7280' }}
                width={40}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [formatNumber(value), 'Jumlah']}
              />
              <Bar dataKey="value" fill="#24426d" radius={[6, 6, 0, 0]} barSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 🔹 PIE CHART */}
      <div className="bg-white border border-[#dbe8f7] rounded-2xl p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="font-bold text-[#24426d]">Status Booking</h3>
          <p className="text-xs text-gray-400 mt-1">Perbandingan booking confirmed dan selesai.</p>
        </div>

        <div className="relative h-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={dataPie}
                innerRadius={54}
                outerRadius={78}
                paddingAngle={2}
                stroke="none"
                dataKey="value"
              >
                {dataPie.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [formatNumber(value), 'Booking']}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-[#24426d]">
              {formatNumber(totalBookingStatus)}
            </span>
            <span className="text-[11px] text-gray-400">Total</span>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {dataPie.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-gray-600">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold text-[#24426d]">
                {formatNumber(item.value)}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default ChartSection;
