import React, { useEffect, useState } from 'react';
import { UserMinus, Trash2 } from 'lucide-react';

import AppDialog from '../../components/common/AppDialog';
import {
  getUsers,
  deleteUser,
  removeUserRole
} from '../../services/super-admin/superAdminService';

const KelolaAkun = () => {

  const [users, setUsers] = useState([]);

  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', action: null });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [feedback, setFeedback] = useState({ open: false, variant: 'success', title: '', message: '' });

  // 🔹 FETCH DATA USER
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {

      const res = await getUsers();

      console.log("USERS:", res.data);

      setUsers(res.data.data.data || []);

    } catch (err) {

      console.log(err.response?.data);

    }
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

  return (
    <div className="relative space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-8">

        <h1 className="text-4xl font-bold text-[#24426d]">
          Kelola Akun
        </h1>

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

        {users.length > 0 ? (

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
            Tidak ada data user.
          </div>

        )}

      </div>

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