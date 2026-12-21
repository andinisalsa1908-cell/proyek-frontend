import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Turnstile } from "@marsidev/react-turnstile";
import { Mountain, ShieldCheck, Ticket } from "lucide-react";
import { googleLogin, login } from "../services/auth/authService";
import {
  getAdminDashboardPath,
  getUserRole,
} from "../services/auth/authHelper";
import GoogleSignInButton from "../components/auth/GoogleSignInButton";
import PasswordInput from "../components/common/PasswordInput";
import AppDialog from "../components/common/AppDialog";
import AuthHeroPanel from "../components/auth/AuthHeroPanel";

const TURNSTILE_SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY || "";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [dialog, setDialog] = useState({ open: false, variant: "danger", title: "", message: "" });
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const turnstileRef = useRef(null);

  const redirectParam = searchParams.get("redirect");
  const safeRedirect =
    redirectParam &&
    redirectParam.startsWith("/") &&
    !redirectParam.startsWith("//")
      ? redirectParam
      : "";

  const showDialog = (variant, title, message) =>
    setDialog({ open: true, variant, title, message });
  const closeDialog = () => setDialog((p) => ({ ...p, open: false }));

  const redirectByRole = (user) => {
    const role = getUserRole(user);
    const adminPath = getAdminDashboardPath(role);

    if (adminPath) {
      navigate(adminPath, { replace: true });
      return;
    }

    if (!role) {
      navigate(safeRedirect || "/", { replace: true });
      return;
    }

    navigate(safeRedirect || "/", { replace: true });
  };

  useEffect(() => {
    const token = searchParams.get("token");
    const userParam = searchParams.get("user");
    const error = searchParams.get("error");

    if (error) {
      showDialog("danger", "Login Gagal", error);
      return;
    }

    if (token) {
      localStorage.setItem("token", token);

      if (userParam) {
        try {
          const decoded = JSON.parse(decodeURIComponent(userParam));
          localStorage.setItem("user", JSON.stringify(decoded));
          redirectByRole(decoded);
          return;
        } catch {
          // lanjut ambil profil via API jika tersedia
        }
      }

      // fallback: coba ambil profil user dari token
      (async () => {
        try {
          const res = await fetch(`${process.env.REACT_APP_API_URL}/user/profile`, {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          });
          const data = await res.json();
          const user = data?.data || data?.user || data;
          if (user) {
            localStorage.setItem("user", JSON.stringify(user));
            redirectByRole(user);
            return;
          }
        } catch {
          // abaikan
        }
        navigate(safeRedirect || "/", { replace: true });
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, safeRedirect]);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      showDialog("primary", "Verifikasi Diperlukan", "Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await login({
        email,
        password,
        ...(captchaToken ? { captcha_token: captchaToken } : {}),
      });
      const user = res.user || res;

      const role = getUserRole(user);

      if (!role) {
        showDialog("danger", "Role Tidak Ditemukan", "Akun kamu tidak memiliki role yang valid.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(user));
      redirectByRole(user);
    } catch (err) {
      console.log("ERROR:", err.response?.data || err);
      setCaptchaToken("");
      turnstileRef.current?.reset();
      showDialog("danger", "Login Gagal", err.response?.data?.message || "Login gagal. Periksa email dan kata sandi kamu.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    try {
      setSubmitting(true);
      const res = await googleLogin({ id_token: credential });
      redirectByRole(res.user || res);
    } catch (err) {
      console.log("ERROR GOOGLE:", err.response?.data || err);
      showDialog(
        "danger",
        "Login Google Gagal",
        err.response?.data?.message || "Login dengan Google gagal. Silakan coba lagi."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white shadow-[0_20px_60px_-20px_rgba(15,23,42,0.25)] lg:grid-cols-2">
        <AuthHeroPanel
          eyebrow="Masuk ke Akun"
          title={<>Naik lebih siap.<span className="mt-2 block text-[#f3e03b]">Mulai dari sini.</span></>}
          subtitle="Masuk untuk memesan tiket pendakian, kelola perjalanan, dan lanjutkan rencana petualanganmu."
          points={[
            { icon: Ticket, title: "Booking terintegrasi", desc: "Pesan tiket resmi dalam satu alur." },
            { icon: Mountain, title: "Info gunung lengkap", desc: "Jalur, kuota, dan basecamp." },
            { icon: ShieldCheck, title: "Akun aman", desc: "Data dan aktivitas pendakianmu tersimpan rapi." },
          ]}
        />

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <div className="mb-6 lg:hidden">
                <Link to="/" className="text-2xl font-black italic tracking-tight text-[#244275]">
                  Summit<span className="text-[#f3e03b]">Go</span>
                </Link>
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/60">Selamat datang kembali</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-[#1a325a] sm:text-4xl">
                Masuk ke SummitGo
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Masuk untuk melanjutkan rencana pendakianmu.
              </p>
            </div>

            <div className="mb-6 flex gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5">
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="flex-1 rounded-xl bg-white py-2.5 text-sm font-bold text-[#244275] shadow-sm transition"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-white/70 hover:text-[#244275]"
              >
                Daftar
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Password
                </label>
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10"
                  required
                />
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
                      showDialog("danger", "CAPTCHA Gagal", "CAPTCHA gagal dimuat. Coba muat ulang halaman.");
                    }}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#244275] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#1a325a] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {submitting ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">atau</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              disabled={submitting}
              text="signin_with"
            />

            <p className="mt-7 text-center text-sm text-slate-500">
              Belum punya akun?{" "}
              <Link to="/register" className="font-bold text-[#244275] hover:underline">
                Daftar sekarang
              </Link>
            </p>

            <p className="mt-6 text-center text-xs text-slate-400">
              <Link to="/" className="transition hover:text-[#244275] hover:underline">
                Kembali ke beranda
              </Link>
            </p>
          </div>
        </div>
      </div>

      <AppDialog
        open={dialog.open}
        variant={dialog.variant}
        title={dialog.title}
        message={dialog.message}
        confirmLabel="OK"
        showCancel={false}
        onConfirm={closeDialog}
        onCancel={closeDialog}
      />
    </div>
  );
};

export default Login;
