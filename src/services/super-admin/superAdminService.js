import API from "../api";

// 🔹 DASHBOARD
export const getDashboard = () =>
  API.get("/super-admin/dashboard");

export const getDashboardCharts = () =>
  API.get("/super-admin/dashboard/charts");


// 🔹 ADMIN REQUEST
export const getRequests = (params = {}) =>
  API.get("/super-admin/requests", { params });

export const approveRequest = (id, data = {}) =>
  API.post(`/super-admin/requests/${id}/approve`, data);

export const rejectRequest = (id, data) =>
  API.post(`/super-admin/requests/${id}/reject`, data);


// 🔹 USER MANAGEMENT
export const getUsers = (params = {}) =>
  API.get("/super-admin/users", { params });

export const deleteUser = (id) =>
  API.delete(`/super-admin/users/${id}`);

export const removeUserRole = (id, role) =>
  API.delete(`/super-admin/users/${id}/roles/${role}`);


// 🔹 GUNUNG
export const getGunungs = () =>
  API.get("/super-admin/gunungs");


// 🔹 PROMO
export const getPromos = () =>
  API.get("/super-admin/promos");

export const createPromo = (data) =>
  API.post("/super-admin/promos", data, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const updatePromo = (id, data) =>
  API.post(`/super-admin/promos/${id}`, data, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const deletePromo = (id) =>
  API.delete(`/super-admin/promos/${id}`);


// 🔹 ACTIVITY LOG
export const getActivityLogs = (params = {}) =>
  API.get("/super-admin/activity-logs", { params });