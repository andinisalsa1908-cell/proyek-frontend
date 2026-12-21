import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  ChevronRight,
  Edit3,
  FileLock,
  FileText,
  Info,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import AppDialog from "../../../components/common/AppDialog";
import PasswordInput from "../../../components/common/PasswordInput";
import {
  getProfile,
  updateProfile,
  changePassword,
  uploadFoto,
} from "../../../services/user/userService";
import { getBookings } from "../../../services/user/tiketService";

const extractItem = (res) => res?.data?.data || res?.data?.user || res?.data || null;
const extractList = (res) => res?.data?.data?.data || res?.data?.data || res?.data || [];

const resolveAvatar = (value) => {
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

const formatTanggal = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10";

const primaryButtonClassName =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#244275] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#1a325a] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0";

const secondaryButtonClassName =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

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

export default function Profile() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    avatar: "",
    tanggal_lahir: "",
    jenis_kelamin: "",
    experience_level: "",
    preferensi: { lokasi_favorit: "", budget_sewa: "", alat_dimiliki: [] },
  });
  const [bookings, setBookings] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [saving, setSaving] = useState(false);

  const [currentView, setCurrentView] = useState("ubah-profil");

  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    avatar: "",
    avatarFile: null,
    tanggal_lahir: "",
    jenis_kelamin: "",
    experience_level: "",
    preferensi: { lokasi_favorit: "", budget_sewa: "", alat_dimiliki: [] },
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });

  const [dialog, setDialog] = useState({
    open: false,
    variant: "primary",
    title: "",
    message: "",
  });
  const [errorMessage, setErrorMessage] = useState("");
  const avatarObjectUrlRef = useRef(null);

  useRevealOnScroll([currentView, loadingProfile, loadingBookings]);

  const showDialog = (variant, title, message) => {
    setDialog({ open: true, variant, title, message });
  };
  const closeDialog = () => setDialog((prev) => ({ ...prev, open: false }));

  const clearAvatarPreview = useCallback(() => {
    if (avatarObjectUrlRef.current) {
      URL.revokeObjectURL(avatarObjectUrlRef.current);
      avatarObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAvatarPreview();
    };
  }, [clearAvatarPreview]);

  const loadProfile = useCallback(async () => {
    try {
      setLoadingProfile(true);
      const res = await getProfile();
      const data = extractItem(res) || {};
      const preferensi = data.preferensi && typeof data.preferensi === "object" ? data.preferensi : {};
      const mapped = {
        name: data.name || data.nama || "",
        email: data.email || "",
        phone: data.phone || data.no_hp || data.telepon || "",
        avatar: resolveAvatar(data.avatar || data.foto || data.photo || ""),
        tanggal_lahir: data.tanggal_lahir ? String(data.tanggal_lahir).slice(0, 10) : "",
        jenis_kelamin: data.jenis_kelamin || "",
        experience_level: data.experience_level || "",
        preferensi: {
          lokasi_favorit: preferensi.lokasi_favorit || "",
          budget_sewa: preferensi.budget_sewa ?? "",
          alat_dimiliki: Array.isArray(preferensi.alat_dimiliki) ? preferensi.alat_dimiliki : [],
        },
      };
      setProfile(mapped);
      setEditForm({ ...mapped, avatarFile: null });
      try {
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...(JSON.parse(localStorage.getItem("user") || "{}")),
            ...mapped,
          })
        );
      } catch {}
    } catch (err) {
      console.log("ERROR PROFILE:", err.response?.data || err);
      try {
        const local = JSON.parse(localStorage.getItem("user") || "null");
        if (local) {
          const preferensi = local.preferensi && typeof local.preferensi === "object" ? local.preferensi : {};
          const mapped = {
            name: local.name || local.nama || "",
            email: local.email || "",
            phone: local.phone || local.no_hp || local.telepon || "",
            avatar: resolveAvatar(local.avatar || local.foto || local.photo || ""),
            tanggal_lahir: local.tanggal_lahir ? String(local.tanggal_lahir).slice(0, 10) : "",
            jenis_kelamin: local.jenis_kelamin || "",
            experience_level: local.experience_level || "",
            preferensi: {
              lokasi_favorit: preferensi.lokasi_favorit || "",
              budget_sewa: preferensi.budget_sewa ?? "",
              alat_dimiliki: Array.isArray(preferensi.alat_dimiliki) ? preferensi.alat_dimiliki : [],
            },
          };
          setProfile(mapped);
          setEditForm({ ...mapped, avatarFile: null });
        }
      } catch {}
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      setLoadingBookings(true);
      const res = await getBookings();
      const list = extractList(res);
      setBookings(Array.isArray(list) ? list : []);
    } catch (err) {
      console.log("ERROR PROFILE BOOKINGS:", err.response?.data || err);
      setBookings([]);
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (currentView === "riwayat") {
      loadBookings();
    }
  }, [currentView, loadBookings]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      e.target.value = "";
      setErrorMessage("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      e.target.value = "";
      setErrorMessage("Ukuran foto maksimal 2MB.");
      return;
    }

    clearAvatarPreview();
    const previewUrl = URL.createObjectURL(file);
    avatarObjectUrlRef.current = previewUrl;

    setErrorMessage("");
    setEditForm((prev) => ({ ...prev, avatar: previewUrl, avatarFile: file }));
  };

  const handleUpdateProfileSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    try {
      setSaving(true);
      await updateProfile({
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        tanggal_lahir: editForm.tanggal_lahir || null,
        jenis_kelamin: editForm.jenis_kelamin || null,
        experience_level: editForm.experience_level || null,
        preferensi: {
          lokasi_favorit: editForm.preferensi?.lokasi_favorit || "",
          budget_sewa: editForm.preferensi?.budget_sewa === "" ? null : Number(editForm.preferensi?.budget_sewa),
          alat_dimiliki: Array.isArray(editForm.preferensi?.alat_dimiliki)
            ? editForm.preferensi.alat_dimiliki
            : String(editForm.preferensi?.alat_dimiliki || "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
        },
      });

      let fotoGagal = false;

      if (editForm.avatarFile) {
        const formData = new FormData();
        formData.append("foto", editForm.avatarFile);
        try {
          await uploadFoto(formData);
        } catch (err) {
          console.log("ERROR UPLOAD FOTO:", err.response?.data || err);
          fotoGagal = true;
          setErrorMessage(
            err.response?.data?.message ||
              "Data profil tersimpan, tetapi foto gagal diunggah. Silakan coba lagi."
          );
        }
      }

      clearAvatarPreview();
      await loadProfile();

      if (!fotoGagal) {
        showDialog("success", "Profil Diperbarui", "Profil kamu berhasil diperbarui.");
      }
    } catch (err) {
      console.log("ERROR UPDATE PROFILE:", err.response?.data || err);
      setErrorMessage(err.response?.data?.message || "Gagal memperbarui profil.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (passwordForm.password !== passwordForm.password_confirmation) {
      setErrorMessage("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    try {
      setSaving(true);
      await changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.password,
        new_password_confirmation: passwordForm.password_confirmation,
      });
      setPasswordForm({
        current_password: "",
        password: "",
        password_confirmation: "",
      });
      showDialog("success", "Kata Sandi Diubah", "Kata sandi kamu berhasil diperbarui.");
    } catch (err) {
      console.log("ERROR CHANGE PASSWORD:", err.response?.data || err);
      setErrorMessage(err.response?.data?.message || "Gagal mengubah kata sandi.");
    } finally {
      setSaving(false);
    }
  };

  const openView = (view) => {
    setErrorMessage("");
    if (view === "ubah-profil") {
      setEditForm({ ...profile, avatarFile: null });
      clearAvatarPreview();
    }
    setCurrentView(view);
  };

  const menuItems = [
    {
      view: "ubah-profil",
      label: "Ubah Profil",
      description: "Data akun & preferensi",
      icon: Edit3,
    },
    {
      view: "kata-sandi",
      label: "Kata Sandi",
      description: "Keamanan akun",
      icon: Lock,
    },
    {
      view: "riwayat",
      label: "Riwayat Pendakian",
      description: "Pemesanan tiket kamu",
      icon: FileText,
    },
  ];

  const infoItems = [
    {
      view: "tentang",
      label: "Tentang Website",
      description: "Tentang SummitGo",
      icon: Info,
    },
    {
      view: "syarat",
      label: "Syarat & Ketentuan",
      description: "Aturan penggunaan",
      icon: ShieldCheck,
    },
    {
      view: "privasi",
      label: "Kebijakan Privasi",
      description: "Pengelolaan data",
      icon: FileLock,
    },
  ];

  const renderContent = () => {
    switch (currentView) {
      case "ubah-profil":
        return (
          <form onSubmit={handleUpdateProfileSubmit} className="space-y-6">
            {errorMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errorMessage}
              </div>
            )}

            <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-400 flex items-center justify-center">
                {editForm.avatar ? (
                  <img src={editForm.avatar} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-9 w-9" />
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-[#1a325a]">Foto Profil</p>
                <p className="mt-1 text-xs text-slate-500">JPG, PNG, atau WEBP. Maks. 2MB.</p>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">
                  <Camera className="h-4 w-4 text-[#244275]" />
                  <span>Ganti foto</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Nama</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className={inputClassName}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className={inputClassName}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">No. Telepon</label>
                <input
                  type="text"
                  value={editForm.phone || ""}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className={inputClassName}
                  placeholder="Contoh: 08xxxxxxxxxx"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <div className="mb-4">
                <p className="text-sm font-black tracking-tight text-[#1a325a]">Preferensi Rekomendasi</p>
                <p className="mt-1 text-xs text-slate-500">Bantu sistem memberi rekomendasi yang lebih sesuai.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Tanggal lahir</label>
                  <input
                    type="date"
                    value={editForm.tanggal_lahir || ""}
                    onChange={(e) => setEditForm({ ...editForm, tanggal_lahir: e.target.value })}
                    className={inputClassName}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Jenis kelamin</label>
                  <select
                    value={editForm.jenis_kelamin || ""}
                    onChange={(e) => setEditForm({ ...editForm, jenis_kelamin: e.target.value })}
                    className={inputClassName}
                  >
                    <option value="">Pilih</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Level pengalaman</label>
                  <select
                    value={editForm.experience_level || ""}
                    onChange={(e) => setEditForm({ ...editForm, experience_level: e.target.value })}
                    className={inputClassName}
                  >
                    <option value="">Otomatis dari riwayat</option>
                    <option value="beginner">Pemula</option>
                    <option value="intermediate">Menengah</option>
                    <option value="advanced">Berpengalaman</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Lokasi favorit</label>
                  <input
                    type="text"
                    value={editForm.preferensi?.lokasi_favorit || ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        preferensi: { ...editForm.preferensi, lokasi_favorit: e.target.value },
                      })
                    }
                    placeholder="Contoh: Jawa Timur"
                    className={inputClassName}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Budget sewa (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.preferensi?.budget_sewa ?? ""}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        preferensi: { ...editForm.preferensi, budget_sewa: e.target.value },
                      })
                    }
                    placeholder="Contoh: 100000"
                    className={inputClassName}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Alat yang sudah dimiliki</label>
                  <input
                    type="text"
                    value={
                      Array.isArray(editForm.preferensi?.alat_dimiliki)
                        ? editForm.preferensi.alat_dimiliki.join(", ")
                        : editForm.preferensi?.alat_dimiliki || ""
                    }
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        preferensi: { ...editForm.preferensi, alat_dimiliki: e.target.value },
                      })
                    }
                    placeholder="Contoh: tenda, carrier"
                    className={inputClassName}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <button type="submit" disabled={saving} className={primaryButtonClassName}>
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        );

      case "kata-sandi":
        return (
          <form onSubmit={handlePasswordSubmit} className="max-w-2xl space-y-5">
            {errorMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errorMessage}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Kata sandi saat ini</label>
              <PasswordInput
                value={passwordForm.current_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                autoComplete="current-password"
                className={inputClassName}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Kata sandi baru</label>
              <PasswordInput
                value={passwordForm.password}
                onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                autoComplete="new-password"
                className={inputClassName}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Konfirmasi kata sandi baru</label>
              <PasswordInput
                value={passwordForm.password_confirmation}
                onChange={(e) => setPasswordForm({ ...passwordForm, password_confirmation: e.target.value })}
                autoComplete="new-password"
                className={inputClassName}
                required
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button type="submit" disabled={saving} className={primaryButtonClassName}>
                {saving ? "Memperbarui..." : "Perbarui Kata Sandi"}
              </button>
            </div>
          </form>
        );

      case "riwayat":
        return (
          <div>
            {loadingBookings ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-slate-200 p-4">
                    <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-28 animate-pulse rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-600">Belum ada riwayat pendakian.</p>
                <p className="mt-1 text-xs text-slate-400">Pesanan tiketmu akan muncul di sini.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((item, idx) => {
                  const gunungNama =
                    item.gunung?.nama ||
                    item.gunung_nama ||
                    item.nama_gunung ||
                    (typeof item.gunung === "string" ? item.gunung : "Gunung");
                  const tanggal = formatTanggal(item.tanggal_naik || item.tanggal || item.created_at);
                  const status = String(item.status || "-");
                  const kode = item.kode_booking || item.booking_code || `#${item.id || "-"}`;

                  return (
                    <div
                      key={item.id ?? idx}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1a325a]">{gunungNama}</p>
                        <p className="mt-1 text-xs text-slate-500">{tanggal}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600">
                          {status}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#244275]">{kode}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case "tentang":
        return (
          <div className="max-w-3xl space-y-6 text-sm leading-relaxed text-slate-600">
            <div>
              <p>
                <span className="font-semibold text-[#244275]">SummitGo</span> adalah platform pendakian yang membantu
                pendaki merencanakan dan mengelola kebutuhan pendakian dalam satu tempat — dari mencari informasi gunung
                sampai memesan tiket dan menyiapkan perlengkapan.
              </p>
            </div>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Apa yang bisa kamu lakukan</p>
              <ul className="space-y-2">
                {[
                  "Melihat informasi gunung: lokasi, deskripsi, jalur/basecamp, dan detail pendakian.",
                  "Memesan tiket pendakian secara online sesuai basecamp dan tanggal naik.",
                  "Menyewa peralatan pendakian (jika tersedia di basecamp).",
                  "Melihat riwayat pemesanan, status tiket, dan pengajuan.",
                  "Mendapatkan rekomendasi gunung/peralatan yang lebih sesuai dengan kebutuhanmu.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-sm font-bold text-[#1a325a]">Tujuan kami</p>
              <p className="mt-1.5 text-sm text-slate-600">
                Membuat proses persiapan pendakian lebih mudah, rapi, dan transparan bagi pendaki maupun pengelola.
              </p>
            </div>
          </div>
        );

      case "syarat":
        return (
          <div className="max-w-3xl space-y-6 text-sm leading-relaxed text-slate-600">
            <p className="text-slate-500">
              Dengan menggunakan SummitGo, kamu menyetujui ketentuan berikut agar layanan berjalan aman dan tertib.
            </p>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Akun & Data</p>
              <ul className="space-y-2">
                {[
                  "Pengguna wajib mengisi data yang benar dan dapat dipertanggungjawabkan.",
                  "Pengguna bertanggung jawab menjaga kerahasiaan akun dan kata sandi.",
                  "Aktivitas yang terjadi melalui akun menjadi tanggung jawab pemilik akun.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Pemesanan Tiket</p>
              <ul className="space-y-2">
                {[
                  "Pemesanan mengikuti kuota, jadwal, dan aturan yang berlaku di setiap gunung/basecamp.",
                  "Pastikan data pendaki, tanggal naik, dan basecamp sudah benar sebelum melanjutkan pembayaran.",
                  "Status pemesanan mengikuti proses sistem/pengelola (mis. menunggu pembayaran, dikonfirmasi, dibatalkan, selesai).",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Pembayaran, Pembatalan & Peralatan</p>
              <ul className="space-y-2">
                {[
                  "Pembayaran diproses melalui metode yang tersedia di sistem.",
                  "Pembatalan/reschedule mengikuti ketentuan status pesanan dan kebijakan pengelola/basecamp.",
                  "Ketersediaan, harga sewa, dan stok peralatan ditentukan oleh basecamp.",
                  "Pengguna wajib menjaga peralatan yang disewa dan mengikuti aturan pengembalian.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-500">
              SummitGo dapat memperbarui informasi, fitur, dan ketentuan layanan sewaktu-waktu. Versi terbaru akan ditampilkan di halaman ini.
            </div>
          </div>
        );

      case "privasi":
        return (
          <div className="max-w-3xl space-y-6 text-sm leading-relaxed text-slate-600">
            <p className="text-slate-500">
              Kebijakan ini menjelaskan bagaimana SummitGo mengelola data kamu saat menggunakan layanan.
            </p>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Data yang dikumpulkan</p>
              <ul className="space-y-2">
                {[
                  "Data akun: nama, email, nomor telepon, dan foto profil (jika diunggah).",
                  "Data layanan: pemesanan tiket, penyewaan peralatan, pengajuan, dan preferensi profil.",
                  "Data transaksi/aktivitas yang diperlukan untuk memproses dan menampilkan status layanan.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Penggunaan data</p>
              <ul className="space-y-2">
                {[
                  "Memproses login, autentikasi, dan pengelolaan akun.",
                  "Memproses pemesanan tiket, penyewaan peralatan, dan pengajuan admin gunung.",
                  "Menampilkan riwayat, status layanan, serta rekomendasi yang lebih relevan.",
                  "Mengirim informasi penting terkait layanan (mis. status pemesanan/pengajuan).",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-3 text-sm font-bold text-[#1a325a]">Keamanan & kontrol pengguna</p>
              <ul className="space-y-2">
                {[
                  "Kami berupaya menjaga keamanan data dengan kontrol akses dan mekanisme autentikasi.",
                  "Kamu dapat melihat dan memperbarui sebagian data profil melalui halaman Profil.",
                  "Gunakan kata sandi yang kuat dan jangan bagikan kredensial akun kepada siapa pun.",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#244275]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-500">
              Kebijakan privasi dapat diperbarui seiring pengembangan layanan. Versi terbaru akan ditampilkan di halaman ini.
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const activeMeta =
    [...menuItems, ...infoItems].find((item) => item.view === currentView) || menuItems[0];

  return (
    <UserPrivateLayout>
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="home-reveal">
          <p className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#244275]/70">
            <span className="h-px w-8 bg-[#244275]/30" />
            Akun
          </p>
          <h1 className="text-2xl font-black tracking-tight text-[#1a325a] sm:text-3xl">Profil Saya</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Kelola informasi akun, keamanan, dan preferensi pendakianmu.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <aside className="home-reveal space-y-5 lg:sticky lg:top-6">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.3)] sm:p-6">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-slate-400 flex items-center justify-center">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-8 w-8" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-black tracking-tight text-[#1a325a]">
                    {loadingProfile ? "Memuat..." : profile.name || "Nama Pengguna"}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                    <Mail size={12} className="shrink-0 text-slate-400" />
                    <span className="truncate">{profile.email || "-"}</span>
                  </p>
                  {profile.phone ? (
                    <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                      <Phone size={12} className="shrink-0 text-slate-400" />
                      <span className="truncate">{profile.phone}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-3 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.3)]">
              <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Pengaturan</p>
              <div className="space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentView === item.view;
                  return (
                    <button
                      key={item.view}
                      onClick={() => openView(item.view)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all ${
                        active ? "bg-[#244275]/[0.07] text-[#244275]" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? "bg-[#244275] text-white" : "bg-slate-100 text-slate-500"}`}>
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold ${active ? "text-[#244275]" : "text-slate-700"}`}>{item.label}</p>
                        <p className="truncate text-[11px] text-slate-400">{item.description}</p>
                      </div>
                      <ChevronRight size={15} className={`shrink-0 ${active ? "text-[#244275]" : "text-slate-300"}`} />
                    </button>
                  );
                })}
              </div>

              <div className="my-3 border-t border-slate-100" />
              <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Informasi</p>
              <div className="space-y-1">
                {infoItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentView === item.view;
                  return (
                    <button
                      key={item.view}
                      onClick={() => openView(item.view)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all ${
                        active ? "bg-[#244275]/[0.07] text-[#244275]" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? "bg-[#244275] text-white" : "bg-slate-100 text-slate-500"}`}>
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold ${active ? "text-[#244275]" : "text-slate-700"}`}>{item.label}</p>
                        <p className="truncate text-[11px] text-slate-400">{item.description}</p>
                      </div>
                      <ChevronRight size={15} className={`shrink-0 ${active ? "text-[#244275]" : "text-slate-300"}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <section className="home-reveal min-w-0 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.3)] sm:p-7">
            <div className="mb-6 border-b border-slate-100 pb-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Akun</p>
                  <h2 className="mt-1 text-xl font-black tracking-tight text-[#1a325a]">{activeMeta.label}</h2>
                  <p className="mt-1 text-sm text-slate-500">{activeMeta.description}</p>
                </div>
              </div>
            </div>

            {renderContent()}
          </section>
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
    </UserPrivateLayout>
  );
}
