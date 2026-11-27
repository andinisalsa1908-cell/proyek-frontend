import { Link } from "react-router-dom";
import { Mail, MapPin, Mountain, Phone } from "lucide-react";

/* lucide-react versi ini tidak lagi menyediakan ikon brand,
   jadi ikon sosial dibuat inline. */
const InstagramIcon = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const FacebookIcon = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.25-1.5 1.55-1.5h1.65V4.6c-.29-.04-1.27-.13-2.41-.13-2.39 0-4.02 1.46-4.02 4.14v2.29H7.5V14h2.77v8h3.23Z" />
  </svg>
);

const TwitterIcon = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.2 22H3l7.3-8.4L2 2h6.4l4.4 5.8L18.9 2Zm-1.1 18h1.7L7.3 3.8H5.5L17.8 20Z" />
  </svg>
);

const Footer = () => {
  const tahun = new Date().getFullYear();

  return (
    <footer className="bg-[#0f2749] text-slate-300 pt-12 pb-6 px-6 mt-16">
      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 pb-10">
        {/* Kolom 1: Brand */}
        <div>
          <Link to="/" className="inline-flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-lg bg-[#f3e03b] text-[#244275] flex items-center justify-center">
              <Mountain size={18} className="stroke-[2.5]" />
            </span>
            <span className="text-white text-lg font-black italic tracking-tight">
              SummitGo<span className="text-[#f3e03b]">.</span>
            </span>
          </Link>
          <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs">
            Platform pendakian gunung Indonesia untuk memesan tiket basecamp,
            menyewa peralatan, dan memantau perjalanan pendaki dalam satu tempat.
          </p>
          <div className="flex gap-2.5 mt-4">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram SummitGo"
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-slate-300 hover:bg-[#f3e03b] hover:text-[#244275] transition-all"
            >
              <InstagramIcon />
            </a>
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook SummitGo"
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-slate-300 hover:bg-[#f3e03b] hover:text-[#244275] transition-all"
            >
              <FacebookIcon />
            </a>
            <a
              href="https://twitter.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Twitter SummitGo"
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-slate-300 hover:bg-[#f3e03b] hover:text-[#244275] transition-all"
            >
              <TwitterIcon />
            </a>
          </div>
        </div>

        {/* Kolom 2: Jelajahi */}
        <div>
          <h4 className="text-white font-semibold mb-3 text-sm">Jelajahi</h4>
          <ul className="space-y-2 text-[11px] text-slate-400">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
            </li>
            <li>
              <Link to="/gunung" className="hover:text-white transition-colors">
                Daftar Gunung
              </Link>
            </li>
            <li>
              <Link to="/artikel" className="hover:text-white transition-colors">
                Artikel Pendakian
              </Link>
            </li>
            <li>
              <Link
                to="/sewa-alat"
                className="hover:text-white transition-colors"
              >
                Sewa Peralatan
              </Link>
            </li>
          </ul>
        </div>

        {/* Kolom 3: Layanan */}
        <div>
          <h4 className="text-white font-semibold mb-3 text-sm">Layanan</h4>
          <ul className="space-y-2 text-[11px] text-slate-400">
            <li>
              <Link
                to="/pesan-tiket"
                className="hover:text-white transition-colors"
              >
                Pesan Tiket Pendakian
              </Link>
            </li>
            <li>
              <Link
                to="/tiket-saya"
                className="hover:text-white transition-colors"
              >
                Tiket Saya
              </Link>
            </li>
            <li>
              <Link
                to="/riwayat"
                className="hover:text-white transition-colors"
              >
                Riwayat Pemesanan
              </Link>
            </li>
            <li>
              <Link
                to="/daftar-admin-gunung"
                className="hover:text-white transition-colors"
              >
                Daftar Admin Gunung
              </Link>
            </li>
          </ul>
        </div>

        {/* Kolom 4: Hubungi Kami */}
        <div>
          <h4 className="text-white font-semibold mb-3 text-sm">
            Hubungi Kami
          </h4>
          <ul className="space-y-2.5 text-[11px] text-slate-400">
            <li className="flex items-start gap-2">
              <Mail size={14} className="mt-0.5 shrink-0 text-[#f3e03b]" />
              <a
                href="mailto:halo@summitgo.id"
                className="hover:text-white transition-colors"
              >
                halo@summitgo.id
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Phone size={14} className="mt-0.5 shrink-0 text-[#f3e03b]" />
              <a
                href="tel:+6281234567890"
                className="hover:text-white transition-colors"
              >
                +62 812-3456-7890
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={14} className="mt-0.5 shrink-0 text-[#f3e03b]" />
              <span>Indonesia</span>
            </li>
          </ul>
          <p className="text-[11px] text-slate-500 mt-3">
            Senin–Jumat, 08.00–17.00 WIB
          </p>
        </div>
      </div>

      {/* Garis Pembatas & Copyright */}
      <div className="max-w-6xl mx-auto border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="text-[11px] text-slate-400">
          &copy; {tahun} SummitGo. Hak Cipta Dilindungi.
        </p>
        <div className="flex gap-6 text-[11px] text-slate-400 font-medium">
          <a href="#" className="hover:text-white transition-colors">
            Syarat &amp; Ketentuan
          </a>
          <a href="#" className="hover:text-white transition-colors">
            Kebijakan Privasi
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
