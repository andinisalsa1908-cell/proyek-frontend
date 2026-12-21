import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Info,
  MapPin,
  Mountain,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";

import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import AppDialog from "../../../components/common/AppDialog";
import { createPengajuan } from "../../../services/user/pengajuanService";

const initialForm = {
  nama_gunung: "",
  lokasi: "",
  deskripsi: "",
};

const STEPS = [
  {
    title: "Isi data gunung",
    desc: "Lengkapi nama gunung dan lokasi dengan jelas.",
  },
  {
    title: "Unggah dokumen",
    desc: "Lampirkan dokumen persyaratan yang valid dan terbaca.",
  },
  {
    title: "Kirim & pantau",
    desc: "Kirim pengajuan, lalu pantau statusnya di Riwayat.",
  },
];

const CHECKLIST = [
  "Nama gunung (wajib) — gunakan nama resmi gunung.",
  "Lokasi (wajib) — tulis kabupaten/kota dan provinsi.",
  "Deskripsi (opsional, disarankan) — jelaskan alasan/informasi pengelolaan.",
  "Dokumen persyaratan (wajib, min. 1) — PDF/JPG/PNG, maks 4MB per file.",
];

const useRevealOnScroll = (deps = []) => {
  useEffect(() => {
    const nodes = document.querySelectorAll(".home-reveal");
    if (!nodes.length) return undefined;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

export default function DaftarAdminGunung() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState({
    open: false,
    variant: "primary",
    title: "",
    message: "",
    confirmLabel: "OK",
    showCancel: false,
    onConfirm: null,
  });

  useRevealOnScroll([documents.length, loading]);

  const closeDialog = () => setDialog((prev) => ({ ...prev, open: false }));

  const showDialog = (cfg) => {
    setDialog({
      open: true,
      variant: "primary",
      title: "",
      message: "",
      confirmLabel: "OK",
      showCancel: false,
      onConfirm: null,
      ...cfg,
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    setDocuments(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.nama_gunung.trim() || !form.lokasi.trim()) {
      showDialog({
        variant: "danger",
        title: "Data Belum Lengkap",
        message: "Nama gunung dan lokasi wajib diisi sebelum mengirim pendaftaran.",
      });
      return;
    }
    if (documents.length === 0) {
      showDialog({
        variant: "danger",
        title: "Dokumen Wajib",
        message: "Unggah minimal 1 dokumen persyaratan (PDF/JPG/PNG, maks 4MB per file).",
      });
      return;
    }

    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("request_type", "admin_gunung");
      fd.append("nama_gunung", form.nama_gunung.trim());
      fd.append("lokasi", form.lokasi.trim());
      fd.append("deskripsi", form.deskripsi || "");
      documents.forEach((f) => fd.append("documents", f));
      await createPengajuan(fd);

      setForm(initialForm);
      setDocuments([]);
      showDialog({
        variant: "success",
        title: "Pendaftaran Berhasil Dikirim",
        message:
          "Pengajuan pendaftaran admin gunung kamu sedang diproses. Kamu bisa memantau statusnya di Riwayat.",
        confirmLabel: "Lihat Riwayat",
        cancelLabel: "Ajukan Lagi",
        showCancel: true,
        onConfirm: () => navigate("/riwayat"),
      });
    } catch (err) {
      console.log("ERROR DAFTAR ADMIN GUNUNG:", err.response?.data || err);
      const msg =
        err.response?.data?.message ||
        (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(" ") : null) ||
        "Gagal mengirim pendaftaran. Silakan coba lagi.";
      showDialog({
        variant: "danger",
        title: "Gagal Mengirim",
        message: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <UserPrivateLayout>
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="home-reveal">
          <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
            <span className="h-px w-8 bg-[#244275]/30" />
            Pendaftaran
          </p>
          <h1 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">
            Daftar Admin Gunung
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Ajukan pendaftaran untuk menjadi admin gunung. Lengkapi formulir, lalu pantau status pengajuanmu di riwayat.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <form
            onSubmit={handleSubmit}
            className="home-reveal rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.3)] sm:p-7"
          >
            <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275]">
                <Mountain size={20} />
              </div>
              <div>
                <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Formulir Pendaftaran</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Isi data dengan benar agar proses verifikasi berjalan lancar.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="nama_gunung"
                  className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500"
                >
                  <Mountain size={14} className="text-[#244275]" />
                  Nama Gunung <span className="text-red-500">*</span>
                </label>
                <input
                  id="nama_gunung"
                  name="nama_gunung"
                  type="text"
                  value={form.nama_gunung}
                  onChange={handleChange}
                  placeholder="Contoh: Gunung Ciremai"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="lokasi"
                  className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500"
                >
                  <MapPin size={14} className="text-[#244275]" />
                  Lokasi <span className="text-red-500">*</span>
                </label>
                <input
                  id="lokasi"
                  name="lokasi"
                  type="text"
                  value={form.lokasi}
                  onChange={handleChange}
                  placeholder="Contoh: Kuningan, Jawa Barat"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="deskripsi"
                  className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500"
                >
                  <FileText size={14} className="text-[#244275]" />
                  Deskripsi / Keterangan <span className="font-semibold normal-case tracking-normal text-slate-400">(opsional)</span>
                </label>
                <textarea
                  id="deskripsi"
                  name="deskripsi"
                  rows="5"
                  value={form.deskripsi}
                  onChange={handleChange}
                  placeholder="Jelaskan alasan pendaftaran atau informasi tambahan tentang pengelolaan gunung."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  <Upload size={14} className="text-[#244275]" />
                  Dokumen Persyaratan <span className="text-red-500">*</span>
                </label>
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    multiple
                    onChange={handleFilesChange}
                    className="w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-[#244275]/10 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-[#244275] hover:file:bg-[#244275]/15"
                  />
                  {documents.length > 0 ? (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-xs font-semibold text-[#244275]">{documents.length} file dipilih:</p>
                      <ul className="space-y-1">
                        {documents.map((f, idx) => (
                          <li key={`${f.name}-${idx}`} className="truncate text-xs text-slate-500">
                            • {f.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400">Belum ada file dipilih.</p>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">Format: PDF/JPG/PNG, maks 4MB per file. Minimal 1 dokumen.</p>
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-slate-400">
                <span className="text-red-500">*</span> Wajib diisi
              </p>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <Send size={16} />
                {loading ? "Mengirim..." : "Kirim Pendaftaran"}
              </button>
            </div>
          </form>

          <aside className="space-y-5 lg:sticky lg:top-6">
            <div className="home-reveal rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.3)] sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275] ring-1 ring-[#244275]/10">
                  <Info size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Panduan</p>
                  <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Cara Pengisian</h2>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {STEPS.map((step, index) => (
                  <div key={step.title} className="flex gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#244275] text-[11px] font-extrabold text-white">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1a325a]">{step.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="home-reveal rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.3)] sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Checklist</p>
                  <h2 className="text-lg font-black tracking-tight text-[#1a325a]">Yang Perlu Disiapkan</h2>
                </div>
              </div>

              <ul className="mt-5 space-y-3">
                {CHECKLIST.map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-slate-600">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs leading-relaxed text-slate-500">
                  <span className="font-semibold text-[#244275]">Setelah dikirim:</span> pengajuan akan diproses admin. Pantau statusnya di menu <span className="font-semibold">Riwayat</span> &gt; Pendaftaran Admin Gunung.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <AppDialog
        open={dialog.open}
        variant={dialog.variant}
        title={dialog.title}
        message={dialog.message}
        confirmLabel={dialog.confirmLabel}
        cancelLabel={dialog.cancelLabel || "Batal"}
        showCancel={dialog.showCancel}
        onConfirm={() => {
          const fn = dialog.onConfirm;
          closeDialog();
          if (typeof fn === "function") fn();
        }}
        onCancel={closeDialog}
      />
    </UserPrivateLayout>
  );
}
