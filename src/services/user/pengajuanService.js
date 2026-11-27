import API from "../api";

export const createPengajuan = (data) => {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
  return API.post("/user/requests", data, isFormData ? { headers: { "Content-Type": undefined } } : undefined);
};

export const getPengajuan = () => {
  return API.get("/user/requests");
};