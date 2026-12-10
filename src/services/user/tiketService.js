import API from "../api";

export const getBookings = () => {
  return API.get("/user/bookings");
};

export const createBooking = (data) => {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;

  return API.post("/user/bookings", data, {
    headers: isFormData
      ? { "Content-Type": "multipart/form-data" }
      : undefined,
  });
};

export const payBooking = (id, payload = {}) => {
  const finishRedirectUrl = `${window.location.origin}/riwayat?payment=finish&booking=${id}`;

  // Simpan booking id sebagai cadangan jika Midtrans kembali ke root aplikasi.
  sessionStorage.setItem("pendingPaymentBooking", String(id));

  return API.post(`/user/bookings/${id}/pay`, {
    ...payload,
    finish_redirect_url: finishRedirectUrl,
  });
};

export const getBookingPaymentStatus = (id) => {
  return API.get(`/user/bookings/${id}/payment-status`);
};

export const cancelBooking = (id) => {
  return API.patch(`/user/bookings/${id}/cancel`);
};

export const rescheduleBooking = (id, payload) => {
  return API.patch(`/user/bookings/${id}/reschedule`, payload);
};

export const getHistory = () => {
  return API.get("/user/bookings/history");
};

export const downloadBookingPdf = (id) => {
  return API.get(`/user/bookings/${id}/pdf`, {
    responseType: "blob",
  });
};