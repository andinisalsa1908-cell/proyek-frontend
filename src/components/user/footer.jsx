import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";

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
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.25-1.5 1.55-1.5h1.65V4.6c-.29-.04-1.27-.13-2.41-.13-2.39 0-4.02 1.46-4.02 4.14v2.29H7.5V14h2.77v8h3.23Z" />
  </svg>
);

const TwitterIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.2 22H3l7.3-8.4L2 2h6.4l4.4 5.8L18.9 2Zm-1.1 18h1.7L7.3 3.8H5.5L17.8 20Z" />
  </svg>
);

const Footer = () => {
  const tahun = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-[#0f2749] px-6 pb-8 pt-14 text-slate-300">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.7fr_0.7fr_1fr]">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Logo SummitGo"
              className="h-10 w-10 rounded-xl bg-white/10 object-contain p-1 ring-1 ring-white/10"
            />
            <span className="text-xl font-black italic tracking-tight text-white">
              Summit<span className="text-[#f3e03b]">Go</span>
            </span>
          </Link>

          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
            Platform pendakian gunung Indonesia untuk memesan tiket basecamp,
            mengelola perjalanan, dan merencanakan pendakian dengan lebih mudah.
          </p>

          <div className="mt-5 flex gap-2.5">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram SummitGo"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-300 transition-all hover:bg-[#f3e03b] hover:text-[#244275]"
            >
              <InstagramIcon />
            </a>
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook SummitGo"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-300 transition-all hover:bg-[#f3e03b] hover:text-[#244275]"
            >
              <FacebookIcon />
            </a>
            <a
              href="https://twitter.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Twitter SummitGo"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-300 transition-all hover:bg-[#f3e03b] hover:text-[#244275]"
            >
              <TwitterIcon />
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold tracking-wide text-white">Jelajahi</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>
              <Link to="/" className="transition-colors hover:text-white">
                Beranda
              </Link>
            </li>
            <li>
              <Link to="/gunung" className="transition-colors hover:text-white">
                Daftar Gunung
              </Link>
            </li>
            <li>
              <Link to="/artikel" className="transition-colors hover:text-white">
                Artikel Pendakian
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold tracking-wide text-white">Layanan</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>
              <Link to="/riwayat" className="transition-colors hover:text-white">
                Riwayat Pemesanan
              </Link>
            </li>
            <li>
              <Link to="/daftar-admin-gunung" className="transition-colors hover:text-white">
                Daftar Admin Gunung
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold tracking-wide text-white">Hubungi Kami</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-3">
              <Mail size={16} className="mt-0.5 shrink-0 text-[#f3e03b]" />
              <a href="mailto:halo@summitgo.id" className="transition-colors hover:text-white">
                halo@summitgo.id
              </a>
            </li>
            <li className="flex items-start gap-3">
              <Phone size={16} className="mt-0.5 shrink-0 text-[#f3e03b]" />
              <a href="tel:+6281234567890" className="transition-colors hover:text-white">
                +62 812-3456-7890
              </a>
            </li>
            <li className="flex items-start gap-3">
              <MapPin size={16} className="mt-0.5 shrink-0 text-[#f3e03b]" />
              <span>Indonesia</span>
            </li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Senin - Jumat, 08.00 - 17.00 WIB
          </p>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 pt-6 sm:flex-row">
        <p className="text-xs text-slate-400">
          &copy; {tahun} SummitGo. Hak Cipta Dilindungi.
        </p>
        <p className="text-xs text-slate-500">Rencanakan pendakian dengan lebih siap.</p>
      </div>
    </footer>
  );
};

export default Footer;
