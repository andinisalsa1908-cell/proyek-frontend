import React from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const REQUEST_STATUSES = [
  { key: 'pending', label: 'Pending', color: '#d97706' },
  { key: 'approved', label: 'Approved', color: '#16a34a' },
  { key: 'rejected', label: 'Rejected', color: '#dc2626' },
];

const toNumberMap = (value) => {
  if (!value) return {};

  if (Array.isArray(value)) {
    return value.reduce((acc, item) => {
      const key = item?.status ?? item?.name ?? item?.month;
      if (key !== undefined && key !== null) {
        acc[key] = Number(item?.count ?? item?.value ?? 0);
      }
      return acc;
    }, {});
  }

  if (typeof value === 'object') {
    return Object.entries(value).reduce((acc, [key, val]) => {
      acc[key] = Number(val || 0);
      return acc;
    }, {});
  }

  return {};
};

const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID');

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #e5e7eb',
  fontSize: 12,
  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
};

const ChartSection = ({ stats = {}, chart = null }) => {
  const growthMap = toNumberMap(chart?.user_growth);
  const hasGrowthData = Object.keys(growthMap).length > 0;

  const userGrowth = MONTHS.map((name, index) => ({
    name,
    user: Number(growthMap[index + 1] || 0),
  }));

  const roleMap = toNumberMap(chart?.role_distribution);

  const distribution = [
    {
      name: 'User',
      value: Number(roleMap.user ?? stats.total_users ?? 0),
    },
    {
      name: 'Admin Gunung',
      value: Number(roleMap.admin_gunung ?? stats.total_admin_gunung ?? 0),
    },
    {
      name: 'Admin Basecamp',
      value: Number(roleMap.admin_basecamp ?? stats.total_admin_basecamp ?? 0),
    },
  ];

  const requestData = REQUEST_STATUSES.map((status) => ({
    key: status.key,
    name: status.label,
    value: Number(stats[`${status.key}_requests`] ?? 0),
    color: status.color,
  }));

  const totalRequests = requestData.reduce((sum, item) => sum + item.value, 0);
  const pending = Number(stats.pending_requests ?? 0);
  const approved = Number(stats.approved_requests ?? 0);
  const rejected = Number(stats.rejected_requests ?? 0);
  const processed = approved + rejected;
  const approvalRate = processed > 0 ? Math.round((approved / processed) * 100) : 0;

  return (
    <div className="space-y-6">

      {/* BARIS 1: TREN USER + STATUS PERMINTAAN */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <div className="xl:col-span-2 bg-white border border-[#dbe8f7] rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="font-bold text-[#24426d]">Pertumbuhan User per Bulan</h3>
            <p className="text-xs text-gray-400 mt-1">Jumlah user baru berdasarkan bulan registrasi.</p>
          </div>

          {hasGrowthData ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={userGrowth} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="userGrowthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#24426d" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#24426d" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                    formatter={(value) => [formatNumber(value), 'User']}
                  />
                  <Area
                    type="monotone"
                    dataKey="user"
                    stroke="#24426d"
                    strokeWidth={2}
                    fill="url(#userGrowthFill)"
                    dot={{ r: 2.5, fill: '#24426d', strokeWidth: 0 }}
                    activeDot={{ r: 4 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-gray-400 italic">
              Data pertumbuhan user belum tersedia.
            </div>
          )}
        </div>

        <div className="bg-white border border-[#dbe8f7] rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="font-bold text-[#24426d]">Status Permintaan</h3>
            <p className="text-xs text-gray-400 mt-1">Sebaran status pengajuan admin.</p>
          </div>

          <div className="relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={requestData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={2}
                  stroke="none"
                >
                  {requestData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [formatNumber(value), 'Permintaan']}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-[#24426d]">
                {formatNumber(totalRequests)}
              </span>
              <span className="text-[11px] text-gray-400">Total</span>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {requestData.map((item) => (
              <div key={item.key} className="flex items-center justify-between text-sm">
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

      {/* BARIS 2: DISTRIBUSI PENGGUNA + RINGKASAN PERMINTAAN */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <div className="xl:col-span-2 bg-white border border-[#dbe8f7] rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="font-bold text-[#24426d]">Distribusi Pengguna</h3>
            <p className="text-xs text-gray-400 mt-1">Perbandingan user, admin gunung, dan admin basecamp.</p>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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

        <div className="bg-white border border-[#dbe8f7] rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="font-bold text-[#24426d]">Ringkasan Permintaan</h3>
            <p className="text-xs text-gray-400 mt-1">Rekap pengajuan yang sudah diproses dan yang menunggu.</p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Total permintaan</span>
              <span className="font-semibold text-[#24426d]">{formatNumber(totalRequests)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Menunggu</span>
              <span className="font-semibold text-amber-600">{formatNumber(pending)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Disetujui</span>
              <span className="font-semibold text-green-600">{formatNumber(approved)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Ditolak</span>
              <span className="font-semibold text-red-600">{formatNumber(rejected)}</span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2 text-sm">
              <span className="text-gray-500">Tingkat persetujuan</span>
              <span className="font-bold text-[#24426d]">{approvalRate}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#24426d] transition-all"
                style={{ width: `${approvalRate}%` }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Dari {formatNumber(processed)} permintaan yang sudah diproses.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default ChartSection;
