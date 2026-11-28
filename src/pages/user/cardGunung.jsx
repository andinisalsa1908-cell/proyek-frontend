import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { logRecommendationEvent } from "../../services/user/recommendationService";

const CardGunung = ({ gunung, recommendation }) => {
  const rawNama = gunung?.nama || gunung?.name || "";
  const namaGunung = rawNama ? rawNama.replace(/^Gunung\s+/i, "") : "Gunung";
  const lokasi = gunung?.lokasi || gunung?.location || gunung?.provinsi || "";

  const rec = recommendation || gunung?.recommendation || null;
  const matchScore =
    typeof rec?.score === "number" ? Math.round(rec.score * 100) : null;

  const apiBase = process.env.REACT_APP_API_URL || "";
  let apiOrigin = "";
  try {
    apiOrigin = apiBase ? new URL(apiBase).origin : "";
  } catch {
    apiOrigin = "";
  }

  const rawImage =
    gunung?.gambar ||
    gunung?.image ||
    gunung?.foto ||
    gunung?.foto_utama ||
    gunung?.thumbnail;

  const imageUrl = rawImage
    ? /^https?:\/\//i.test(rawImage)
      ? rawImage
      : apiOrigin
      ? `${apiOrigin}/storage/${String(rawImage).replace(/^\/+/, "")}`
      : rawImage
    : "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b";

  const handleCardClick = () => {
    if (!rec) return;
    logRecommendationEvent({
      event_type: "click",
      target_type: "mountain",
      target_id: gunung?.id,
      metadata: { source_page: "daftar-gunung", score: rec.score },
    }).catch(() => {});
  };

  return (
    <div className="relative my-4 mx-2">
      <div className="absolute inset-0 bg-[#3b5998]/30 rounded-3xl transform -translate-x-3 translate-y-3 scale-95 -z-10 blur-[1px]"></div>

      <div className="relative rounded-3xl overflow-hidden shadow-xl h-96 flex flex-col justify-end p-6 text-white group bg-slate-800">
        <img
          src={imageUrl}
          alt={rawNama || "Gunung"}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"></div>

        {rec && (
          <div className="absolute top-4 left-4 right-4 z-20 flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] md:text-xs font-extrabold uppercase tracking-wide text-[#244275] shadow-md backdrop-blur">
              <Sparkles className="w-3.5 h-3.5" />
              Rekomendasi AI
            </span>
            {matchScore !== null && (
              <span className="shrink-0 rounded-full bg-[#f3e03b] px-3 py-1.5 text-[10px] md:text-xs font-extrabold text-[#244275] shadow-md">
                {matchScore}% cocok
              </span>
            )}
          </div>
        )}

        <div className="relative z-10 text-center flex flex-col items-center">
          <h3 className="text-3xl font-extrabold mb-2 drop-shadow-md tracking-tight">
            {namaGunung}
          </h3>

          <p
            className={`text-xs md:text-sm text-gray-200 max-w-[220px] leading-snug drop-shadow ${
              rec?.reason ? "mb-2" : "mb-6"
            }`}
          >
            {lokasi
              ? `${lokasi} • Nikmati pengalaman mendaki yang tak tergantikan`
              : "Nikmati pengalaman mendaki yang tak tergantikan"}
          </p>

          {rec?.reason && (
            <p className="text-[11px] md:text-xs text-gray-100/90 mb-6 max-w-[260px] leading-snug line-clamp-2 drop-shadow">
              {rec.reason}
            </p>
          )}

          <Link
            to={`/gunung/${gunung?.id}`}
            onClick={handleCardClick}
            className="inline-block bg-[#f3e03b] hover:bg-yellow-400 text-[#244275] font-extrabold text-xs md:text-sm px-8 py-3 rounded-full shadow-lg transition-all transform hover:-translate-y-0.5 tracking-wider uppercase"
          >
            SEE MORE
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CardGunung;
