import API from "../api";

export const login = async (data) => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  const res = await API.post("/login", data);

  localStorage.setItem("token", res.data.token);
  localStorage.setItem("user", JSON.stringify(res.data.user));

  return res.data;
};

export const register = (data) => {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;

  return API.post("/register", data, {
    headers: isFormData
      ? { "Content-Type": "multipart/form-data" }
      : undefined,
  });
};

export const forgotPassword = (data) =>
  API.post("/forgot-password", data);

export const logout = async () => {
  await API.post("/logout");
  localStorage.clear();
};

export const googleLogin = async (data) => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  const res = await API.post("/google-login", data);

  localStorage.setItem("token", res.data.token);
  localStorage.setItem("user", JSON.stringify(res.data.user));

  return res.data;
};
