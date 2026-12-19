import API from "../api";

export const getPromos = () => {
  return API.get("/user/promos");
};

export const validatePromo = (data) => {
  return API.post("/user/promos/validate", data);
};
