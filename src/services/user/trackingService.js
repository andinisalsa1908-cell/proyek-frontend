import API from "../api";

// Cek tiket yang sedang aktif (sudah check-in, belum checkout) + sesi tracking.
export const getActiveTracking = () => {
  return API.get("/user/tracking/active");
};

// Mulai sesi tracking dari posisi GPS pendaki.
export const startTracking = (payload) => {
  return API.post("/user/tracking/start", payload);
};

// Kirim batch titik GPS. Aman dipanggil ulang (dedupe via client_uuid).
export const pingTracking = (payload) => {
  return API.post("/user/tracking/ping", payload);
};

// Hentikan sesi tracking.
export const stopTracking = (payload) => {
  return API.post("/user/tracking/stop", payload);
};

// Detail sesi + seluruh titik perjalanan milik user.
export const getTrackingDetail = (id) => {
  return API.get(`/user/tracking/${id}`);
};
