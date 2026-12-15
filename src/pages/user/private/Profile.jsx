import React, { useCallback, useEffect, useRef, useState } from "react";
import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  Edit3,
  FileLock,
  FileText,
  Info,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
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
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#244275]/15 focus:border-[#244275]";

const primaryButtonClassName =
  "px-4 py-2.5 rounded-lg bg-[#244275] text-white text-sm font-medium hover:bg-[#1b355f] transition disabled:opacity-60 disabled:cursor-not-allowed";

const secondaryButtonClassName =
  "px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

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

  const [currentView, setCurrentView] = useState("main");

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

  const [modalMessage, setModalMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const avatarObjectUrlRef = useRef(null);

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
        setModalMessage("Profil berhasil diperbarui.");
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
      await changePassword(passwordForm);
      setPasswordForm({
        current_password: "",
        password: "",
        password_confirmation: "",
      });
      setModalMessage("Kata sandi berhasil diubah.");
    } catch (err) {
      console.log("ERROR CHANGE PASSWORD:", err.response?.data || err);
      setErrorMessage(err.response?.data?.message || "Gagal mengubah kata sandi.");
    } finally {
      setSaving(false);
    }
  };

  const openMain = () => {
    clearAvatarPreview();
    setErrorMessage("");
    setCurrentView("main");
  };

  const handleCloseModal = () => {
    setModalMessage("");
    openMain();
  };

  const menuItems = [
    {
      view: "ubah-profil",
      label: "Ubah Profil",
      description: "Perbarui nama, email, nomor telepon, dan foto.",
      icon: Edit3,
    },
    {
      view: "kata-sandi",
      label: "Kata Sandi",
      description: "Ganti kata sandi akun Anda.",
      icon: Lock,
    },
    {
      view: "riwayat",
      label: "Riwayat Pendakian",
      description: "Lihat riwayat pemesanan dan pendakian.",
      icon: FileText,
    },
  ];

  const infoItems = [
    {
      view: "tentang",
      label: "Tentang Website",
      description: "Informasi singkat tentang SummitGo.",
      icon: Info,
    },
    {
      view: "syarat",
      label: "Syarat & Ketentuan",
      description: "Ketentuan penggunaan layanan.",
      icon: ShieldCheck,
    },
    {
      view: "privasi",
      label: "Kebijakan Privasi",
      description: "Cara pengelolaan data pengguna.",
      icon: FileLock,
    },
  ];

  const renderDynamicContent = () => {
    switch (currentView) {
      case "ubah-profil":
        return {
          title: "Ubah Profil",
          subtitle: "Perbarui informasi akun Anda.",
          content: (
            <form onSubmit={handleUpdateProfileSubmit} className="space-y-5 max-w-2xl">
              {errorMessage && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMessage}
                </div>
              )}

              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center text-slate-400 shrink-0">
                  {editForm.avatar ? (
                    <img src={editForm.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-9 h-9" />
                  )}
                </div>
                <div>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Camera className="w-4 h-4" />
                    <span>Ganti foto</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-slate-500 mt-2">JPG, PNG, atau WEBP. Maks. 2MB.</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className={inputClassName}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className={inputClassName}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">No. Telepon</label>
                <input
                  type="text"
                  value={editForm.phone || ""}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className={inputClassName}
                />
              </div>

              <div className="border-t border-slate-200 pt-5">
                <p className="text-sm font-medium text-slate-800 mb-3">Preferensi rekomendasi</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Tanggal lahir</label>
                    <input
                      type="date"
                      value={editForm.tanggal_lahir || ""}
                      onChange={(e) => setEditForm({ ...editForm, tanggal_lahir: e.target.value })}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Jenis kelamin</label>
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
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Level pengalaman</label>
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
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Lokasi favorit</label>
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
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Budget sewa (Rp)</label>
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
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Alat yang sudah dimiliki</label>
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

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className={primaryButtonClassName}>
                  {saving ? "Menyimpan..." : "Simpan perubahan"}
                </button>
                <button type="button" onClick={openMain} className={secondaryButtonClassName}>
                  Batal
                </button>
              </div>
            </form>
          ),
        };

      case "kata-sandi":
        return {
          title: "Ubah Kata Sandi",
          subtitle: "Gunakan kata sandi yang kuat dan tidak mudah ditebak.",
          content: (
            <form onSubmit={handlePasswordSubmit} className="space-y-5 max-w-2xl">
              {errorMessage && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Kata sandi saat ini</label>
                <PasswordInput
                  value={passwordForm.current_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                  autoComplete="current-password"
                  className={inputClassName}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Kata sandi baru</label>
                <PasswordInput
                  value={passwordForm.password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                  autoComplete="new-password"
                  className={inputClassName}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Konfirmasi kata sandi baru</label>
                <PasswordInput
                  value={passwordForm.password_confirmation}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, password_confirmation: e.target.value })
                  }
                  autoComplete="new-password"
                  className={inputClassName}
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className={primaryButtonClassName}>
                  {saving ? "Memperbarui..." : "Perbarui kata sandi"}
                </button>
                <button type="button" onClick={openMain} className={secondaryButtonClassName}>
                  Batal
                </button>
              </div>
            </form>
          ),
        };

      case "riwayat":
        return {
          title: "Riwayat Pendakian",
          subtitle: "Riwayat pemesanan tiket pendakian Anda.",
          content: (
            <div>
              {loadingBookings ? (
                <p className="text-sm text-slate-500">Memuat riwayat...</p>
              ) : bookings.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada riwayat pendakian.</p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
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
                        className="px-4 py-3 sm:px-5 sm:py-4 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{gunungNama}</p>
                          <p className="text-sm text-slate-500 mt-0.5">{tanggal}</p>
                        </div>
                        <div className="flex items-center gap-3 text-sm sm:text-right">
                          <span className="inline-flex px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 capitalize">
                            {status}
                          </span>
                          <span className="font-mono text-slate-600">{kode}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ),
        };

      case "tentang":
        return {
          title: "Tentang Website",
          subtitle: "Informasi singkat tentang SummitGo.",
          content: (
            <div className="space-y-4 text-sm text-slate-600 leading-relaxed max-w-3xl">
              <p>
                <span className="font-medium text-slate-800">SummitGo</span> adalah platform untuk
                mengakses informasi pendakian, memesan tiket, dan mengelola kebutuhan pendakian gunung.
              </p>
              <div>
                <p className="font-medium text-slate-800 mb-2">Fitur utama</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Informasi gunung, jalur, kuota, dan jadwal pendakian.</li>
                  <li>Pemesanan tiket pendakian secara online.</li>
                  <li>Penyewaan peralatan pendakian.</li>
                  <li>Artikel dan panduan pendakian.</li>
                </ul>
              </div>
            </div>
          ),
        };

      case "syarat":
        return {
          title: "Syarat & Ketentuan",
          subtitle: "Ketentuan penggunaan layanan SummitGo.",
          content: (
            <div className="text-sm text-slate-600 leading-relaxed max-w-3xl">
              <ul className="list-disc pl-5 space-y-2">
                <li>Pengguna wajib memberikan data yang benar saat pendaftaran dan pemesanan.</li>
                <li>Pemesanan tiket mengikuti ketersediaan kuota dan ketentuan pengelola.</li>
                <li>Penyewaan peralatan mengikuti ketersediaan stok dan ketentuan yang berlaku.</li>
                <li>Pengguna bertanggung jawab atas keamanan akun masing-masing.</li>
              </ul>
            </div>
          ),
        };

      case "privasi":
        return {
          title: "Kebijakan Privasi",
          subtitle: "Cara SummitGo mengelola data pengguna.",
          content: (
            <div className="text-sm text-slate-600 leading-relaxed max-w-3xl">
              <ul className="list-disc pl-5 space-y-2">
                <li>Data akun digunakan untuk autentikasi dan pengelolaan profil.</li>
                <li>Data pemesanan dan penyewaan digunakan untuk proses layanan.</li>
                <li>Pengguna dapat memperbarui informasi profil melalui halaman ini.</li>
              </ul>
            </div>
          ),
        };

      default:
        return null;
    }
  };

  const dynamic = renderDynamicContent();

  return (
    <UserPrivateLayout>
      <div className="max-w-4xl mx-auto">
        {modalMessage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-xl shadow-lg p-6 max-w-sm w-full border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800">Berhasil</h3>
              <p className="text-sm text-slate-600 mt-2">{modalMessage}</p>
              <div className="mt-5 flex justify-end">
                <button onClick={handleCloseModal} className={primaryButtonClassName}>
                  OK
                </button>
              </div>
            </div>
          </div>
        )}

        {currentView !== "main" && dynamic ? (
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 sm:px-6 border-b border-slate-200">
              <button
                onClick={openMain}
                className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#244275] mb-3"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
              <h1 className="text-xl font-semibold text-slate-800">{dynamic.title}</h1>
              <p className="text-sm text-slate-500 mt-1">{dynamic.subtitle}</p>
            </div>
            <div className="px-5 py-5 sm:px-6 sm:py-6">{dynamic.content}</div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center text-slate-400 shrink-0">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-9 h-9" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h1 className="text-xl font-semibold text-slate-800 truncate">
                    {loadingProfile ? "Memuat profil..." : profile.name || "Nama Pengguna"}
                  </h1>
                  <p className="text-sm text-slate-500 truncate">{profile.email || "-"}</p>
                  {profile.phone ? (
                    <p className="text-sm text-slate-500 mt-0.5">{profile.phone}</p>
                  ) : null}
                </div>

                <button
                  onClick={() => {
                    setErrorMessage("");
                    setEditForm({ ...profile, avatarFile: null });
                    setCurrentView("ubah-profil");
                  }}
                  className={secondaryButtonClassName}
                >
                  Edit profil
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-800">Pengaturan Akun</h2>
              </div>
              <div className="divide-y divide-slate-200">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.view}
                      onClick={() => {
                        setErrorMessage("");
                        if (item.view === "ubah-profil") {
                          setEditForm({ ...profile, avatarFile: null });
                        }
                        setCurrentView(item.view);
                      }}
                      className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-slate-50 transition"
                    >
                      <Icon className="w-5 h-5 text-[#244275] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800">{item.label}</p>
                        <p className="text-sm text-slate-500">{item.description}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-800">Informasi</h2>
              </div>
              <div className="divide-y divide-slate-200">
                {infoItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.view}
                      onClick={() => {
                        setErrorMessage("");
                        setCurrentView(item.view);
                      }}
                      className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-slate-50 transition"
                    >
                      <Icon className="w-5 h-5 text-[#244275] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800">{item.label}</p>
                        <p className="text-sm text-slate-500">{item.description}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </UserPrivateLayout>
  );
}
