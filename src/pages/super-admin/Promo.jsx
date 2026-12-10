import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  BadgePercent
} from 'lucide-react';

import {
  getPromos,
  createPromo,
  updatePromo,
  deletePromo
} from '../../services/super-admin/superAdminService';

const emptyForm = {
  kode_promo: '',
  jenis_potongan: 'nominal',
  nilai_potongan: '',
  kuota: '',
  berlaku_sampai: '',
  status_aktif: true,
};

const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString('id-ID')}`;

const formatPotongan = (promo) => {
  const nilai = Number(promo?.nilai_potongan || 0);

  if (promo?.jenis_potongan === 'persen') {
    return `${nilai}%`;
  }

  return formatRupiah(nilai);
};

const Promo = () => {

  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // =========================
  // FETCH PROMO
  // =========================
  const fetchPromos = async () => {

    try {

      setLoading(true);

      const res = await getPromos();

      // dukung response array langsung maupun pagination
      setPromos(res.data.data.data || res.data.data || []);

    } catch (err) {

      console.log(err.response?.data);

    } finally {

      setLoading(false);

    }
  };

  useEffect(() => {
    fetchPromos();
  }, []);

  // =========================
  // MODAL HANDLER
  // =========================
  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (promo) => {
    const tanggal = promo.berlaku_sampai || promo.valid_until || '';

    setEditingId(promo.id);
    setForm({
      kode_promo: promo.kode_promo || promo.code || '',
      jenis_potongan: promo.jenis_potongan || 'nominal',
      nilai_potongan: promo.nilai_potongan ?? '',
      kuota: promo.kuota ?? '',
      berlaku_sampai: tanggal ? String(tanggal).slice(0, 10) : '',
      status_aktif: Boolean(promo.status_aktif ?? true),
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // =========================
  // SAVE PROMO
  // =========================
  const handleSubmit = async (e) => {
    e.preventDefault();

    const kode = form.kode_promo.trim().toUpperCase();
    const nilai = Number(form.nilai_potongan);
    const kuota = Number(form.kuota);
    const errors = [];

    if (!kode) errors.push('Kode promo wajib diisi');
    if (!['nominal', 'persen'].includes(form.jenis_potongan)) {
      errors.push('Jenis potongan tidak valid');
    }
    if (!Number.isFinite(nilai) || nilai <= 0) {
      errors.push('Nilai potongan harus lebih dari 0');
    }
    if (form.jenis_potongan === 'persen' && nilai > 100) {
      errors.push('Nilai potongan persen maksimal 100');
    }
    if (!Number.isFinite(kuota) || kuota < 0) {
      errors.push('Kuota tidak boleh negatif');
    }
    if (!form.berlaku_sampai) {
      errors.push('Tanggal berlaku sampai wajib diisi');
    }

    if (errors.length > 0) {
      alert(errors.join('\n'));
      return;
    }

    try {

      setSaving(true);

      const payload = {
        kode_promo: kode,
        jenis_potongan: form.jenis_potongan,
        nilai_potongan: Math.round(nilai),
        kuota: Math.round(kuota),
        berlaku_sampai: form.berlaku_sampai,
        status_aktif: form.status_aktif,
      };

      if (editingId) {
        await updatePromo(editingId, payload);
        alert('Promo berhasil diperbarui');
      } else {
        await createPromo(payload);
        alert('Promo berhasil ditambahkan');
      }

      closeModal();
      await fetchPromos();

    } catch (err) {

      console.log("ERROR SAVE PROMO:", err.response?.data);

      const data = err.response?.data;
      const validationErrors = data?.errors
        ? Object.values(data.errors).flat()
        : [];

      alert(
        validationErrors.length > 0
          ? validationErrors.join('\n')
          : data?.message || 'Gagal menyimpan promo'
      );

    } finally {

      setSaving(false);

    }
  };

  // =========================
  // DELETE PROMO
  // =========================
  const handleDelete = async (id) => {

    if (!window.confirm('Yakin ingin menghapus promo ini?')) return;

    try {

      await deletePromo(id);

      await fetchPromos();

      alert('Promo berhasil dihapus');

    } catch (err) {

      console.log(err.response?.data);

      alert(
        err.response?.data?.message ||
        'Gagal menghapus promo'
      );

    }
  };

  // =========================
  // FILTER SEARCH
  // =========================
  const filteredPromos = promos.filter((item) => {

    const keyword = search.toLowerCase();

    return (
      item.kode_promo?.toLowerCase().includes(keyword) ||
      item.jenis_potongan?.toLowerCase().includes(keyword)
    );
  });

  // =========================
  // FORMAT DATE
  // =========================
  const formatDate = (date) => {

    if (!date) return '-';

    return new Date(date).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="relative space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center gap-4 mb-8">

        <div>
          <h1 className="text-4xl font-bold text-[#24426d]">
            Promo
          </h1>

          <p className="text-gray-500 mt-2">
            Kelola kode promo yang tampil di halaman utama
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-[#f3e03b] hover:bg-yellow-400 text-[#24426d] font-bold px-5 py-3 rounded-full flex items-center gap-2 shadow-sm transition-all active:scale-95"
        >
          <Plus size={18} />
          Tambah Promo
        </button>

      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-[30px] border border-gray-100 shadow-sm p-5">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            placeholder="Cari kode promo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d]"
          />

        </div>

      </div>

      {/* TABLE HEADER */}
      <div className="grid grid-cols-6 bg-[#b9d1f1] p-4 rounded-full mb-6 shadow-sm">

        {['Kode', 'Potongan', 'Kuota', 'Berlaku Sampai', 'Status', 'Aksi'].map((head) => (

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

          <div className="text-center py-10 text-gray-400">
            Loading...
          </div>

        ) : filteredPromos.length > 0 ? (

          filteredPromos.map((item) => (

            <div
              key={item.id}
              className="grid grid-cols-6 bg-white border-4 border-[#b9d1f1] p-4 rounded-full items-center shadow-sm"
            >

              {/* KODE */}
              <div className="flex justify-center">
                <span className="bg-[#24426d]/10 text-[#24426d] font-bold text-sm px-4 py-1 rounded-full tracking-wider">
                  {item.kode_promo || '-'}
                </span>
              </div>

              {/* POTONGAN */}
              <div className="text-center font-medium text-gray-700">
                <span className="font-bold text-[#24426d]">
                  {formatPotongan(item)}
                </span>
                <span className="block text-[11px] uppercase tracking-wide text-gray-400">
                  {item.jenis_potongan || '-'}
                </span>
              </div>

              {/* KUOTA */}
              <div className="text-center font-medium text-gray-700">
                {item.kuota ?? '-'}
              </div>

              {/* MASA BERLAKU */}
              <div className="text-center font-medium text-gray-700">
                {formatDate(item.berlaku_sampai)}
              </div>

              {/* STATUS */}
              <div className="flex justify-center">
                <span
                  className={`px-4 py-1 rounded-full text-xs font-bold uppercase ${
                    item.status_aktif
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {item.status_aktif ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              {/* AKSI */}
              <div className="flex justify-center gap-4">

                <button
                  onClick={() => openEditModal(item)}
                  className="text-blue-600 hover:scale-125 transition-transform"
                  title="Edit Promo"
                >
                  <Pencil size={22} />
                </button>

                <button
                  onClick={() => handleDelete(item.id)}
                  className="text-red-600 hover:scale-125 transition-transform"
                  title="Hapus Promo"
                >
                  <Trash2 size={22} />
                </button>

              </div>

            </div>

          ))

        ) : (

          <div className="text-center py-10 text-gray-400 italic">
            Tidak ada data promo.
          </div>

        )}

      </div>

      {/* MODAL FORM */}
      {isModalOpen && (

        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">

          <div className="bg-white rounded-[40px] p-8 md:p-10 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">

            {/* MODAL HEADER */}
            <div className="flex items-center justify-between mb-8">

              <div className="flex items-center gap-3">

                <div className="w-11 h-11 rounded-full bg-[#24426d]/10 flex items-center justify-center">
                  <BadgePercent size={22} className="text-[#24426d]" />
                </div>

                <h2 className="text-2xl font-bold text-[#24426d]">
                  {editingId ? 'Edit Promo' : 'Tambah Promo'}
                </h2>

              </div>

              <button
                type="button"
                onClick={closeModal}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <X size={26} />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* KODE + JENIS */}
              <div className="grid md:grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-bold text-[#24426d] mb-2">
                    Kode Promo
                  </label>

                  <input
                    type="text"
                    name="kode_promo"
                    value={form.kode_promo}
                    onChange={handleChange}
                    placeholder="SUMMIT30"
                    className="w-full px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d] uppercase"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#24426d] mb-2">
                    Jenis Potongan
                  </label>

                  <select
                    name="jenis_potongan"
                    value={form.jenis_potongan}
                    onChange={handleChange}
                    className="w-full px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d] bg-white"
                  >
                    <option value="nominal">Nominal (Rp)</option>
                    <option value="persen">Persen (%)</option>
                  </select>
                </div>

              </div>

              {/* NILAI + KUOTA */}
              <div className="grid md:grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-bold text-[#24426d] mb-2">
                    Nilai Potongan
                  </label>

                  <input
                    type="number"
                    name="nilai_potongan"
                    value={form.nilai_potongan}
                    onChange={handleChange}
                    min="1"
                    max={form.jenis_potongan === 'persen' ? 100 : undefined}
                    placeholder={form.jenis_potongan === 'persen' ? '30' : '30000'}
                    className="w-full px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#24426d] mb-2">
                    Kuota Penggunaan
                  </label>

                  <input
                    type="number"
                    name="kuota"
                    value={form.kuota}
                    onChange={handleChange}
                    min="0"
                    placeholder="100"
                    className="w-full px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d]"
                  />
                </div>

              </div>

              {/* BERLAKU + STATUS */}
              <div className="grid md:grid-cols-2 gap-4 items-end">

                <div>
                  <label className="block text-sm font-bold text-[#24426d] mb-2">
                    Berlaku Sampai
                  </label>

                  <input
                    type="date"
                    name="berlaku_sampai"
                    value={form.berlaku_sampai}
                    onChange={handleChange}
                    className="w-full px-5 py-3 rounded-full border border-gray-200 outline-none focus:border-[#24426d]"
                  />
                </div>

                <label className="flex items-center gap-3 px-5 py-3 rounded-full border border-gray-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    name="status_aktif"
                    checked={form.status_aktif}
                    onChange={handleChange}
                    className="w-5 h-5 accent-[#24426d]"
                  />

                  <span className="font-bold text-[#24426d] text-sm">
                    Promo Aktif
                  </span>
                </label>

              </div>

              {/* ACTION */}
              <div className="flex justify-end gap-4 pt-4">

                <button
                  type="button"
                  onClick={closeModal}
                  className="bg-white border-4 border-[#24426d] text-[#24426d] font-bold px-8 py-3 rounded-full hover:bg-blue-50 transition-all active:scale-95"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#24426d] hover:bg-[#1a3152] text-white font-bold px-10 py-3 rounded-full shadow-lg transition-all active:scale-95 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
};

export default Promo;
