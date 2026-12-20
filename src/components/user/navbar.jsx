import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { logout } from "../../services/auth/authService";
import {
  getAdminDashboardPath,
  getRole,
  isAdminRole,
} from "../../services/auth/authHelper";

const Navbar = ({ onLogout }) => {
  const isLogin = !!localStorage.getItem("token");
  const role = getRole();
  const adminDashboardPath = getAdminDashboardPath(role);
  const isAdmin = isAdminRole(role);
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const isHomePage = location.pathname === "/";

  const getNavLinkClass = ({ isActive }) =>
    `block px-3 py-2.5 rounded-xl transition-all ${
      isActive
        ? "text-white font-extrabold bg-white/10 ring-1 ring-white/10"
        : "text-blue-100/90 hover:text-white hover:bg-white/10"
    }`;

  const closeMenu = () => setIsOpen(false);

  useEffect(() => {
    closeMenu();
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeMenu();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.log("ERROR LOGOUT:", err.response?.data || err);
      localStorage.clear();
    } finally {
      if (typeof onLogout === "function") onLogout();
      closeMenu();
      navigate("/login", { replace: true });
    }
  };

  const navLinks = isAdmin
    ? [{ to: adminDashboardPath, label: "Dashboard Admin" }]
    : isLogin
    ? [
        { to: "/", label: "Home" },
        { to: "/gunung", label: "Gunung" },
        { to: "/riwayat", label: "Riwayat" },
        { to: "/daftar-admin-gunung", label: "Daftar Admin Gunung" },
        { to: "/profile", label: "Profil" },
      ]
    : [
        { to: "/", label: "Home" },
        { to: "/gunung", label: "Gunung" },
      ];

  return (
    <nav
      className={`text-white transition-all duration-300 relative z-40 ${
        isHomePage
          ? "bg-transparent -mb-24 pt-2 md:pt-4"
          : "bg-[#244275] shadow py-2"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 md:h-20 flex justify-between items-center">
          {/* LOGO */}
          <Link to="/" className="flex items-center" onClick={closeMenu}>
            <img
              src="/logo.png"
              alt="Logo SummitGo"
              className="h-12 md:h-20 w-auto object-contain transition-all"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            <span className="sr-only">SummitGo</span>
          </Link>

          {/* DESKTOP MENU */}
          <div className="hidden md:flex gap-6 items-center text-sm lg:text-base font-medium">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg md:px-0 md:py-0 md:rounded-none transition-all ${
                    isActive
                      ? "text-white font-extrabold md:border-b-2 md:border-white md:pb-1 bg-white/10 md:bg-transparent"
                      : "text-blue-100/90 hover:text-white hover:bg-white/10 md:hover:bg-transparent"
                  }`
                }
                end={item.to === "/"}
              >
                {item.label}
              </NavLink>
            ))}

            {isLogin ? (
              <button
                type="button"
                onClick={handleLogout}
                className="border border-white/40 hover:bg-white/10 text-white font-semibold px-4 py-2 rounded-full transition-all"
              >
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                className="bg-[#f3e03b] hover:bg-yellow-400 text-[#244275] font-extrabold px-5 py-2 rounded-full transition-all shadow-sm"
              >
                Login
              </Link>
            )}
          </div>

          {/* HAMBURGER BUTTON */}
          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white/10 transition"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={isOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={isOpen}
            aria-controls="mobile-sidebar"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* MOBILE SIDEBAR */}
      <div className={`md:hidden ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!isOpen}>
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={closeMenu}
          className={`fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
          tabIndex={isOpen ? 0 : -1}
        />

        <aside
          id="mobile-sidebar"
          className={`fixed right-0 top-0 z-50 flex h-[100dvh] w-[min(84vw,320px)] flex-col border-l border-white/15 bg-[#12284d]/70 shadow-2xl backdrop-blur-xl ring-1 ring-white/10 transition-transform duration-300 ease-out ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
            <Link to="/" className="flex items-center gap-2" onClick={closeMenu}>
              <img
                src="/logo.png"
                alt="Logo SummitGo"
                className="h-10 w-auto object-contain"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
              <span className="text-sm font-extrabold tracking-wide text-white">
                SummitGo
              </span>
            </Link>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 transition"
              onClick={closeMenu}
              aria-label="Tutup menu"
              tabIndex={isOpen ? 0 : -1}
            >
              <X size={22} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5">
            <p className="mb-3 px-1 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-200/70">
              Menu
            </p>
            <div className="flex flex-col gap-1.5 text-sm font-medium">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={getNavLinkClass}
                  end={item.to === "/"}
                  onClick={closeMenu}
                  tabIndex={isOpen ? 0 : -1}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 px-4 py-4">
            {isLogin ? (
              <button
                type="button"
                onClick={handleLogout}
                tabIndex={isOpen ? 0 : -1}
                className="w-full text-center px-3 py-2.5 rounded-xl border border-white/25 text-white font-semibold hover:bg-white/10 transition-all"
              >
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                onClick={closeMenu}
                tabIndex={isOpen ? 0 : -1}
                className="block text-center bg-[#f3e03b] hover:bg-yellow-400 text-[#244275] font-extrabold px-5 py-2.5 rounded-xl transition-all shadow-sm"
              >
                Login
              </Link>
            )}
          </div>
        </aside>
      </div>
    </nav>
  );
};

export default Navbar;
