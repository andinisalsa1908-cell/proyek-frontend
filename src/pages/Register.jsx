import React, { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ShieldCheck, User } from "lucide-react";
import { Turnstile } from "@marsidev/react-turnstile";
import { register } from "../services/auth/authService";

const MOUNTAIN_IMAGE =
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1600&auto=format&fit=crop";

<<<<<<< HEAD
const TURNSTILE_SITE_KEY =
  process.env.REACT_APP_TURNSTILE_SITE_KEY || "0x4AAAAAAGiav08f4wxtuW9F";
=======
const TURNSTILE_SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY || "";
>>>>>>> bfaabda (captcha fix)

const initialForm = {
  name: "",
  email: "",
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

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.24 1.26-.96 2.33-2.04 3.05l3.3 2.56c1.93-1.78 3.04-4.4 3.04-7.51 0-.72-.06-1.42-.19-2.09H12z"
    />
    <path
      fill="#34A853"
      d="M12 22c2.7 0 4.97-.9 6.63-2.44l-3.3-2.56c-.91.61-2.08.98-3.33.98-2.56 0-4.73-1.73-5.5-4.05H3.09v2.64A9.997 9.997 0 0 0 12 22z"
    />
    <path
      fill="#4A90E2"
      d="M6.5 13.93A6.01 6.01 0 0 1 6.19 12c0-.67.11-1.31.31-1.93V7.43H3.09A9.997 9.997 0 0 0 2 12c0 1.61.39 3.14 1.09 4.57l3.41-2.64z"
    />
    <path
      fill="#FBBC05"
      d="M12 5.98c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.96 2.99 14.69 2 12 2a9.997 9.997 0 0 0-8.91 5.43l3.41 2.64c.77-2.32 2.94-4.09 5.5-4.09z"
    />
  </svg>
);

export default function Register() {
  const navigate = useNavigate();
  const turnstileRef = useRef(null);
  const [form, setForm] = useState(initialForm);
  const [captchaToken, setCaptchaToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState(false);
  const [autoLoggedIn, setAutoLoggedIn] = useState(false);
  const captchaRef = useRef(null);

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
        setAutoLoggedIn(true);
      }

      setSuccess(true);
    } catch (err) {
      console.log("ERROR REGISTER:", err.response?.data || err);
      setCaptchaToken("");
      captchaRef.current?.reset();
      setErrors(getErrorMessages(err));
      resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[760px]">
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
                    <p className="text-sm font-semibold">Cukup daftar singkat</p>
                    <p className="text-xs text-blue-100 mt-0.5">
                      Nama, email, dan password sudah cukup untuk membuat akun.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck size={18} className="mt-0.5 text-[#f3e03b]" />
                  <div>
                    <p className="text-sm font-semibold">
                      Kami akan menjaga privasi anda
                    </p>
                    <p className="text-xs text-blue-100 mt-0.5">
                      Buat akun untuk merasakan pengalaman terbaik.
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
                    Akun kamu sudah dibuat. Lengkapi data pendaki saat memesan
                    tiket pendakian.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(autoLoggedIn ? "/" : "/login")}
                  className="w-full py-3.5 rounded-xl bg-[#244275] hover:bg-[#1a325a] text-white font-bold text-sm shadow-md transition"
                >
                  {autoLoggedIn ? "Mulai Jelajahi" : "Masuk ke Akun"}
                </button>
              </div>
            ) : (
              <>
                <div className="mb-8 text-center lg:text-left">
                  <div className="lg:hidden mb-4">
                    <Link
                      to="/"
                      className="text-2xl font-black italic text-[#244275]"
                    >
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
                    Daftar sekarang dan nikmati pengalaman terbaik di SummitGo.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2 flex gap-2 mb-6">
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="flex-1 py-2.5 rounded-xl text-sm font-bold transition text-slate-500 hover:text-[#244275]"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/register")}
                    className="flex-1 py-2.5 rounded-xl text-sm font-bold transition bg-white text-[#244275] shadow-sm"
                  >
                    Register
                  </button>
                </div>

                {errors.length > 0 ? (
                  <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 space-y-1">
                    {errors.map((message, idx) => (
                      <p key={idx}>{message}</p>
                    ))}
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Nama Lengkap</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setField("name", e.target.value)}
                        placeholder="Nama kamu"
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

<<<<<<< HEAD
                  <div className="flex justify-center py-1">
                    <Turnstile
                      ref={turnstileRef}
                      siteKey={TURNSTILE_SITE_KEY}
                      onSuccess={(token) => setCaptchaToken(token)}
                      onExpire={() => setCaptchaToken("")}
                      onError={() => setCaptchaToken("")}
                    />
                  </div>
=======
                  {TURNSTILE_SITE_KEY ? (
                    <div className="flex justify-center py-1">
                      <Turnstile
                        ref={captchaRef}
                        siteKey={TURNSTILE_SITE_KEY}
                        onSuccess={(token) => setCaptchaToken(token)}
                        onExpire={() => setCaptchaToken("")}
                        onError={() => setCaptchaToken("")}
                      />
                    </div>
                  ) : null}
>>>>>>> bfaabda (captcha fix)

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-[#244275] hover:bg-[#1a325a] disabled:opacity-60 text-white font-bold text-sm shadow-md transition"
                  >
                    {submitting ? "Memproses..." : "Daftar Sekarang"}
                  </button>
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
                  className="w-full py-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition flex items-center justify-center gap-3"
                >
                  <GoogleIcon />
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