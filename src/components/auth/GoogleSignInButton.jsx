import { useEffect, useRef, useState } from "react";

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

// Client ID ini publik (bukan secret). Nilai dari .env dipakai lebih dulu
// supaya mudah diganti tanpa mengubah kode.
const GOOGLE_CLIENT_ID =
  process.env.REACT_APP_GOOGLE_CLIENT_ID ||
  "150860744573-obqkarhhii5fj85q7tmq94i7gg4748gt.apps.googleusercontent.com";

let scriptPromise = null;

const loadGoogleScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser tidak tersedia."));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);

    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Gagal memuat Google Sign-In."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Gagal memuat Google Sign-In."));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
};

export default function GoogleSignInButton({
  onCredential,
  onError,
  text = "continue_with",
  disabled = false,
  className = "",
}) {
  const containerRef = useRef(null);
  const credentialHandler = useRef(onCredential);
  const errorHandler = useRef(onError);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  credentialHandler.current = onCredential;
  errorHandler.current = onError;

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !container) {
          return;
        }

        const width = Math.min(
          400,
          Math.max(220, Math.floor(container.clientWidth || 360))
        );

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (!response?.credential) {
              errorHandler.current?.(
                "Google tidak mengirim kredensial. Silakan coba lagi."
              );
              return;
            }
            credentialHandler.current?.(response.credential);
          },
        });

        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "pill",
          logo_alignment: "left",
          width,
        });

        if (!cancelled) {
          setReady(true);
        }
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setFailed(true);
        errorHandler.current?.(
          error?.message || "Gagal memuat tombol Google."
        );
      });

    return () => {
      cancelled = true;
    };
  }, [text]);

  if (failed) {
    return (
      <p className={`text-center text-xs text-red-600 ${className}`}>
        Gagal memuat tombol Google. Periksa koneksi internet lalu muat ulang
        halaman.
      </p>
    );
  }

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <div className="relative w-full max-w-[400px] min-h-[44px]">
        <div
          ref={containerRef}
          className="w-full flex justify-center"
          style={{
            opacity: disabled ? 0.5 : 1,
            pointerEvents: disabled ? "none" : "auto",
          }}
        />
        {!ready ? (
          <div className="absolute inset-0 flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-400">
            Memuat Google...
          </div>
        ) : null}
      </div>
    </div>
  );
}
