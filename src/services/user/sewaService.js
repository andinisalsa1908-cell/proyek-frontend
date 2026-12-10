import API from "../api";

export const getPeralatanByBasecamp = (basecampId) => {
  return API.get(`/basecamps/${basecampId}/peralatan`, {
    // Cache-buster agar peralatan terbaru selalu tampil.
    params: { _t: Date.now() },
  });
};
