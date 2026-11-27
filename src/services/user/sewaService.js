import API from "../api";

export const getPeralatanByBasecamp = (basecampId) => {
  return API.get(`/basecamps/${basecampId}/peralatan`);
};
