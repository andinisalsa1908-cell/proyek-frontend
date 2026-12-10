import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import AdminLayout from "./layouts/AdminLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";

// ================= USER =================

// Auth
import ForgotPassword from "./pages/ForgotPassword";

// Public
import Home from "./pages/user/public/Home";
import Artikel from "./pages/user/public/Artikel";
import DetailArtikel from "./pages/user/public/DetailArtikel";
import DaftarGunung from "./pages/user/public/DaftarGunung";
import DetailGunung from "./pages/user/public/DetailGunung";
import DetailBasecamp from "./pages/user/public/DetailBasecamp";
import BookingBasecamp from "./pages/user/private/BookingBasecamp";

// Private
import SewaPeralatan from "./pages/user/private/SewaPeralatan";
import PengajuanGunung from "./pages/user/private/PengajuanGunung";
import RiwayatPengajuan from "./pages/user/private/RiwayatPengajuan";
import Riwayat from "./pages/user/private/Riwayat";
import DaftarAdminGunung from "./pages/user/private/DaftarAdminGunung";
import Profile from "./pages/user/private/Profile";
import LacakPendakian from "./pages/user/private/LacakPendakian";

/* INI YANG DIGANTI */
import ProtectedRoute from "./services/auth/protectedRoute";

// ================= SUPER ADMIN =================
import SuperAdminDash from "./pages/super-admin/Dashboard";
import KelolaAkun from "./pages/super-admin/KelolaAkun";
import Gunung from "./pages/super-admin/Gunung";
import Promo from "./pages/super-admin/Promo";
import Permintaan from "./pages/super-admin/Permintaan";
import Activity from "./pages/super-admin/ActivityLog";

// ================= ADMIN BASECAMP =================
import AdminBasecampDash from "./pages/admin-basecamp/Dashboard";
import KelolaPendaki from "./pages/admin-basecamp/KelolaPendaki";
import KelolaPeralatan from "./pages/admin-basecamp/KelolaPeralatan";
import ValidasiTiket from "./pages/admin-basecamp/ValidasiTiket";
import LaporanPendaki from "./pages/admin-basecamp/LaporanPendaki";
import PengaturanKuotaJalur from "./pages/admin-basecamp/PengaturanKuotaJalur";

// ================= ADMIN GUNUNG =================
import AdminGunungDash from "./pages/admin-gunung/Dashboard";
import KelolaDataGunung from "./pages/admin-gunung/KelolaDataGunung";
import KelolaBasecampGunung from "./pages/admin-gunung/KelolaBasecamp";
import PengajuanAdminBasecamp from "./pages/admin-gunung/Pengajuan";
import LaporanAdminGunung from "./pages/admin-gunung/LaporanAdminGunung";

// ================= TRACKING GPS =================
import LacakPendaki from "./pages/tracking/LacakPendaki";
import ChatbotWidget from "./components/chatbot/ChatbotWidget";

function PaymentReturnCatcher() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("order_id");
    const status =
      params.get("transaction_status") || params.get("status_code");

    // Midtrans terkadang kembali ke root aplikasi dengan query params.
    if (!orderId || !status) return;

    const bookingId = sessionStorage.getItem("pendingPaymentBooking");
    sessionStorage.removeItem("pendingPaymentBooking");

    const target = `/riwayat?payment=finish${
      bookingId ? `&booking=${bookingId}` : ""
    }`;

    navigate(target, { replace: true });
  }, [navigate]);

  return null;
}

function App() {
  return (
    <Router>
      <PaymentReturnCatcher />
      <Routes>
        {/* USER PUBLIC */}
        <Route path="/" element={<Home />} />
        <Route path="/gunung" element={<DaftarGunung />} />
        <Route path="/gunung/:id" element={<DetailGunung />} />
        <Route path="/gunung/:id/basecamp/:basecampId" element={<DetailBasecamp />} />
        <Route
          path="/gunung/:id/basecamp/:basecampId/booking"
          element={
            <ProtectedRoute>
              <BookingBasecamp />
            </ProtectedRoute>
          }
        />
        <Route path="/artikel" element={<Artikel />} />
        <Route path="/artikel/:id" element={<DetailArtikel />} />

        {/* USER AUTH */}
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* USER PRIVATE */}
        <Route path="/pesan-tiket" element={<Navigate to="/gunung" replace />} />
        <Route path="/tiket-saya" element={<Navigate to="/riwayat" replace />} />

        <Route
          path="/lacak-pendakian"
          element={
            <ProtectedRoute>
              <LacakPendakian />
            </ProtectedRoute>
          }
        />

        <Route
          path="/sewa-alat"
          element={
            <ProtectedRoute>
              <SewaPeralatan />
            </ProtectedRoute>
          }
        />

        <Route
          path="/pengajuan-gunung"
          element={
            <ProtectedRoute>
              <PengajuanGunung />
            </ProtectedRoute>
          }
        />

        <Route
          path="/riwayat-pengajuan"
          element={
            <ProtectedRoute>
              <RiwayatPengajuan />
            </ProtectedRoute>
          }
        />

        <Route
          path="/riwayat"
          element={
            <ProtectedRoute>
              <Riwayat />
            </ProtectedRoute>
          }
        />

        <Route
          path="/daftar-admin-gunung"
          element={
            <ProtectedRoute>
              <DaftarAdminGunung />
            </ProtectedRoute>
          }
        />

        <Route path="/rekomendasi" element={<Navigate to="/gunung" replace />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* ADMIN LOGIN */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* SUPER ADMIN */}
        <Route path="/super-admin" element={<AdminLayout role="super-admin"><SuperAdminDash /></AdminLayout>} />
        <Route path="/super-admin/kelola-akun" element={<AdminLayout role="super-admin"><KelolaAkun /></AdminLayout>} />
        <Route path="/super-admin/gunung" element={<AdminLayout role="super-admin"><Gunung /></AdminLayout>} />
        <Route path="/super-admin/promo" element={<AdminLayout role="super-admin"><Promo /></AdminLayout>} />
        <Route path="/super-admin/permintaan" element={<AdminLayout role="super-admin"><Permintaan /></AdminLayout>} />
        <Route path="/super-admin/activity" element={<AdminLayout role="super-admin"><Activity /></AdminLayout>} />

        {/* ADMIN BASECAMP */}
        <Route path="/admin-basecamp" element={<AdminLayout role="admin-basecamp"><AdminBasecampDash /></AdminLayout>} />
        <Route path="/admin-basecamp/pendaki" element={<AdminLayout role="admin-basecamp"><KelolaPendaki /></AdminLayout>} />
        <Route path="/admin-basecamp/peralatan" element={<AdminLayout role="admin-basecamp"><KelolaPeralatan /></AdminLayout>} />
        <Route path="/admin-basecamp/validasi" element={<AdminLayout role="admin-basecamp"><ValidasiTiket /></AdminLayout>} />
        <Route path="/admin-basecamp/laporan" element={<AdminLayout role="admin-basecamp"><LaporanPendaki /></AdminLayout>} />
        <Route path="/admin-basecamp/kuota" element={<AdminLayout role="admin-basecamp"><PengaturanKuotaJalur /></AdminLayout>} />
        <Route path="/admin-basecamp/tracking" element={<AdminLayout role="admin-basecamp"><LacakPendaki /></AdminLayout>} />

        {/* ADMIN GUNUNG */}
        <Route path="/admin-gunung" element={<AdminLayout role="admin-gunung"><AdminGunungDash /></AdminLayout>} />
        <Route path="/admin-gunung/gunung" element={<AdminLayout role="admin-gunung"><KelolaDataGunung /></AdminLayout>} />
        <Route path="/admin-gunung/kelola-basecamp" element={<AdminLayout role="admin-gunung"><KelolaBasecampGunung /></AdminLayout>} />
        <Route path="/admin-gunung/pengajuan" element={<AdminLayout role="admin-gunung"><PengajuanAdminBasecamp /></AdminLayout>} />
        <Route path="/admin-gunung/laporan" element={<AdminLayout role="admin-gunung"><LaporanAdminGunung /></AdminLayout>} />
        <Route path="/admin-gunung/tracking" element={<AdminLayout role="admin-gunung"><LacakPendaki /></AdminLayout>} />

        {/* fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ChatbotWidget />
    </Router>
  );
}

export default App;