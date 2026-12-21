import React, { useEffect, useState } from 'react';
import {
  Pencil,
  Trash2,
  Plus,
  X
} from 'lucide-react';

import {
  getGunungs,
  createGunung,
  updateGunung,
  deleteGunung,
} from "../../services/admin-gunung/adminGunungService";
import { storageUrl } from "../../services/media";
import AppDialog from "../../components/common/AppDialog";

const isGunungAktif = (status) =>
  status === true || status === 1 || status === '1';

const labelTingkatKesulitan = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

const KelolaDataGunung = () => {

  const [daftarGunung, setDaftarGunung] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', action: null });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [feedback, setFeedback] = useState({ open: false, variant: 'success', title: '', message: '' });

  const [currentGunung, setCurrentGunung] = useState({
    id: null,
    nama: '',
    lokasi: '',
    ketinggian: '',
    tingkat_kesulitan: '',
    deskripsi: '',
    foto_utama: null,
    status: true,
  });

  useEffect(() => {
    fetchGunungs();
  }, []);

  const fetchGunungs = async () => {
    try {

      const res = await getGunungs();

      setDaftarGunung(
        res.data.data.data || res.data.data
      );

    } catch (err) {

      console.log(err.response?.data);

    }
  };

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

  const handleSave = async (e) => {

    e.preventDefault();

    try {

      const formData = new FormData();

      if (isEditMode) {
        formData.append('_method', 'PUT');
      }

      formData.append('nama', currentGunung.nama || '');
      formData.append('lokasi', currentGunung.lokasi || '');
      formData.append('ketinggian', currentGunung.ketinggian || '');
      formData.append('tingkat_kesulitan', currentGunung.tingkat_kesulitan || '');
      formData.append('deskripsi', currentGunung.deskripsi || '');
      formData.append('status', currentGunung.status ? '1' : '0');

      if (
        currentGunung.foto_utama &&
        typeof currentGunung.foto_utama !== 'string'
      ) {

        formData.append(
          'foto_utama',
          currentGunung.foto_utama
        );
      }

      if (isEditMode) {
        await updateGunung(
          currentGunung.id,
          formData
        );
      } else {
        await createGunung(formData);
      }

      const isEdit = isEditMode;

      setShowModal(false);

      await fetchGunungs();

      showFeedback(
        'success',
        isEdit ? 'Gunung diperbarui' : 'Gunung ditambahkan',
        isEdit
          ? 'Gunung berhasil diupdate.'
          : 'Gunung berhasil ditambahkan.'
      );

    } catch (err) {

      console.log(err.response?.data);

      showFeedback(
        'danger',
        'Gagal menyimpan',
        err.response?.data?.message ||
        "Gagal simpan data"
      );
    }
  };

  const handleDelete = (id) => {
    askConfirm(
      'Hapus Gunung',
      'Yakin ingin menghapus data gunung ini? Tindakan ini tidak bisa dibatalkan.',
      async () => {
        await deleteGunung(id);
        await fetchGunungs();
        return {
          variant: 'success',
          title: 'Gunung dihapus',
          message: 'Gunung berhasil dihapus.',
        };
      }
    );
  };

  const openAddModal = () => {

    setIsEditMode(false);

    setCurrentGunung({
      id: null,
      nama: '',
      lokasi: '',
      ketinggian: '',
      tingkat_kesulitan: '',
      deskripsi: '',
      foto_utama: null,
      status: true,
    });

    setShowModal(true);
  };

  const openEditModal = (gunung) => {

    setIsEditMode(true);

    setCurrentGunung({
      ...gunung,
      tingkat_kesulitan: gunung.tingkat_kesulitan || '',
      status: isGunungAktif(gunung.status),
      foto_utama: gunung.foto_utama || null,
    });

    setShowModal(true);
  };

  return (
    <div className="space-y-8">

      {/* HEADER */}
      <div className="flex justify-between items-center">

        <div>
          <h1 className="text-4xl font-bold text-[#24426d]">
            Kelola Gunung
          </h1>

          <p className="text-gray-500 mt-2">
            Tambahkan dan kelola data gunung pendakian
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 bg-[#24426d] text-white px-6 py-2 rounded-full hover:bg-[#1a3152]"
        >
          <Plus size={18} />
          Tambah Gunung
        </button>

      </div>

      {/* TABLE */}
      <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100">

        {/* HEADER TABLE */}
        <div className="grid grid-cols-9 bg-[#b9d1f1] px-6 py-4 font-bold text-[#24426d]">

          <div className="text-center">Foto</div>

          <div className="text-center">ID</div>

          <div className="text-center">Nama</div>

          <div className="text-center">Lokasi</div>

          <div className="text-center">Ketinggian</div>

          <div className="text-center">Tingkat Kesulitan</div>

          <div className="text-center">Deskripsi</div>

          <div className="text-center">Status</div>

          <div className="text-center">Aksi</div>

        </div>

        {/* ISI TABLE */}
        <div className="divide-y">

          {daftarGunung.length > 0 ? (

            daftarGunung.map((gunung) => (

              <div
                key={gunung.id}
                className="grid grid-cols-9 px-6 py-5 items-center"
              >

                {/* FOTO */}
                <div className="flex justify-center">

                  <img
                    src={
                      gunung.foto_utama
                        ? storageUrl(gunung.foto_utama)
                        : 'https://via.placeholder.com/80'
                    }
                    alt={gunung.nama}
                    className="w-20 h-20 object-cover rounded-xl"
                  />

                </div>

                {/* ID */}
                <div className="text-center font-semibold text-[#24426d]">
                  #{gunung.id}
                </div>

                {/* NAMA */}
                <div className="text-center">
                  {gunung.nama}
                </div>

                {/* LOKASI */}
                <div className="text-center">
                  {gunung.lokasi}
                </div>

                {/* KETINGGIAN */}
                <div className="text-center">
                  {gunung.ketinggian} mdpl
                </div>

                {/* TINGKAT KESULITAN */}
                <div className="text-center">
                  {gunung.tingkat_kesulitan
                    ? labelTingkatKesulitan[gunung.tingkat_kesulitan] ||
                      gunung.tingkat_kesulitan
                    : '-'}
                </div>

                {/* DESKRIPSI */}
                <div className="text-center px-2 truncate">
                  {gunung.deskripsi}
                </div>

                {/* STATUS */}
                <div className="text-center">

                  <span className={`px-4 py-1 rounded-full text-xs font-bold ${
                    isGunungAktif(gunung.status)
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>

                    {isGunungAktif(gunung.status)
                      ? 'Aktif'
                      : 'Nonaktif'}

                  </span>

                </div>

                {/* AKSI */}
                <div className="flex justify-center gap-2">

                  <button
                    onClick={() => openEditModal(gunung)}
                    className="text-black hover:text-blue-600 transition"
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    onClick={() => handleDelete(gunung.id)}
                    className="text-black hover:text-red-600 transition"
                  >
                    <Trash2 size={18} />
                  </button>

                </div>

              </div>
            ))

          ) : (

            <div className="py-16 text-center text-gray-400 italic">
              Belum ada data gunung
            </div>

          )}

        </div>

      </div>

      {/* MODAL */}
      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">

          <div
            className="absolute inset-0"
            onClick={() => setShowModal(false)}
          />

          <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl z-10 max-h-[90vh] flex flex-col overflow-hidden">

            <div className="flex items-center justify-between gap-4 px-8 py-5 border-b border-gray-100 shrink-0">
              <h2 className="text-2xl font-bold text-[#24426d]">
                {isEditMode
                  ? "Edit Gunung"
                  : "Tambah Gunung"}
              </h2>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-red-500"
              >
                <X />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="overflow-y-auto px-8 py-6 grid grid-cols-1 md:grid-cols-2 gap-5"
            >

              {/* NAMA */}
              <input
                type="text"
                placeholder="Nama Gunung"
                value={currentGunung.nama}
                onChange={(e) =>
                  setCurrentGunung({
                    ...currentGunung,
                    nama: e.target.value
                  })
                }
                className="border p-3 rounded-xl"
                required
              />

              {/* LOKASI */}
              <input
                type="text"
                placeholder="Lokasi"
                value={currentGunung.lokasi}
                onChange={(e) =>
                  setCurrentGunung({
                    ...currentGunung,
                    lokasi: e.target.value
                  })
                }
                className="border p-3 rounded-xl"
                required
              />

              {/* KETINGGIAN */}
              <input
                type="number"
                placeholder="Ketinggian"
                value={currentGunung.ketinggian}
                onChange={(e) =>
                  setCurrentGunung({
                    ...currentGunung,
                    ketinggian: e.target.value
                  })
                }
                className="border p-3 rounded-xl"
                required
              />

              {/* TINGKAT KESULITAN */}
              <select
                value={currentGunung.tingkat_kesulitan || ''}
                onChange={(e) =>
                  setCurrentGunung({
                    ...currentGunung,
                    tingkat_kesulitan: e.target.value
                  })
                }
                className="border p-3 rounded-xl"
              >
                <option value="">Tingkat kesulitan (opsional)</option>
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>

              {/* DESKRIPSI */}
              <textarea
                placeholder="Deskripsi"
                value={currentGunung.deskripsi}
                onChange={(e) =>
                  setCurrentGunung({
                    ...currentGunung,
                    deskripsi: e.target.value
                  })
                }
                className="border p-3 rounded-xl md:col-span-2"
              />

              {/* STATUS */}
              <div className="md:col-span-2 space-y-2">
                <label className="block font-medium text-gray-700">
                  Status
                </label>

                <select
                  value={currentGunung.status ? '1' : '0'}
                  onChange={(e) =>
                    setCurrentGunung({
                      ...currentGunung,
                      status: e.target.value === '1'
                    })
                  }
                  className="border p-3 rounded-xl w-full"
                >
                  <option value="1">Aktif</option>
                  <option value="0">Nonaktif</option>
                </select>
              </div>

              {/* FOTO */}
              <div className="md:col-span-2">

                <label className="block mb-2 font-medium text-gray-700">
                  Upload Foto Gunung
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setCurrentGunung({
                      ...currentGunung,
                      foto_utama: e.target.files[0]
                    })
                  }
                  className="border p-3 rounded-xl w-full"
                />

                {/* PREVIEW */}
                {currentGunung.foto_utama && (

                  <img
                    src={
                      typeof currentGunung.foto_utama === "string"
                        ? storageUrl(currentGunung.foto_utama)
                        : URL.createObjectURL(currentGunung.foto_utama)
                    }
                    alt="Preview"
                    className="w-40 h-40 object-cover rounded-xl mt-4"
                  />

                )}

              </div>

              {/* BUTTON */}
              <button
                className="md:col-span-2 bg-[#24426d] text-white py-3 rounded-xl hover:bg-[#1a3152]"
              >
                Simpan
              </button>

            </form>

          </div>

        </div>
      )}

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

export default KelolaDataGunung;