import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  FileText,
  ShieldCheck,
  User,
} from "lucide-react";
import { register } from "../services/auth/authService";

const MOUNTAIN_IMAGE =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1600&auto=format&fit=crop";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const initialForm = {
  name: "",
  nik: "",
  email: "",
  phone: "",
  tanggal_lahir: "",
  jenis_kelamin: "",
  alamat: "",
  password: "",
  password_confirmation: "",
};

const inputClass =
  "w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#244275]/30 focus:border-[#244275] text-sm";

const labelClass =
  "block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5";

const getErrorMessages = (err) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    return Object.values(data.errors).flat();
  }
  return [data?.message || "Pendaftaran gagal. Silakan coba lagi."];
};

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [identityFile, setIdentityFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState(false);
  const [autoLoggedIn, setAutoLoggedIn] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const apiOrigin = useMemo(() => {
    try {
      return new URL(process.env.REACT_APP_API_URL || "").origin;
    } catch {
      return "";
    }
  }, []);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validateStepOne = () => {
    if (!form.name.trim()) return "Nama lengkap wajib diisi.";
    if (!/^\d{16}$/.test(form.nik.trim())) return "NIK harus terdiri dari 16 digit angka.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Format email tidak valid.";
    if (!/^[0-9+\-\s]{9,16}$/.test(form.phone.trim())) return "Nomor HP tidak valid.";
    if (!form.tanggal_lahir) return "Tanggal lahir wajib diisi.";
    if (new Date(form.tanggal_lahir) > new Date()) return "Tanggal lahir tidak boleh di masa depan.";
    if (!form.jenis_kelamin) return "Jenis kelamin wajib dipilih.";
    if (!form.alamat.trim()) return "Alamat lengkap wajib diisi.";
    return "";
  };

  const validateStepTwo = () => {
    if (!identityFile) return "Foto kartu identitas wajib diunggah.";
    if (form.password.length < 8) return "Password minimal 8 karakter.";
    if (form.password !== form.password_confirmation) return "Konfirmasi password tidak cocok.";
    if (!agreed) return "Kamu harus menyetujui syarat dan ketentuan.";
    return "";
  };

  const handleNext = () => {
    const message = validateStepOne();
    if (message) {
      setErrors([message]);
      return;
    }
    setErrors([]);
    setStep(2);
  };

  const handleBack = () => {
    setErrors([]);
    setStep(1);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type) && file.type !== "application/pdf") {
      setErrors(["Kartu identitas harus berupa gambar JPG/PNG/WEBP atau PDF."]);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrors(["Ukuran kartu identitas maksimal 2MB."]);
      return;
    }

    if (preview) URL.revokeObjectURL(preview);
    setErrors([]);
    setIdentityFile(file);
    setPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  };

  const removeFile = () => {
    if (preview) URL.revokeObjectURL(preview);
    setIdentityFile(null);
    setPreview("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const message = validateStepTwo();
    if (message) {
      setErrors([message]);
      return;
    }

    try {
      setSubmitting(true);
      setErrors([]);

      const payload = new FormData();
      payload.append("name", form.name.trim());
      payload.append("nik", form.nik.trim());
      payload.append("email", form.email.trim());
      payload.append("phone", form.phone.trim());
      payload.append("tanggal_lahir", form.tanggal_lahir);
      payload.append("jenis_kelamin", form.jenis_kelamin);
      payload.append("alamat", form.alamat.trim());
      payload.append("password", form.password);
      payload.append("password_confirmation", form.password_confirmation);
      payload.append("kartu_identitas", identityFile);

      const res = await register(payload);
      const data = res?.data?.data || res?.data || {};
      const token = data?.token || data?.access_token;
      const user = data?.user || data?.data?.user;

      if (token) {
        localStorage.setItem("token", token);
        if (user) {
          localStorage.setItem("user", JSON.stringify(user));
        }
        setAutoLoggedIn(true);
      }

      setSuccess(true);
    } catch (err) {
      console.log("ERROR REGISTER:", err.response?.data || err);
      setErrors(getErrorMessages(err));
    } finally {
      setSubmitting(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center gap-3 mb-8">
      {[
        { number: 1, label: "Data Diri" },
        { number: 2, label: "Kartu Identitas" },
      ].map((item, index) => {
        const isActive = step >= item.number;
        return (
          <React.Fragment key={item.number}>
            {index > 0 ? (
              <div
                className={`h-0.5 flex-1 rounded-full transition-colors ${
                  step >= item.number ? "bg-[#244275]" : "bg-slate-200"
                }`}
              />
            ) : null}
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors ${
                  isActive
                    ? "bg-[#244275] border-[#244275] text-white"
                    : "bg-white border-slate-200 text-slate-400"
                }`}
              >
                {step > item.number ? <Check size={14} /> : item.number}
              </span>
              <span
                className={`text-xs font-bold ${
                  isActive ? "text-[#244275]" : "text-slate-400"
                }`}
              >
                {item.label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[720px]">
        {/* KIRI: FOTO GUNUNG */}
        <div className="relative hidden lg:block">
          <img
            src={MOUNTAIN_IMAGE}
            alt="Pemandangan gunung"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f2749]/90 via-[#244275]/60 to-[#244275]/20" />
          <div className="relative z-10 h-full flex flex-col justify-between p-10 text-white">
            <div>
              <Link to="/" className="inline-flex items-center gap-3">
                <span className="text-3xl font-black italic tracking-tight">
                  SummitGo
                </span>
              </Link>
              <p className="mt-3 text-blue-100/90 max-w-sm text-sm leading-relaxed">
                Buat akun untuk memesan tiket pendakian, menyewa peralatan, dan
                mengelola petualanganmu dalam satu platform.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 max-w-sm space-y-3">
                <div className="flex items-start gap-3">
                  <User size={18} className="mt-0.5 text-[#f3e03b]" />
                  <div>
                    <p className="text-sm font-semibold">Data diri pendaki</p>
                    <p className="text-xs text-blue-100 mt-0.5">
                      Lengkapi nama, NIK, kontak, dan alamat sesuai identitas.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck size={18} className="mt-0.5 text-[#f3e03b]" />
                  <div>
                    <p className="text-sm font-semibold">Verifikasi kartu identitas</p>
                    <p className="text-xs text-blue-100 mt-0.5">
                      Unggah foto KTP agar data pendakian lebih aman dan valid.
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-blue-100/70">
                © {new Date().getFullYear()} SummitGo
              </p>
            </div>
          </div>
        </div>

        {/* KANAN: FORM */}
        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            {success ? (
              <div className="text-center space-y-5">
                <div className="w-20 h-20 mx-auto rounded-full bg-green-50 text-green-600 flex items-center justify-center">
                  <Check size={40} className="stroke-[2.5]" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold text-[#244275]">
                    Pendaftaran Berhasil
                  </h1>
                  <p className="text-slate-500 text-sm mt-2 leading-relaxed">
                    Akun kamu sudah dibuat. Kamu bisa lanjut menyewa peralatan
                    pendakian sekarang, atau lewati jika sudah punya peralatan
                    sendiri.
                  </p>
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-left text-xs text-slate-600 leading-relaxed">
                  <span className="font-bold text-[#244275]">Opsional:</span>{" "}
                  Penyewaan peralatan tidak wajib. Kamu bisa langsung bayar
                  melalui Midtrans jika memilih peralatan, lalu menunggu
                  konfirmasi.
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      autoLoggedIn ? "/sewa-alat" : "/login?redirect=/sewa-alat"
                    )
                  }
                  className="w-full py-3.5 rounded-xl bg-[#244275] hover:bg-[#1a325a] text-white font-bold text-sm shadow-md transition"
                >
                  Pesan Peralatan Sekarang
                </button>

                <button
                  type="button"
                  onClick={() => navigate(autoLoggedIn ? "/" : "/login")}
                  className="w-full py-3.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-sm transition"
                >
                  {autoLoggedIn ? "Lewati, ke Beranda" : "Lewati, Masuk ke Akun"}
                </button>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <div className="lg:hidden mb-4">
                    <Link to="/" className="text-2xl font-black italic text-[#244275]">
                      SummitGo
                    </Link>
                  </div>
                  <p className="text-sm font-semibold text-[#244275]/70 uppercase tracking-wider">
                    Buat akun baru
                  </p>
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-[#244275] mt-1">
                    Daftar di SummitGo
                  </h1>
                  <p className="text-slate-500 text-sm mt-2">
                    Lengkapi data diri dan kartu identitas untuk mulai menggunakan
                    layanan SummitGo.
                  </p>
                </div>

                {renderStepIndicator()}

                {errors.length > 0 ? (
                  <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 space-y-1">
                    {errors.map((message, idx) => (
                      <p key={idx}>{message}</p>
                    ))}
                  </div>
                ) : null}

                <form
                  onSubmit={step === 1 ? (e) => { e.preventDefault(); handleNext(); } : handleSubmit}
                  className="space-y-4"
                >
                  {step === 1 ? (
                    <>
                      <div>
                        <label className={labelClass}>Nama Lengkap</label>
                        <input
                          type="text"
                          value={form.name}
                          onChange={(e) => setField("name", e.target.value)}
                          placeholder="Sesuai kartu identitas"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>NIK</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={16}
                          value={form.nik}
                          onChange={(e) =>
                            setField("nik", e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="16 digit NIK"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={labelClass}>Email</label>
                          <input
                            type="email"
                            value={form.email}
                            onChange={(e) => setField("email", e.target.value)}
                            placeholder="nama@email.com"
                            className={inputClass}
                            required
                          />
                        </div>
                        <div>
                          <label className={labelClass}>No. HP</label>
                          <input
                            type="tel"
                            value={form.phone}
                            onChange={(e) => setField("phone", e.target.value)}
                            placeholder="08xxxxxxxxxx"
                            className={inputClass}
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={labelClass}>Tanggal Lahir</label>
                          <input
                            type="date"
                            max={new Date().toISOString().split("T")[0]}
                            value={form.tanggal_lahir}
                            onChange={(e) => setField("tanggal_lahir", e.target.value)}
                            className={inputClass}
                            required
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Jenis Kelamin</label>
                          <select
                            value={form.jenis_kelamin}
                            onChange={(e) => setField("jenis_kelamin", e.target.value)}
                            className={inputClass}
                            required
                          >
                            <option value="">Pilih</option>
                            <option value="L">Laki-laki</option>
                            <option value="P">Perempuan</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Alamat Lengkap</label>
                        <textarea
                          rows={3}
                          value={form.alamat}
                          onChange={(e) => setField("alamat", e.target.value)}
                          placeholder="Jalan, RT/RW, kelurahan, kecamatan, kota, provinsi"
                          className={`${inputClass} resize-none`}
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-[#244275] hover:bg-[#1a325a] text-white font-bold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
                      >
                        Lanjut ke Kartu Identitas
                        <ArrowRight size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className={labelClass}>Kartu Identitas (KTP)</label>

                        {identityFile ? (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
                            {preview ? (
                              <img
                                src={preview}
                                alt="Pratinjau kartu identitas"
                                className="w-full h-40 object-contain rounded-lg bg-white border border-slate-200"
                              />
                            ) : (
                              <div className="w-full h-24 flex items-center justify-center gap-2 rounded-lg bg-white border border-slate-200 text-slate-500 text-sm">
                                <FileText size={20} />
                                File PDF kartu identitas
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-xs text-slate-500 truncate">
                                {identityFile.name}
                              </p>
                              <button
                                type="button"
                                onClick={removeFile}
                                className="text-xs font-bold text-red-600 hover:underline shrink-0"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center gap-2 w-full h-40 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 cursor-pointer hover:bg-slate-100 transition">
                            <Camera size={28} className="text-[#244275]" />
                            <span className="text-sm font-semibold text-[#244275]">
                              Unggah foto KTP
                            </span>
                            <span className="text-xs text-slate-400">
                              JPG, PNG, WEBP, atau PDF (maks. 2MB)
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={labelClass}>Password</label>
                          <input
                            type="password"
                            value={form.password}
                            onChange={(e) => setField("password", e.target.value)}
                            placeholder="Min. 8 karakter"
                            className={inputClass}
                            required
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Konfirmasi Password</label>
                          <input
                            type="password"
                            value={form.password_confirmation}
                            onChange={(e) =>
                              setField("password_confirmation", e.target.value)
                            }
                            placeholder="Ulangi password"
                            className={inputClass}
                            required
                          />
                        </div>
                      </div>

                      <label className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(e) => setAgreed(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#244275]"
                        />
                        <span>
                          Saya menyatakan data yang diisi benar dan menyetujui
                          syarat serta kebijakan privasi SummitGo.
                        </span>
                      </label>

                      <div className="flex gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleBack}
                          disabled={submitting}
                          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition disabled:opacity-60"
                        >
                          <ArrowLeft size={16} />
                          Kembali
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 py-3.5 rounded-xl bg-[#244275] hover:bg-[#1a325a] disabled:opacity-60 text-white font-bold text-sm shadow-md transition"
                        >
                          {submitting ? "Memproses..." : "Daftar Sekarang"}
                        </button>
                      </div>
                    </>
                  )}
                </form>

                <div className="flex items-center gap-3 my-6">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-xs text-slate-400 font-medium">atau</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!apiOrigin) {
                      setErrors(["Konfigurasi API tidak ditemukan."]);
                      return;
                    }
                    window.location.href = `${apiOrigin}/auth/google/redirect`;
                  }}
                  className="w-full py-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition"
                >
                  Daftar dengan Google
                </button>

                <p className="text-center text-sm text-slate-500 mt-6">
                  Sudah punya akun?{" "}
                  <Link
                    to="/login"
                    className="font-bold text-[#244275] hover:underline"
                  >
                    Login
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
