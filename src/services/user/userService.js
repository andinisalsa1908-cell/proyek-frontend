import API from "../api";

export const getProfile = () => {
  return API.get("/user/profile");
};

export const updateProfile = (data) => {
  return API.put("/user/profile", data);
};

export const uploadFoto = (data) => {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;

  return API.post(
    "/user/profile/foto",
    data,
    isFormData ? { headers: { "Content-Type": undefined } } : undefined
  );
};

export const changePassword = (data) => {
  return API.patch("/user/profile/change-password", data);
};