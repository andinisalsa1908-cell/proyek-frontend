const API_ORIGIN = (() => {
  try {
    return new URL(process.env.REACT_APP_API_URL || "").origin;
  } catch {
    return "";
  }
})();

/**
 * Ubah path file dari backend (mis. "gunung/foto.jpg") menjadi URL penuh.
 * URL absolut (http/https), data URL, dan blob URL dikembalikan apa adanya.
 */
export const storageUrl = (value, fallback = "") => {
  if (!value) return fallback;

  const path = String(value);

  if (/^(https?:|data:|blob:)/i.test(path)) return path;

  return `${API_ORIGIN}/storage/${path.replace(/^\/+/, "")}`;
};

export default storageUrl;
