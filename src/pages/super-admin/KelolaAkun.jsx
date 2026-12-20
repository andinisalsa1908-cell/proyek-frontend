import React, { useEffect, useState } from 'react';
import { UserMinus, Trash2, Search } from 'lucide-react';

import AppDialog from '../../components/common/AppDialog';
import Pagination from '../../components/common/Pagination';
import {
  getUsers,
  deleteUser,
  removeUserRole
} from '../../services/super-admin/superAdminService';

const ROLE_OPTIONS = [
  { value: '', label: 'Semua Role' },
  { value: 'user', label: 'User' },
  { value: 'admin_gunung', label: 'Admin Gunung' },
  { value: 'admin_basecamp', label: 'Admin Basecamp' },
  { value: 'super_admin', label: 'Super Admin' },
];

const KelolaAkun = () => {

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);

  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', action: null });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [feedback, setFeedback] = useState({ open: false, variant: 'success', title: '', message: '' });

  // 🔹 FETCH DATA USER
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter, page]);

  const fetchUsers = async () => {
    try {

      setLoading(true);

      const params = { page };
      const keyword = search.trim();

      if (keyword) params.search = keyword;
      if (roleFilter) params.role = roleFilter;

      const res = await getUsers(params);
      const paginator = res.data?.data || {};

      // halaman kosong karena data berkurang → mundur ke halaman terakhir
      if (paginator.last_page && page > paginator.last_page) {
        setPage(paginator.last_page);
        return;
      }

      setUsers(paginator.data || []);
      setMeta({
        current_page: paginator.current_page,
        last_page: paginator.last_page,
        total: paginator.total,
        from: paginator.from,
        to: paginator.to,
      });

    } catch (err) {

      console.log(err.response?.data);
      setUsers([]);
      setMeta(null);

    } finally {

      setLoading(false);

    }
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleRoleChange = (e) => {
    setRoleFilter(e.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('');
    setPage(1);
  };

  // 🔹 DIALOG HELPERS
  const askConfirm = (title, message, action) => {
    setConfirm({ open: true, title, message, action });
  };

  const closeConfirm = () => {
    setConfirm({ open: false, title: '', message: '', action: null });
  };

  const showFeedback = (variant, title, message = '') => {
    setFeedback({ open: true, variant, title, message });
  };

  const closeFeedback = () => {
    setFeedback((prev) => ({ ...prev, open: false }));
  };

  const runConfirm = async () => {
    if (!confirm.action) return;

    try {
      setConfirmLoading(true);
      const result = await confirm.action();
      closeConfirm();
      if (result) showFeedback(result.variant, result.title, result.message);
    } catch (err) {
      console.log(err.response?.data);
      closeConfirm();
      showFeedback(
        'danger',
        'Terjadi kesalahan',
        err.response?.data?.message || 'Aksi gagal, silakan coba lagi.'
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  // 🔹 DELETE USER
  const handleDelete = (id) => {
    askConfirm(
      'Hapus Akun',
      'Yakin ingin menghapus akun ini? Tindakan ini tidak bisa dibatalkan.',
      async () => {
        await deleteUser(id);
        await fetchUsers();
        return { variant: 'success', title: 'Akun dihapus', message: 'User berhasil dihapus.' };
      }
    );
  };

  // 🔹 REMOVE ROLE
  const handleRemove = (id, role) => {
    askConfirm(
      'Hapus Role',
      'Yakin ingin menghapus role dari akun ini?',
      async () => {
        await removeUserRole(id, role);
        await fetchUsers();
        return { variant: 'success', title: 'Role dihapus', message: 'Role berhasil dihapus dari user.' };
      }
    );
  };

  const hasFilter = Boolean(search.trim() || roleFilter);

  return (
    <div className="relative space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-8">

        <h1 className="text-4xl font-bold text-[#24426d]">
          Kelola Akun
        </h1>

      </div>

      {/* FILTER */}
      <div className="bg-white rounded-[30px] border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col md:flex-row gap-3">

          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Cari nama atau email..."
              value={search}
              onChange={handleSearchChange}
              className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d] text-sm"
            />
          </div>

          <select
            value={roleFilter}
            onChange={handleRoleChange}
            className="px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d] bg-white text-sm text-gray-700 md:w-56"
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>

          {hasFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-3 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-semibold text-gray-600 transition-colors"
            >
              Reset
            </button>
          ) : null}

        </div>
      </div>

      {/* TABLE HEADER */}
      <div className="grid grid-cols-5 bg-[#b9d1f1] p-4 rounded-full mb-6 shadow-sm">

        {['Nama', 'Email', 'Role', 'Status', 'Aksi'].map((head) => (

          <div
            key={head}
            className="text-center font-bold text-[#24426d]"
          >
            {head}
          </div>

        ))}

      </div>

      {/* TABLE BODY */}
      <div className="space-y-4">

        {loading ? (

          <div className="text-center py-10 text-gray-400 italic">
            Memuat...
          </div>

        ) : users.length > 0 ? (

          users.map((user) => (

            <div
              key={user.id}
              className="grid grid-cols-5 bg-white border-4 border-[#b9d1f1] p-4 rounded-full items-center shadow-sm"
            >

              {/* NAMA */}
              <div className="text-center font-medium text-gray-700">
                {user.name}
              </div>

              {/* EMAIL */}
              <div className="text-center font-medium text-gray-700 truncate px-2">
                {user.email}
              </div>

              {/* ROLE */}
              <div className="text-center font-medium text-gray-700">
                {user.roles?.[0]?.name || "User"}
              </div>

              {/* STATUS */}
              <div className="text-center text-green-600 font-bold">
                Aktif
              </div>

              {/* AKSI */}
              <div className="flex justify-center gap-4">

                {/* REMOVE ROLE */}
                <button
                  onClick={() =>
                    handleRemove(
                      user.id,
                      user.roles?.[0]?.name
                    )
                  }
                  className="text-blue-600 hover:scale-125 transition-transform"
                  title="Remove Role"
                >
                  <UserMinus size={22} />
                </button>

                {/* DELETE USER */}
                <button
                  onClick={() => handleDelete(user.id)}
                  className="text-red-600 hover:scale-125 transition-transform"
                  title="Delete User"
                >
                  <Trash2 size={22} />
                </button>

              </div>

            </div>

          ))

        ) : (

          <div className="text-center py-10 text-gray-400 italic">
            {hasFilter ? 'Tidak ada user yang cocok dengan filter.' : 'Tidak ada data user.'}
          </div>

        )}

      </div>

      <Pagination meta={meta} onPageChange={setPage} />

      <AppDialog
        open={confirm.open}
        variant="danger"
        title={confirm.title}
        message={confirm.message}
        confirmLabel="Hapus"
        onConfirm={runConfirm}
        onCancel={closeConfirm}
        loading={confirmLoading}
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

    </div>
  );
};

export default KelolaAkun;
