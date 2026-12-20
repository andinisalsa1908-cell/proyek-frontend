import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getBasecampDetail } from "../../../services/user/basecampService";
import { createBooking } from "../../../services/user/tiketService";

const extractItem = (res) =>
  res?.data?.data || res?.data?.basecamp || res?.data || null;

const resolveImage = (value) => {
  if (!value) return "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee";
  if (/^https?:\/\//i.test(value)) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

const MAX_IDENTITY_SIZE = 2 * 1024 * 1024;

const emptyPendaki = () => ({
  nama: "",
  alamat: "",
  nik: "",
  no_hp: "",
  tanggal_lahir: "",
  jenis_kelamin: "",
  kartu_identitas: null,
  preview: "",
});

const labelClass =
  "block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 mb-1.5";

const fieldClass =
  "w-full bg-slate-50 border border-slate-200 px-3.5 py-3 rounded-xl text-slate-700 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-[#244275] focus:bg-white focus:ring-4 focus:ring-[#244275]/10";

const getErrorMessages = (err) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    return Object.values(data.errors).flat();
  }
  return [data?.message || "Gagal membuat pemesanan. Silakan coba lagi."];
};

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

export default function BookingBasecamp() {
  const { id, basecampId } = useParams();
  const navigate = useNavigate();

  const [basecamp, setBasecamp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState(false);
  const [bookingCode, setBookingCode] = useState("");
  const [bookingId, setBookingId] = useState("");

  const [form, setForm] = useState({
    tanggal_masuk: "",
    tanggal_keluar: "",
    jumlah_pendaki: 1,
  });
  const [pendakiList, setPendakiList] = useState([emptyPendaki()]);

  useRevealOnScroll([loading, error, success, form.tanggal_masuk, form.tanggal_keluar]);

  useEffect(() => {
    const fetchBasecamp = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getBasecampDetail(basecampId);
        const data = extractItem(res);
        if (!data) throw new Error("Data basecamp tidak ditemukan.");
        setBasecamp(data);
      } catch (err) {
        console.log("ERROR BOOKING BASECAMP:", err.response?.data || err);
        setError("Gagal memuat data basecamp. Silakan coba lagi.");
        setBasecamp(null);
      } finally {
        setLoading(false);
      }
    };

    if (basecampId) fetchBasecamp();
  }, [basecampId]);

  // Sesuaikan jumlah form data diri dengan jumlah pendaki
  useEffect(() => {
    const jumlah = Math.max(1, Math.min(10, Number(form.jumlah_pendaki) || 1));
    setPendakiList((prev) => {
      if (prev.length === jumlah) return prev;
      if (prev.length < jumlah) {
        return [
          ...prev,
          ...Array.from({ length: jumlah - prev.length }, emptyPendaki),
        ];
      }
      return prev.slice(0, jumlah);
    });
  }, [form.jumlah_pendaki]);

  const harga = basecamp?.harga_tiket ?? basecamp?.harga ?? basecamp?.price;
  const totalBiaya =
    harga !== null && harga !== undefined && harga !== ""
      ? Number(harga) * pendakiList.length
      : null;

  const showPendakiForms = useMemo(() => {
    return Boolean(form.tanggal_masuk && form.tanggal_keluar);
  }, [form.tanggal_masuk, form.tanggal_keluar]);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePendakiChange = (index, field, value) => {
    setPendakiList((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handlePendakiFile = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type) &&
      file.type !== "application/pdf"
    ) {
      setErrors([`Pendaki ${index + 1}: kartu identitas harus berupa JPG/PNG/WEBP atau PDF.`]);
      return;
    }
    if (file.size > MAX_IDENTITY_SIZE) {
      setErrors([`Pendaki ${index + 1}: ukuran kartu identitas maksimal 2MB.`]);
      return;
    }

    setErrors([]);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPendakiList((prev) =>
        prev.map((item, idx) =>
          idx === index
            ? {
                ...item,
                kartu_identitas: file,
                preview: file.type.startsWith("image/") ? reader.result : "",
              }
            : item
        )
      );
    };
    reader.readAsDataURL(file);
  };

  const removePendakiFile = (index) => {
    setPendakiList((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, kartu_identitas: null, preview: "" }
          : item
      )
    );
  };

  const validateForm = () => {
    if (!form.tanggal_masuk) return ["Tanggal masuk wajib diisi."];
    if (!form.tanggal_keluar) return ["Tanggal keluar wajib diisi."];
    if (form.tanggal_keluar < form.tanggal_masuk) {
      return ["Tanggal keluar tidak boleh sebelum tanggal masuk."];
    }

    const jumlah = Number(form.jumlah_pendaki) || 0;
    if (jumlah < 1) return ["Jumlah pendaki minimal 1 orang."];
    if (jumlah > 10) return ["Jumlah pendaki maksimal 10 orang per pemesanan."];

    for (let i = 0; i < pendakiList.length; i += 1) {
      const p = pendakiList[i];
      const label = `Pendaki ${i + 1}`;

      if (!p.nama.trim()) return [`${label}: nama lengkap wajib diisi.`];
      if (!p.alamat.trim()) return [`${label}: alamat wajib diisi.`];
      if (!/^\d{16}$/.test(p.nik.trim())) {
        return [`${label}: NIK harus terdiri dari 16 digit angka.`];
      }
      if (!/^[0-9+\-\s]{9,16}$/.test(p.no_hp.trim())) {
        return [`${label}: nomor HP tidak valid.`];
      }
      if (!p.tanggal_lahir) return [`${label}: tanggal lahir wajib diisi.`];
      if (!p.jenis_kelamin) return [`${label}: jenis kelamin wajib dipilih.`];
      if (!p.kartu_identitas) return [`${label}: kartu identitas wajib diunggah.`];
    }

    return [];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);

    const messages = validateForm();
    if (messages.length > 0) {
      setErrors(messages);
      return;
    }

    const gunungId = basecamp?.gunung_id || basecamp?.gunung?.id || id;

    try {
      setSubmitting(true);

      const payload = new FormData();
      payload.append("gunung_id", gunungId ? String(gunungId) : "");
      payload.append("basecamp_id", String(basecampId || ""));
      payload.append("tanggal_masuk", form.tanggal_masuk);
      payload.append("tanggal_keluar", form.tanggal_keluar);
      payload.append("tanggal", form.tanggal_masuk);
      payload.append("tanggal_naik", form.tanggal_masuk);
      payload.append("jumlah_pendaki", String(pendakiList.length));

      pendakiList.forEach((p, idx) => {
        payload.append(`anggota[${idx}][nama]`, p.nama.trim());
        payload.append(`anggota[${idx}][alamat]`, p.alamat.trim());
        payload.append(`anggota[${idx}][no_hp]`, p.no_hp.trim());
        payload.append(`anggota[${idx}][tanggal_lahir]`, p.tanggal_lahir);
        payload.append(`anggota[${idx}][jenis_kelamin]`, p.jenis_kelamin);
        payload.append(`anggota[${idx}][identitas]`, p.nik.trim());
        payload.append(`anggota[${idx}][foto_identitas]`, p.kartu_identitas);
      });

      const res = await createBooking(payload);
      const data = res?.data?.data || res?.data?.booking || res?.data || {};
      setBookingCode(data?.kode_booking || data?.booking_code || "");
      setBookingId(data?.id || data?.booking_id || "");
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.log("ERROR BOOKING:", err.response?.data || err);
      setErrors(getErrorMessages(err));
    } finally {
      setSubmitting(false);
    }
  };

  const backUrl = `/gunung/${id}/basecamp/${basecampId}`;
  const image = resolveImage(
    basecamp?.foto_utama || basecamp?.foto || basecamp?.image || basecamp?.gambar
  );
  const nama = basecamp?.nama || basecamp?.name || "Basecamp";
  const lokasi = basecamp?.lokasi || basecamp?.location || basecamp?.alamat || "-";
  const gunungNama = basecamp?.gunung?.nama || basecamp?.nama_gunung || "";

  const step1Done = Boolean(
    form.tanggal_masuk &&
      form.tanggal_keluar &&
      form.tanggal_keluar >= form.tanggal_masuk &&
      Number(form.jumlah_pendaki) >= 1
  );
  const step2Done =
    showPendakiForms &&
    pendakiList.length > 0 &&
    pendakiList.every(
      (p) =>
        p.nama.trim() &&
        p.alamat.trim() &&
        /^\d{16}$/.test(p.nik.trim()) &&
        /^[0-9+\-\s]{9,16}$/.test(p.no_hp.trim()) &&
        p.tanggal_lahir &&
        p.jenis_kelamin
    );
  const step3Done =
    showPendakiForms && pendakiList.length > 0 && pendakiList.every((p) => p.kartu_identitas);
  const step4Done = success;

  const steps = [
    {
      id: "jadwal",
      title: "Pilih jadwal pendakian",
      desc: "Tentukan tanggal masuk, keluar, dan jumlah pendaki.",
      icon: CalendarDays,
      done: step1Done,
      active: !step1Done,
    },
    {
      id: "data",
      title: "Isi data diri pendaki",
      desc: "Lengkapi identitas setiap pendaki sesuai KTP.",
      icon: Users,
      done: step2Done,
      active: step1Done && !step2Done,
    },
    {
      id: "ktp",
      title: "Unggah kartu identitas",
      desc: "Upload foto KTP/PDF untuk tiap pendaki.",
      icon: CreditCard,
      done: step3Done,
      active: step2Done && !step3Done,
    },
    {
      id: "konfirmasi",
      title: "Konfirmasi & pesan tiket",
      desc: "Periksa data lalu kirim pemesanan.",
      icon: FileCheck2,
      done: step4Done,
      active: step1Done && step2Done && step3Done && !step4Done,
    },
    {
      id: "lanjut",
      title: "Lanjut setelah booking",
      desc: "Bayar atau sewa peralatan (opsional).",
      icon: CheckCircle2,
      done: false,
      active: step4Done,
    },
  ];

  const renderHeader = () => (
    <header className="relative overflow-hidden bg-[#244275] text-white">
      <img
        src={image}
        alt={nama}
        className="absolute inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1a3563]/96 via-[#244275]/88 to-[#244275]/65" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.45)_1px,transparent_1px)] [background-size:72px_72px]" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center">
            <img
              src="/logo.png"
              alt="Logo SummitGo"
              className="h-11 w-auto object-contain md:h-14"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            <span className="sr-only">SummitGo</span>
          </Link>

          <Link
            to={backUrl}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/90 backdrop-blur-sm transition-all hover:bg-white/15 hover:text-white sm:text-sm"
          >
            <ArrowLeft size={16} />
            Kembali ke Basecamp
          </Link>
        </div>

        <div className="mt-8 max-w-3xl">
          <p className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#f3e03b]">
            <span className="h-px w-8 bg-[#f3e03b]/70" />
            Pemesanan Tiket{gunungNama ? ` • ${gunungNama}` : ""}
          </p>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
            {loading ? "Memuat..." : nama}
          </h1>
          {!loading ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-blue-100/90">
              <span className="inline-flex items-center gap-2">
                <MapPin size={15} className="text-[#f3e03b]" />
                {lokasi}
              </span>
              {harga !== null && harga !== undefined && harga !== "" ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-white/40" />
                  Rp {Number(harga).toLocaleString("id-ID")} / orang
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );

  const renderStepper = () => (
    <aside className="home-reveal lg:sticky lg:top-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_35px_-20px_rgba(15,23,42,0.3)] sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
          Alur Pemesanan
        </p>
        <h2 className="mt-2 text-lg font-black tracking-tight text-[#1a325a]">
          Langkah booking tiket
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Ikuti langkah ini agar pemesananmu lancar.
        </p>

        <div className="mt-6 space-y-0">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isLast = index === steps.length - 1;
            return (
              <div key={step.id} className="grid grid-cols-[40px_1fr] gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold transition-colors ${
                      step.done
                        ? "border-emerald-200 bg-emerald-500 text-white"
                        : step.active
                        ? "border-[#244275] bg-[#244275] text-white shadow-[0_8px_18px_-10px_rgba(36,66,117,0.9)]"
                        : "border-slate-200 bg-slate-50 text-slate-400"
                    }`}
                  >
                    {step.done ? <Check size={16} strokeWidth={2.5} /> : <Icon size={16} />}
                  </div>
                  {!isLast ? (
                    <div
                      className={`my-1 w-px flex-1 min-h-[28px] ${
                        step.done ? "bg-emerald-300" : "bg-slate-200"
                      }`}
                    />
                  ) : null}
                </div>

                <div className={`${isLast ? "pb-0" : "pb-5"} pt-1.5`}>
                  <p
                    className={`text-sm font-bold ${
                      step.done
                        ? "text-emerald-700"
                        : step.active
                        ? "text-[#1a325a]"
                        : "text-slate-500"
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{step.desc}</p>
                  {step.active && !step.done ? (
                    <span className="mt-2 inline-flex rounded-full bg-[#244275]/[0.07] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#244275]">
                      Sedang diisi
                    </span>
                  ) : null}
                  {step.done ? (
                    <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                      Selesai
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#244275]" />
            <p className="text-xs leading-relaxed text-slate-500">
              Data pendaki dan kartu identitas digunakan untuk verifikasi tiket saat check-in di basecamp.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );

  if (loading || error || !basecamp) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        {renderHeader()}
        <main className="relative z-10 mx-auto -mt-16 max-w-6xl px-4 sm:px-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-[0_18px_50px_-24px_rgba(15,23,42,0.35)]">
            {error ? (
              <>
                <p className="mb-4 text-sm font-medium text-red-500">{error}</p>
                <Link to={backUrl} className="font-bold text-[#244275] hover:underline">
                  Kembali ke detail basecamp
                </Link>
              </>
            ) : (
              <div className="space-y-3">
                <div className="mx-auto h-10 w-10 animate-pulse rounded-full bg-slate-200" />
                <p className="text-slate-500">Memuat data basecamp...</p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] pb-16">
        {renderHeader()}
        <main className="relative z-10 mx-auto -mt-16 max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
            <div className="home-reveal rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[0_18px_50px_-24px_rgba(15,23,42,0.35)] sm:p-10">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
                <CheckCircle2 size={40} className="stroke-[1.8]" />
              </div>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-600">Berhasil</p>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-[#1a325a] md:text-3xl">
                Pemesanan tiket dibuat
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
                Tiket pendakian untuk <span className="font-semibold text-[#1a325a]">{nama}</span> berhasil dibuat.
                Kamu bisa lanjut menyewa peralatan pendakian sekarang, atau lewati jika sudah punya peralatan sendiri.
              </p>

              {bookingCode ? (
                <div className="mt-6 inline-block rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Kode Booking
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tracking-wide text-[#244275]">
                    {bookingCode}
                  </p>
                </div>
              ) : null}

              <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-left text-xs leading-relaxed text-slate-600">
                <span className="font-bold text-[#244275]">Opsional:</span> Penyewaan peralatan tidak wajib. Jika memilih, kamu bisa langsung bayar melalui Midtrans dan menunggu konfirmasi.
              </div>

              <div className="mt-8 flex flex-col items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    navigate("/sewa-alat", {
                      state: {
                        fromBooking: true,
                        bookingId,
                        bookingCode,
                        basecampId: String(basecampId || ""),
                        basecampName: nama,
                        totalTiket: totalBiaya || 0,
                        jumlahPendaki: pendakiList.length,
                      },
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-green-700 sm:w-auto"
                >
                  Sewa Peralatan (Opsional)
                  <ArrowLeft size={16} className="rotate-180" />
                </button>
                <Link
                  to="/riwayat"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-[#244275] px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-[#1a325a] sm:w-auto"
                >
                  Lewati, Lihat Riwayat
                </Link>
                <Link
                  to={backUrl}
                  className="text-sm font-semibold text-slate-500 transition-colors hover:text-[#244275]"
                >
                  Kembali ke Basecamp
                </Link>
              </div>
            </div>

            {renderStepper()}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] pb-16">
      {renderHeader()}

      <main className="relative z-10 mx-auto -mt-16 max-w-6xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <form
            onSubmit={handleSubmit}
            className="home-reveal space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_18px_50px_-24px_rgba(15,23,42,0.35)] sm:p-8"
          >
            {errors.length > 0 ? (
              <div className="space-y-1 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errors.map((message, idx) => (
                  <p key={idx}>{message}</p>
                ))}
              </div>
            ) : null}

            {/* JADWAL PENDAKIAN */}
            <section className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275] ring-1 ring-[#244275]/10">
                  <CalendarDays size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Langkah 1</p>
                  <h2 className="mt-1 text-lg font-black tracking-tight text-[#1a325a]">Jadwal pendakian</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">
                    Tentukan tanggal dan jumlah pendaki. Form data diri akan muncul sesuai jumlah pendaki.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Tanggal Masuk</label>
                  <input
                    type="date"
                    value={form.tanggal_masuk}
                    onChange={(e) => setField("tanggal_masuk", e.target.value)}
                    className={fieldClass}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Tanggal Keluar</label>
                  <input
                    type="date"
                    value={form.tanggal_keluar}
                    onChange={(e) => setField("tanggal_keluar", e.target.value)}
                    className={fieldClass}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Jumlah Pendaki</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={form.jumlah_pendaki}
                    onChange={(e) => setField("jumlah_pendaki", e.target.value)}
                    className={fieldClass}
                    required
                  />
                </div>
              </div>

              {totalBiaya !== null ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-[#1a325a]">Estimasi biaya tiket</p>
                    <p className="text-xs text-slate-500">{pendakiList.length} pendaki × Rp {Number(harga).toLocaleString("id-ID")}</p>
                  </div>
                  <span className="text-base font-black tracking-tight text-[#244275]">
                    Rp {totalBiaya.toLocaleString("id-ID")}
                  </span>
                </div>
              ) : null}
            </section>

            <div className="border-t border-slate-100" />

            {/* DATA DIRI PENDAKI */}
            {showPendakiForms ? (
              <section className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#244275]/[0.07] text-[#244275] ring-1 ring-[#244275]/10">
                    <Users size={18} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Langkah 2 & 3</p>
                    <h2 className="mt-1 text-lg font-black tracking-tight text-[#1a325a]">Data diri pendaki</h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">
                      Lengkapi data diri dan unggah kartu identitas untuk setiap pendaki.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {pendakiList.map((pendaki, idx) => (
                    <div
                      key={idx}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                        <div>
                          <p className="text-sm font-extrabold text-[#1a325a]">Pendaki {idx + 1}</p>
                          <p className="text-[11px] text-slate-500">Data diri & kartu identitas</p>
                        </div>
                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                          #{idx + 1}
                        </span>
                      </div>

                      <div>
                        <label className={labelClass}>Nama Lengkap</label>
                        <input
                          type="text"
                          value={pendaki.nama}
                          onChange={(e) => handlePendakiChange(idx, "nama", e.target.value)}
                          placeholder="Sesuai kartu identitas"
                          className={fieldClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Alamat</label>
                        <input
                          type="text"
                          value={pendaki.alamat}
                          onChange={(e) => handlePendakiChange(idx, "alamat", e.target.value)}
                          placeholder="Alamat lengkap"
                          className={fieldClass}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>NIK</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={16}
                            value={pendaki.nik}
                            onChange={(e) =>
                              handlePendakiChange(idx, "nik", e.target.value.replace(/\D/g, ""))
                            }
                            placeholder="16 digit NIK"
                            className={fieldClass}
                            required
                          />
                        </div>
                        <div>
                          <label className={labelClass}>No. HP</label>
                          <input
                            type="tel"
                            value={pendaki.no_hp}
                            onChange={(e) => handlePendakiChange(idx, "no_hp", e.target.value)}
                            placeholder="08xxxxxxxxxx"
                            className={fieldClass}
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>Tgl Lahir</label>
                          <input
                            type="date"
                            max={new Date().toISOString().split("T")[0]}
                            value={pendaki.tanggal_lahir}
                            onChange={(e) =>
                              handlePendakiChange(idx, "tanggal_lahir", e.target.value)
                            }
                            className={fieldClass}
                            required
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Jenis Kelamin</label>
                          <select
                            value={pendaki.jenis_kelamin}
                            onChange={(e) =>
                              handlePendakiChange(idx, "jenis_kelamin", e.target.value)
                            }
                            className={fieldClass}
                            required
                          >
                            <option value="">Pilih</option>
                            <option value="L">Laki-laki</option>
                            <option value="P">Perempuan</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Kartu Identitas (KTP)</label>

                        {pendaki.kartu_identitas ? (
                          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
                            {pendaki.preview ? (
                              <img
                                src={pendaki.preview}
                                alt={`Kartu identitas pendaki ${idx + 1}`}
                                className="h-32 w-full rounded-xl border border-slate-100 bg-slate-50 object-contain"
                              />
                            ) : (
                              <div className="flex h-16 w-full items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-xs text-slate-500">
                                File PDF kartu identitas
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-[11px] text-slate-500">
                                {pendaki.kartu_identitas.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => removePendakiFile(idx)}
                                className="shrink-0 text-[11px] font-bold text-red-600 hover:underline"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex h-28 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 bg-white transition hover:border-[#244275]/30 hover:bg-slate-50">
                            <Camera size={20} className="text-[#244275]" />
                            <span className="text-xs font-semibold text-[#244275]">
                              Unggah foto KTP
                            </span>
                            <span className="text-[10px] text-slate-400">
                              JPG, PNG, WEBP, atau PDF (maks. 2MB)
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              onChange={(e) => handlePendakiFile(idx, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#244275] ring-1 ring-slate-200">
                  <Users size={20} />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#1a325a]">Data pendaki belum ditampilkan</p>
                <p className="mt-1 text-sm text-slate-500">
                  Isi tanggal masuk dan tanggal keluar terlebih dahulu untuk menampilkan form data diri pendaki.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Link
                to={backUrl}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-[#244275]"
              >
                <ArrowLeft size={16} />
                Kembali ke Basecamp
              </Link>
              <button
                type="submit"
                disabled={submitting || !showPendakiForms}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:w-auto"
              >
                {submitting ? "Memproses..." : "Pesan Sekarang"}
                {!submitting ? <ArrowLeft size={16} className="rotate-180" /> : null}
              </button>
            </div>

            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#244275]" />
              Pastikan data pendaki sesuai kartu identitas agar proses check-in di basecamp berjalan lancar.
            </p>
          </form>

          {renderStepper()}
        </div>
      </main>
    </div>
  );
}
