import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import Navbar from "../../../components/user/navbar";
import {
  getBasecampDetail,
} from "../../../services/user/basecampService";
import { getPromos } from "../../../services/user/promoService";

const extractItem = (res) =>
  res?.data?.data || res?.data?.basecamp || res?.data || null;

const extractList = (res) =>
  res?.data?.data?.data || res?.data?.data || res?.data || [];

const resolveImage = (value, fallback) => {
  if (!value) return fallback;
  if (/^https?:\/\//i.test(value)) return value;
  try {
    const origin = new URL(process.env.REACT_APP_API_URL || "").origin;
    return `${origin}/storage/${String(value).replace(/^\/+/, "")}`;
  } catch {
    return value;
  }
};

export default function DetailBasecamp() {
  const { id, basecampId } = useParams();
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem("token");

  const [basecamp, setBasecamp] = useState(null);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError("");

        const [basecampRes, promoRes] = await Promise.allSettled([
          getBasecampDetail(basecampId),
          getPromos(),
        ]);

        if (basecampRes.status === "fulfilled") {
          const data = extractItem(basecampRes.value);
          setBasecamp(data);
        } else {
          throw basecampRes.reason;
        }

        if (promoRes.status === "fulfilled") {
          const list = extractList(promoRes.value);
          setPromos(Array.isArray(list) ? list : []);
        } else {
          console.log("ERROR PROMO BASECAMP:", promoRes.reason);
          setPromos([]);
        }
      } catch (err) {
        console.log("ERROR DETAIL BASECAMP:", err.response?.data || err);
        setError("Gagal memuat detail basecamp. Silakan coba lagi.");
        setBasecamp(null);
      } finally {
        setLoading(false);
      }
    };

    if (basecampId) fetchDetail();
  }, [basecampId]);

  const relatedPromos = useMemo(() => {
    if (!basecamp) return promos;
    const gunungId = basecamp?.gunung_id || basecamp?.gunung?.id || id;
    const filtered = promos.filter((p) => {
      const pGunung =
        p.gunung_id ?? p.gunungId ?? p.mountain_id ?? p.gunung?.id;
      const pBasecamp =
        p.basecamp_id ?? p.basecampId ?? p.basecamp?.id;
      if (pBasecamp && String(pBasecamp) === String(basecampId)) return true;
      if (pGunung && String(pGunung) === String(gunungId)) return true;
      return false;
    });
    return filtered.length > 0 ? filtered : promos;
  }, [promos, basecamp, basecampId, id]);

  if (loading) {
    return (
      <div className="bg-[#f8fafc] min-h-screen">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200 text-slate-500">
            Memuat detail basecamp...
          </div>
        </div>
      </div>
    );
  }

  if (error || !basecamp) {
    return (
      <div className="bg-[#f8fafc] min-h-screen">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
            <p className="text-red-500">{error || "Data basecamp tidak ditemukan."}</p>
          </div>
        </div>
      </div>
    );
  }

  const nama = basecamp.nama || basecamp.name || "Basecamp";
  const lokasi = basecamp.lokasi || basecamp.location || basecamp.alamat || "-";
  const deskripsi = basecamp.deskripsi || basecamp.description || "Informasi deskripsi basecamp belum tersedia.";
  const harga = basecamp.harga_tiket ?? basecamp.harga ?? basecamp.price;
  const image = resolveImage(
    basecamp.foto_utama || basecamp.foto || basecamp.image || basecamp.gambar,
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee"
  );
  const gunungNama = basecamp.gunung?.nama || basecamp.nama_gunung || "";

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-16">
      <Navbar />

      {/* HERO: foto basecamp (opacity < 100) + info kiri + CTA pemesanan kanan */}
      <section className="relative overflow-hidden">
        <img
          src={image}
          alt={nama}
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#244275]/85 via-[#244275]/55 to-[#244275]/35"></div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-10">
            <div className="grid lg:grid-cols-3 gap-6 items-start">
              {/* KIRI: nama & deskripsi */}
              <div className="lg:col-span-2 text-white space-y-4">
                {gunungNama ? (
                  <span className="inline-block bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
                    {gunungNama}
                  </span>
                ) : null}
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">{nama}</h1>
                <p className="text-blue-100 text-sm md:text-base">{lokasi}</p>

                <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-5 md:p-6 max-w-2xl">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-blue-100 mb-2">Tentang Basecamp</h2>
                  <p className="text-sm md:text-base text-white/95 leading-relaxed whitespace-pre-line">
                    {deskripsi}
                  </p>
                  {harga !== null && harga !== undefined && harga !== "" ? (
                    <p className="mt-4 text-sm">
                      <span className="text-blue-100">Harga tiket: </span>
                      <span className="font-bold text-[#f3e03b]">
                        Rp {Number(harga).toLocaleString("id-ID")}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              {/* KANAN: CTA pemesanan */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pemesanan</p>
                    <h3 className="text-lg font-bold text-[#244275]">Pesan Tiket Basecamp</h3>
                  </div>

                  {harga !== null && harga !== undefined && harga !== "" ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs text-slate-500">Harga tiket</p>
                      <p className="text-2xl font-extrabold text-[#244275]">
                        Rp {Number(harga).toLocaleString("id-ID")}
                        <span className="text-xs font-normal text-slate-400"> / orang</span>
                      </p>
                    </div>
                  ) : null}

                  <p className="text-sm text-slate-600 leading-relaxed">
                    Isi jadwal pendakian, data diri, dan kartu identitas setiap pendaki
                    pada halaman pemesanan.
                  </p>

                  {isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/gunung/${id}/basecamp/${basecampId}/booking`)}
                      className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-bold py-3 px-4 rounded-xl shadow-sm transition-all"
                    >
                      Pesan Tiket Sekarang
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-slate-600">
                        Silakan login terlebih dahulu untuk melakukan pemesanan.
                      </p>
                      <Link
                        to="/login"
                        className="w-full block text-center bg-[#244275] hover:bg-[#1a325a] text-white text-sm font-bold py-3 px-4 rounded-xl transition-all"
                      >
                        Login untuk Booking
                      </Link>
                    </div>
                  )}

                  <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 leading-relaxed">
                    <ShieldCheck size={16} className="text-[#244275] shrink-0 mt-0.5" />
                    Data pendaki dan kartu identitas akan diisi pada halaman pemesanan.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROMO TERKAIT */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold text-[#244275]">Promo Terkait</h2>
              <p className="text-sm text-slate-500">Penawaran dan promo yang tersedia</p>
            </div>
          </div>

          {relatedPromos.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 shadow-sm">
              Belum ada promo terkait saat ini.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedPromos.map((promo, idx) => {
                const title = promo.judul || promo.title || promo.nama || "Promo";
                const desc = promo.deskripsi || promo.description || "";
                const code = promo.kode || promo.code || promo.kode_promo;
                const valid = promo.masa_berlaku || promo.masaBerlaku || promo.berlaku_sampai || promo.end_date;
                const pImg = resolveImage(
                  promo.gambar || promo.image || promo.banner || promo.foto,
                  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=800&auto=format&fit=crop"
                );
                return (
                  <div
                    key={promo.id ?? idx}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="h-36 overflow-hidden">
                      <img src={pImg} alt={title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 space-y-2">
                      <h3 className="font-bold text-[#244275]">{title}</h3>
                      {desc ? <p className="text-sm text-slate-600 line-clamp-2">{desc}</p> : null}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {code ? (
                          <span className="text-xs font-mono font-bold bg-[#f3e03b]/20 text-[#244275] px-2 py-1 rounded">
                            {code}
                          </span>
                        ) : null}
                        {valid ? (
                          <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                            {valid}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
  );
}
