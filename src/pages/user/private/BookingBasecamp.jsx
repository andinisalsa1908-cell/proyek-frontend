import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  MapPin,
  ShieldCheck,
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
  "block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5";

const fieldClass =
  "w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#244275]";

const getErrorMessages = (err) => {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    return Object.values(data.errors).flat();
  }
  return [data?.message || "Gagal membuat pemesanan. Silakan coba lagi."];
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

  const renderHeader = () => (
    <header className="relative overflow-hidden bg-[#244275] text-white">
      <img
        src={image}
        alt={nama}
        className="absolute inset-0 w-full h-full object-cover opacity-25"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#244275]/95 via-[#244275]/80 to-[#244275]/55" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-24">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center">
            <img
              src="/logo.png"
              alt="Logo SummitGo"
              className="h-12 md:h-14 w-auto object-contain"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            <span className="sr-only">SummitGo</span>
          </Link>

          <Link
            to={backUrl}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-2 rounded-full transition-all"
          >
            <ArrowLeft size={16} />
            Kembali ke Basecamp
          </Link>
        </div>

        <div className="mt-8 space-y-2">
          <span className="inline-block bg-white/15 backdrop-blur-sm border border-white/20 text-white text-[11px] font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
            Pemesanan Tiket{gunungNama ? ` • ${gunungNama}` : ""}
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            {loading ? "Memuat..." : nama}
          </h1>
          {!loading ? (
            <>
              <p className="text-blue-100 text-sm inline-flex items-center gap-2">
                <MapPin size={16} />
                {lokasi}
              </p>
              {harga !== null && harga !== undefined && harga !== "" ? (
                <p className="text-sm">
                  <span className="text-blue-100">Harga tiket: </span>
                  <span className="font-bold text-[#f3e03b]">
                    Rp {Number(harga).toLocaleString("id-ID")}
                  </span>
                  <span className="text-blue-100"> / orang</span>
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </header>
  );

  if (loading || error || !basecamp) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pb-16">
        {renderHeader()}
        <main className="max-w-4xl mx-auto px-4 sm:px-6 -mt-16 relative z-10">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-10 text-center">
            {error ? (
              <>
                <p className="text-red-500 mb-4">{error}</p>
                <Link to={backUrl} className="text-[#244275] font-bold hover:underline">
                  Kembali ke detail basecamp
                </Link>
              </>
            ) : (
              <p className="text-slate-500">Memuat data basecamp...</p>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pb-16">
        {renderHeader()}
        <main className="max-w-4xl mx-auto px-4 sm:px-6 -mt-16 relative z-10">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 sm:p-12 text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-green-50 text-green-600 flex items-center justify-center mb-5">
              <CheckCircle2 size={40} className="stroke-[2]" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#244275]">
              Pemesanan Berhasil
            </h1>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed">
              Tiket pendakian untuk {nama} berhasil dibuat. Kamu bisa lanjut
              menyewa peralatan pendakian sekarang, atau lewati jika sudah punya
              peralatan sendiri.
            </p>

            {bookingCode ? (
              <div className="mt-5 inline-block rounded-xl bg-slate-50 border border-slate-200 px-5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Kode Booking
                </p>
                <p className="text-lg font-mono font-bold text-[#244275]">
                  {bookingCode}
                </p>
              </div>
            ) : null}

            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-left text-xs text-slate-600 leading-relaxed">
              <span className="font-bold text-[#244275]">Opsional:</span>{" "}
              Penyewaan peralatan tidak wajib. Jika memilih, kamu bisa langsung
              bayar melalui Midtrans dan menunggu konfirmasi.
            </div>

            <div className="mt-7 flex flex-col items-center justify-center gap-3">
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
                className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white text-sm font-bold py-3 px-6 rounded-xl transition-all"
              >
                Sewa Peralatan (Opsional)
              </button>
              <Link
                to="/riwayat"
                className="w-full sm:w-auto bg-[#244275] hover:bg-[#1a325a] text-white text-sm font-bold py-3 px-6 rounded-xl transition-all text-center"
              >
                Lewati, Lihat Riwayat
              </Link>
              <Link
                to={backUrl}
                className="text-sm font-semibold text-slate-500 hover:text-[#244275] transition-all"
              >
                Kembali ke Basecamp
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      {renderHeader()}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 -mt-16 relative z-10">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8 space-y-7"
        >
          {errors.length > 0 ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 space-y-1">
              {errors.map((message, idx) => (
                <p key={idx}>{message}</p>
              ))}
            </div>
          ) : null}

          {/* JADWAL PENDAKIAN */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#244275]">Jadwal Pendakian</h2>
              <p className="text-xs text-slate-500 mt-1">
                Tentukan tanggal dan jumlah pendaki. Form data diri akan muncul
                sesuai jumlah pendaki.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Estimasi biaya tiket ({pendakiList.length} pendaki)
                </span>
                <span className="text-sm font-bold text-[#244275]">
                  Rp {totalBiaya.toLocaleString("id-ID")}
                </span>
              </div>
            ) : null}
          </section>

          {/* DATA DIRI PENDAKI */}
          {showPendakiForms ? (
            <section className="space-y-4">
              <div className="border-t border-slate-100 pt-6">
                <h2 className="text-lg font-bold text-[#244275]">Data Diri Pendaki</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Lengkapi data diri dan unggah kartu identitas untuk setiap pendaki.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendakiList.map((pendaki, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#244275]">
                        Pendaki {idx + 1}
                      </p>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        Data diri & KTP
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

                    <div className="grid grid-cols-2 gap-3">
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
                        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                          {pendaki.preview ? (
                            <img
                              src={pendaki.preview}
                              alt={`Kartu identitas pendaki ${idx + 1}`}
                              className="w-full h-32 object-contain rounded-lg bg-slate-50 border border-slate-100"
                            />
                          ) : (
                            <div className="w-full h-16 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-500">
                              File PDF kartu identitas
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] text-slate-500 truncate">
                              {pendaki.kartu_identitas.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => removePendakiFile(idx)}
                              className="text-[11px] font-bold text-red-600 hover:underline shrink-0"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-1.5 w-full h-24 rounded-xl border-2 border-dashed border-slate-300 bg-white cursor-pointer hover:bg-slate-50 transition">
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
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
              Isi tanggal masuk dan tanggal keluar terlebih dahulu untuk
              menampilkan form data diri pendaki.
            </div>
          )}

          <div className="border-t border-slate-100 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Link
              to={backUrl}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#244275]"
            >
              <ArrowLeft size={16} />
              Kembali ke Basecamp
            </Link>
            <button
              type="submit"
              disabled={submitting || !showPendakiForms}
              className="w-full sm:w-auto bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold py-3.5 px-8 rounded-xl shadow-sm transition-all"
            >
              {submitting ? "Memproses..." : "Pesan Sekarang"}
            </button>
          </div>

          <p className="flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
            <ShieldCheck size={14} className="text-[#244275] shrink-0 mt-0.5" />
            Data pendaki dan kartu identitas digunakan untuk verifikasi tiket saat
            check-in di basecamp.
          </p>
        </form>
      </main>
    </div>
  );
}
