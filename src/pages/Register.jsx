import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ShieldCheck, User } from "lucide-react";
import { Turnstile } from "@marsidev/react-turnstile";
import { googleLogin, register } from "../services/auth/authService";
import {
  getAdminDashboardPath,
  getUserRole,
} from "../services/auth/authHelper";
import GoogleSignInButton from "../components/auth/GoogleSignInButton";
import PasswordInput from "../components/common/PasswordInput";
import AuthHeroPanel from "../components/auth/AuthHeroPanel";

const TURNSTILE_SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY || "";

const initialForm = {
  name: "",
  email: "",
  password: "",
  password_confirmation: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500";

const getErrorMessages = (err) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    return Object.values(data.errors).flat();
  }
  return [data?.message || "Pendaftaran gagal. Silakan coba lagi."];
};

export default function Register() {
  const navigate = useNavigate();
  const turnstileRef = useRef(null);
  const [form, setForm] = useState(initialForm);
  const [captchaToken, setCaptchaToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState(false);
  const [autoLoggedIn, setAutoLoggedIn] = useState(false);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const redirectByRole = (user) => {
    const role = getUserRole(user);
    navigate(getAdminDashboardPath(role) || "/", { replace: true });
  };

  const handleGoogleCredential = async (credential) => {
    try {
      setSubmitting(true);
      setErrors([]);
      const res = await googleLogin({ id_token: credential });
      redirectByRole(res.user || res);
    } catch (err) {
      console.log("ERROR GOOGLE:", err.response?.data || err);
      setErrors(getErrorMessages(err));
    } finally {
      setSubmitting(false);
    }
  };

  const resetCaptcha = () => {
    setCaptchaToken("");
    turnstileRef.current?.reset();
  };

  const validate = () => {
    if (!form.name.trim()) return "Nama lengkap wajib diisi.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return "Format email tidak valid.";
    if (form.password.length < 8) return "Password minimal 8 karakter.";
    if (form.password !== form.password_confirmation)
      return "Konfirmasi password tidak cocok.";
    if (TURNSTILE_SITE_KEY && !captchaToken)
      return "Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const message = validate();
    if (message) {
      setErrors([message]);
      return;
    }

    try {
      setSubmitting(true);
      setErrors([]);

      const res = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        password_confirmation: form.password_confirmation,
        ...(captchaToken ? { captcha_token: captchaToken } : {}),
      });

      const data = res?.data?.data || res?.data || {};
      const token = data?.token || data?.access_token;
      const user = data?.user || data?.data?.user;

      if (token) {
        localStorage.setItem("token", token);
        if (user) {
          localStorage.setItem("user", JSON.stringify(user));
        }
        // Auto-login: langsung masuk
        redirectByRole(user || {});
        return;
      }

      setAutoLoggedIn(false);
      setSuccess(true);
    } catch (err) {
      console.log("ERROR REGISTER:", err.response?.data || err);
      resetCaptcha();
      setErrors(getErrorMessages(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-[0_20px_60px_-20px_rgba(15,23,42,0.25)] lg:grid-cols-2">
        <AuthHeroPanel
          eyebrow="Buat Akun"
          title={<>Mulai petualangan.<span className="mt-2 block text-[#f3e03b]">Satu akun untuk semua.</span></>}
          subtitle="Buat akun untuk memesan tiket pendakian, menyewa peralatan, dan mengelola perjalananmu dalam satu platform."
          points={[
            { icon: User, title: "Daftar singkat", desc: "Cukup nama, email, dan password untuk mulai." },
            { icon: ShieldCheck, title: "Data tetap aman", desc: "Informasi akunmu dikelola dengan aman." },
          ]}
        />

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            {success ? (
              <div className="space-y-6 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
                  <Check size={38} className="stroke-[2.5]" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-600/80">Berhasil</p>
                  <h1 className="mt-2 text-2xl font-black tracking-tight text-[#1a325a]">
                    Pendaftaran Berhasil
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    Akun kamu sudah dibuat. Silakan masuk untuk mulai menggunakan SummitGo.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(autoLoggedIn ? "/" : "/login")}
                  className="w-full rounded-xl bg-[#244275] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#1a325a]"
                >
                  {autoLoggedIn ? "Mulai Jelajahi" : "Masuk ke Akun"}
                </button>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <div className="mb-6 lg:hidden">
                    <Link to="/" className="text-2xl font-black italic tracking-tight text-[#244275]">
                      Summit<span className="text-[#f3e03b]">Go</span>
                    </Link>
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/60">Buat akun baru</p>
                  <h1 className="mt-2 text-3xl font-black tracking-tight text-[#1a325a] sm:text-4xl">
                    Daftar ke SummitGo
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    Lengkapi data di bawah untuk membuat akun.
                  </p>
                </div>

                <div className="mb-6 flex gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5">
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-white/70 hover:text-[#244275]"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/register")}
                    className="flex-1 rounded-xl bg-white py-2.5 text-sm font-bold text-[#244275] shadow-sm transition"
                  >
                    Daftar
                  </button>
                </div>

                {errors.length > 0 && (
                  <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {errors.length === 1 ? (
                      <p>{errors[0]}</p>
                    ) : (
                      <ul className="list-disc space-y-1 pl-5">
                        {errors.map((msg, idx) => (
                          <li key={idx}>{msg}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <GoogleSignInButton
                  onCredential={handleGoogleCredential}
                  disabled={submitting}
                  text="signup_with"
                />

                <div className="my-6 flex items-center gap-4">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">atau</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className={labelClass}>Nama Lengkap</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      className={inputClass}
                      required
                    />
                  </div>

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

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Password</label>
                      <PasswordInput
                        value={form.password}
                        onChange={(e) => setField("password", e.target.value)}
                        placeholder="Min. 8 karakter"
                        autoComplete="new-password"
                        className={inputClass}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Konfirmasi Password</label>
                      <PasswordInput
                        value={form.password_confirmation}
                        onChange={(e) => setField("password_confirmation", e.target.value)}
                        placeholder="Ulangi password"
                        autoComplete="new-password"
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>

                  {TURNSTILE_SITE_KEY && (
                    <div className="flex justify-center rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
                      <Turnstile
                        ref={turnstileRef}
                        siteKey={TURNSTILE_SITE_KEY}
                        onSuccess={(token) => setCaptchaToken(token)}
                        onExpire={() => setCaptchaToken("")}
                        onError={() => {
                          setCaptchaToken("");
                          setErrors(["CAPTCHA gagal dimuat. Coba muat ulang halaman."]);
                        }}
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 w-full rounded-xl bg-[#244275] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#1a325a] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    {submitting ? "Memproses..." : "Buat Akun"}
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500">
                  Sudah punya akun?{" "}
                  <Link to="/login" className="font-bold text-[#244275] hover:underline">
                    Masuk
                  </Link>
                </p>

                <p className="mt-6 text-center text-xs text-slate-400">
                  <Link to="/" className="transition hover:text-[#244275] hover:underline">
                    Kembali ke beranda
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
