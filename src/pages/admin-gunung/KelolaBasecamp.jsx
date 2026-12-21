import React, { useEffect, useState } from "react";
import {
  Pencil,
  Trash2,
  Plus
} from 'lucide-react';
import {
  getBasecamps,
  getGunungs,
  createBasecamp,
  updateBasecamp,
  deleteBasecamp,
} from "../../services/admin-gunung/adminGunungService";
import { storageUrl } from "../../services/media";
import AppDialog from "../../components/common/AppDialog";

const KelolaBasecamp = () => {
  const [basecamps, setBasecamps] = useState([]);
  const [daftarGunung, setDaftarGunung] = useState([]);

  const [showForm, setShowForm] = useState(false);

  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', action: null });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [feedback, setFeedback] = useState({ open: false, variant: 'success', title: '', message: '' });

  const [current, setCurrent] = useState({
    id: null,
    nama: "",
    gunung_id: "",
    lokasi: "",
    deskripsi: "",
    latitude: "",
    longitude: "",
    foto_utama: null,
  });

  useEffect(() => {
    fetchBasecamps();
    fetchGunungs();
  }, []);

  const fetchBasecamps = async () => {
    try {
      const res = await getBasecamps();
      setBasecamps(res.data.data?.data || res.data.data);
    } catch (err) {
      console.log(err.response?.data);
    }
  };

  const fetchGunungs = async () => {
    try {
      const res = await getGunungs();
      setDaftarGunung(res.data.data?.data || res.data.data || []);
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();

      formData.append("nama", current.nama);
      formData.append("gunung_id", current.gunung_id);
      formData.append("lokasi", current.lokasi);
      formData.append("deskripsi", current.deskripsi ?? "");

      // Koordinat dipakai sebagai titik pusat basecamp pada peta tracking.
      formData.append("latitude", current.latitude ?? "");
      formData.append("longitude", current.longitude ?? "");

      if (current.foto_utama) {
        formData.append("foto_utama", current.foto_utama);
      }

      if (current.id) {
        formData.append("_method", "PUT");
        await updateBasecamp(current.id, formData);
      } else {
        await createBasecamp(formData);
      }

      const isEdit = Boolean(current.id);

      setCurrent({
        id: null,
        nama: "",
        gunung_id: "",
        lokasi: "",
        deskripsi: "",
        latitude: "",
        longitude: "",
        foto_utama: null,
      });

      setShowForm(false);
      await fetchBasecamps();

      showFeedback(
        'success',
        isEdit ? 'Basecamp diperbarui' : 'Basecamp ditambahkan',
        isEdit
          ? 'Basecamp berhasil diupdate.'
          : 'Basecamp berhasil ditambahkan.'
      );
    } catch (err) {
      console.log(err.response?.data);
      showFeedback(
        'danger',
        'Gagal menyimpan',
        err.response?.data?.message || 'Gagal simpan data'
      );
    }
  };

  const handleEdit = (item) => {
    setCurrent({
      id: item.id,
      nama: item.nama,
      gunung_id: item.gunung_id,
      lokasi: item.lokasi,
      deskripsi: item.deskripsi || "",
      latitude: item.latitude ?? "",
      longitude: item.longitude ?? "",
      foto_utama: null,
    });

    setShowForm(true);
  };

  const handleDelete = (id) => {
    askConfirm(
      'Hapus Basecamp',
      'Yakin ingin menghapus basecamp ini? Tindakan ini tidak bisa dibatalkan.',
      async () => {
        await deleteBasecamp(id);
        await fetchBasecamps();
        return {
          variant: 'success',
          title: 'Basecamp dihapus',
          message: 'Basecamp berhasil dihapus.',
        };
      }
    );
  };

  // Ambil koordinat perangkat untuk mengisi titik basecamp.
  const useMyLocation = () => {
    if (!navigator.geolocation) {
      showFeedback(
        'danger',
        'Geolokasi tidak didukung',
        'Browser tidak mendukung geolokasi.'
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrent((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(7),
          longitude: position.coords.longitude.toFixed(7),
        }));

        showFeedback(
          'success',
          'Lokasi ditemukan',
          'Koordinat lokasi Anda berhasil diisi.'
        );
      },
      () => {
        showFeedback(
          'danger',
          'Gagal mengambil lokasi',
          'Izinkan akses lokasi pada browser lalu coba lagi.'
        );
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  return (
    <div className="space-y-8">

      {/* TITLE */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-[#24426d]">
          Kelola Basecamp
        </h1>

        <p className="text-gray-500 mt-2">
          Tambahkan dan kelola data basecamp pendakian
        </p>
        </div>

        <button
          onClick={() => {
            setCurrent({
              id: null,
              nama: "",
              gunung_id: "",
              lokasi: "",
              deskripsi: "",
              latitude: "",
              longitude: "",
              foto_utama: null,
            });

            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-[#24426d] text-white px-6 py-2 rounded-full hover:bg-[#1a3152]"
        >
          <Plus size={18} />
            Tambah Basecamp
        </button>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100">

        <div className="grid grid-cols-7 bg-[#b9d1f1] px-6 py-4 font-bold text-[#24426d]">
          <div className="text-center">Foto</div>
          <div className="text-center">Nama</div>
          <div className="text-center">Gunung</div>
          <div className="text-center">Lokasi</div>
          <div className="text-center">Koordinat</div>
          <div className="text-center">Harga</div>
          <div className="text-center">Aksi</div>
        </div>

        <div className="divide-y">
          {basecamps.length > 0 ? (
            basecamps.map((item) => (
              <div key={item.id} className="grid grid-cols-7 px-6 py-5">

                <div className="flex justify-center">
                  {item.foto_utama ? (
                    <img
                      src={storageUrl(item.foto_utama)}
                      className="w-20 h-20 object-cover rounded-xl"
                    />
                  ) : (
                    "No Image"
                  )}
                </div>

                <div className="text-center">{item.nama}</div>
                <div className="text-center">{item.gunung_id}</div>
                <div className="text-center">{item.lokasi}</div>
                <div className="text-center text-xs">
                  {item.latitude != null && item.longitude != null ? (
                    <span className="text-[#24426d] font-semibold">
                      {Number(item.latitude).toFixed(5)},{" "}
                      {Number(item.longitude).toFixed(5)}
                    </span>
                  ) : (
                    <span className="text-amber-600 italic">
                      Belum diatur
                    </span>
                  )}
                </div>
                <div className="text-center">
                  Rp{" "}
                  {Number(item.harga_tiket || 0).toLocaleString("id-ID")}
                </div>

                <div className="flex justify-center gap-4">

                  {/* EDIT ICON */}
                  <button
                    onClick={() => handleEdit(item)}
                    className="text-black-500 hover:text-blue-600 transition"
                    title="Edit"
                  >
                    <Pencil size={20} />
                  </button>

                  {/* DELETE ICON */}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-black-500 hover:text-red-600 transition"
                    title="Hapus"
                  >
                    <Trash2 size={20} />
                  </button>

                </div>

              </div>
            ))
          ) : (
            <div className="py-16 text-center text-gray-400 italic">
              Belum ada data basecamp
            </div>
          )}
        </div>
      </div>

      {/* MODAL FORM */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">

          {/* overlay */}
          <div
            className="absolute inset-0"
            onClick={() => setShowForm(false)}
          ></div>

          {/* modal */}
          <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl z-10 max-h-[90vh] flex flex-col overflow-hidden">

            <div className="flex items-center justify-between gap-4 px-8 py-5 border-b border-gray-100 shrink-0">
              <h2 className="text-2xl font-bold text-[#24426d]">
                {current.id ? "Edit Basecamp" : "Tambah Basecamp"}
              </h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-red-500 text-xl"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="overflow-y-auto px-8 py-6 grid grid-cols-1 md:grid-cols-2 gap-5"
            >

              {/* NAMA */}
              <div className="space-y-2">
                <label>Nama Basecamp</label>
                <input
                  type="text"
                  value={current.nama}
                  onChange={(e) =>
                    setCurrent({ ...current, nama: e.target.value })
                  }
                  className="w-full p-4 rounded-2xl border"
                  required
                />
              </div>

              {/* GUNUNG */}
              <div className="space-y-2">
                <label>Gunung</label>
                <select
                  value={String(current.gunung_id ?? "")}
                  onChange={(e) =>
                    setCurrent({ ...current, gunung_id: e.target.value })
                  }
                  className="w-full p-4 rounded-2xl border"
                  required
                >
                  <option value="">Pilih Gunung</option>
                  {daftarGunung.map((gunung) => (
                    <option key={gunung.id} value={String(gunung.id)}>
                      {gunung.nama} (ID: {gunung.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* LOKASI */}
              <div className="space-y-2">
                <label>Lokasi</label>
                <input
                  type="text"
                  value={current.lokasi}
                  onChange={(e) =>
                    setCurrent({ ...current, lokasi: e.target.value })
                  }
                  className="w-full p-4 rounded-2xl border"
                  required
                />
              </div>

              {/* DESKRIPSI */}
              <div className="md:col-span-2 space-y-2">
                <label>Deskripsi</label>
                <textarea
                  rows={3}
                  placeholder="Deskripsi singkat basecamp"
                  value={current.deskripsi ?? ""}
                  onChange={(e) =>
                    setCurrent({ ...current, deskripsi: e.target.value })
                  }
                  className="w-full p-4 rounded-2xl border resize-y"
                />
              </div>

              {/* KOORDINAT */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label>Koordinat Basecamp (untuk peta tracking)</label>

                  <button
                    type="button"
                    onClick={useMyLocation}
                    className="text-xs font-bold text-[#24426d] underline"
                  >
                    Gunakan lokasi saya
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    placeholder="Latitude, contoh -6.914744"
                    value={current.latitude}
                    onChange={(e) =>
                      setCurrent({ ...current, latitude: e.target.value })
                    }
                    className="w-full p-4 rounded-2xl border"
                  />

                  <input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    placeholder="Longitude, contoh 107.609810"
                    value={current.longitude}
                    onChange={(e) =>
                      setCurrent({ ...current, longitude: e.target.value })
                    }
                    className="w-full p-4 rounded-2xl border"
                  />
                </div>

                <p className="text-xs text-gray-500">
                  Titik ini menjadi pusat peta dan acuan peringatan bila
                  pendaki memulai tracking lebih dari 1 km dari basecamp.
                </p>
              </div>

              {/* HARGA diatur oleh Admin Basecamp */}
              <div className="space-y-2">
                <label>Harga Tiket</label>
                <div className="w-full p-4 rounded-2xl border bg-gray-50 text-gray-500">
                  {current.id
                    ? `Rp ${Number(
                        basecamps.find((b) => b.id === current.id)?.harga_tiket || 0
                      ).toLocaleString("id-ID")}`
                    : "Diatur oleh Admin Basecamp setelah basecamp dibuat"}
                </div>
              </div>

              {/* FOTO */}
              <div className="md:col-span-2">
                <input
                  type="file"
                  onChange={(e) =>
                    setCurrent({
                      ...current,
                      foto_utama: e.target.files[0],
                    })
                  }
                />
              </div>

              {/* BUTTON */}
              <div className="md:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-3 rounded-2xl bg-gray-200"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="bg-[#24426d] text-white px-6 py-3 rounded-2xl"
                >
                  {current.id ? "Update" : "Simpan"}
                </button>
              </div>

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

export default KelolaBasecamp;