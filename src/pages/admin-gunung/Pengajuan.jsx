import React, { useEffect, useState } from 'react';
import {
   Clock,
   Check,
   X,
} from 'lucide-react';

import {
  getRequests,
  createRequestAdminBasecamp
} from "../../services/admin-gunung/adminGunungService";
import AppDialog from "../../components/common/AppDialog";

const Pengajuan = () => {

  const [dataPermintaan, setDataPermintaan] = useState([]);

  const [email, setEmail] = useState("");

  const [basecampId, setBasecampId] = useState("");

  const [basecamps, setBasecamps] = useState([]);

  const [feedback, setFeedback] = useState({
    open: false,
    variant: "success",
    title: "",
    message: "",
  });

  const showFeedback = (variant, title, message = "") => {
    setFeedback({ open: true, variant, title, message });
  };

  const closeFeedback = () => {
    setFeedback((prev) => ({ ...prev, open: false }));
  };

  useEffect(() => {
    fetchRequests();
    fetchBasecamp();
  }, []);

  // ================= GET BASECAMPS =================
const fetchBasecamp = async () => {
    try {
      // 🌟 KUNCI PERBAIKAN: Gunakan process.env untuk menampung URL dinamis
      const res = await fetch(
        `${process.env.REACT_APP_API_URL}/admin-gunung/basecamps`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const data = await res.json();
      console.log("BASECAMP RESPONSE:", data);
      setBasecamps(data?.data?.data || data?.data || []);

    } catch (err) {
      console.log(err);
    }
  };

  // ================= GET REQUEST =================
  const fetchRequests = async () => {
    try {

      const res = await getRequests();

      console.log("REQUEST:", res.data);

      setDataPermintaan(
        res.data.data?.data || res.data.data
      );

    } catch (err) {
      console.log(err.response?.data);
    }
  };

  // ================= CREATE REQUEST =================
  const handleTambah = async () => {

    if (!email) {
      return showFeedback(
        "danger",
        "Email wajib diisi",
        "Masukkan user terlebih dahulu."
      );
    }

    if (!basecampId) {
      return showFeedback(
        "danger",
        "Basecamp wajib dipilih",
        "Pilih basecamp terlebih dahulu."
      );
    }

    try {

      await createRequestAdminBasecamp({
        email,
        basecamp_id: basecampId
      });

      setEmail("");
      setBasecampId("");

      await fetchRequests();

      showFeedback(
        "success",
        "Pengajuan terkirim",
        "Berhasil mengajukan admin basecamp."
      );

    } catch (err) {

      console.log(err.response?.data);

      showFeedback(
        "danger",
        "Gagal mengajukan",
        err.response?.data?.message ||
        "Gagal mengajukan"
      );
    }
  };

  return (
    <div className="space-y-8">

      {/* TITLE */}
      <div>
        <h1 className="text-4xl font-bold text-[#24426d]">
          Pengajuan Admin Basecamp
        </h1>

        <p className="text-gray-500 mt-2">
          Ajukan admin basecamp untuk basecamp tertentu
        </p>
      </div>

      {/* FORM */}
      <div className="bg-white rounded-3xl shadow-lg p-8 border border-gray-100">

        <h2 className="text-2xl font-bold text-[#24426d] mb-6">
          Form Pengajuan
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* USER Email */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-600">
              Email User
            </label>

            <input
              type="email"
              placeholder="Masukan Email User"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#f9fafb] border border-gray-200 focus:border-[#24426d] outline-none p-4 rounded-2xl"
            />
          </div>

          {/* BASECAMP */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-600">
              Pilih Basecamp
            </label>

            <select
              value={basecampId}
              onChange={(e) =>
                setBasecampId(e.target.value)
              }
              className="w-full bg-[#f9fafb] border border-gray-200 focus:border-[#24426d] outline-none p-4 rounded-2xl"
            >
              <option value="">
                Pilih Basecamp
              </option>

              {basecamps.map((basecamp) => (
                <option
                  key={basecamp.id}
                  value={basecamp.id}
                >
                  {basecamp.nama}
                </option>
              ))}
            </select>
          </div>

          {/* BUTTON */}
          <div className="flex items-end">
            <button
              onClick={handleTambah}
              className="w-full bg-[#f39c12] hover:bg-[#e67e22] text-white font-bold py-4 rounded-2xl shadow-md transition"
            >
              Ajukan
            </button>
          </div>

        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100">

        {/* HEADER */}
        <div className="grid grid-cols-4 bg-[#b9d1f1] px-6 py-4 text-[#24426d] font-bold">
          <div className="text-center">Nama</div>
          <div className="text-center">Role</div>
          <div className="text-center">Tanggal</div>
          <div className="text-center">Status</div>
        </div>

        {/* DATA */}
        <div className="divide-y">

          {dataPermintaan.length > 0 ? (

            dataPermintaan.map((item) => (

              <div
                key={item.id}
                className="grid grid-cols-4 items-center px-6 py-5 hover:bg-gray-50 transition"
              >

                {/* NAMA */}
                <div className="text-center font-medium text-gray-700">
                  {item.user?.name || "-"}
                </div>

                {/* ROLE */}
                <div className="text-center text-gray-600">
                  Admin Basecamp
                </div>

                {/* TANGGAL */}
                <div className="text-center text-gray-600">
                  {item.created_at
                    ? new Date(
                        item.created_at
                      ).toLocaleDateString()
                    : "-"}
                </div>

                {/* STATUS */}
                <div className="flex flex-col items-center gap-1">
                  {item.status === "approved" ? (
                    <span className="flex items-center gap-1 bg-green-100 text-green-700 rounded-full px-3 py-1 text-xs font-bold uppercase">
                      <Check size={14} /> Approved
                    </span>
                  ) : item.status === "rejected" ? (
                    <>
                      <span className="flex items-center gap-1 bg-red-100 text-red-700 rounded-full px-3 py-1 text-xs font-bold uppercase">
                        <X size={14} /> Rejected
                      </span>
                      {item.reason && (
                        <span className="text-xs text-gray-500 italic text-center">
                          {item.reason}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="flex items-center gap-1 bg-yellow-100 text-yellow-700 rounded-full px-3 py-1 text-xs font-bold uppercase">
                      <Clock size={14} /> Pending
                    </span>
                  )}
                </div>
              </div>
            ))

          ) : (

            <div className="py-16 text-center text-gray-400 italic">
              Tidak ada pengajuan
            </div>
          )}

        </div>

      </div>

      <AppDialog
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        confirmLabel="OK"
        showCancel={false}
        onConfirm={closeFeedback}
        onCancel={closeFeedback}
      />

    </div>
  );
};

export default Pengajuan;