import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  BatteryMedium,
  CalendarDays,
  Crosshair,
  Info,
  MapPin,
  Mountain,
  Navigation,
  RefreshCcw,
  Satellite,
  Square,
  Ticket,
} from "lucide-react";

import UserPrivateLayout from "../../../layouts/UserPrivateLayout";
import TrackingMap from "../../../components/tracking/TrackingMap";
import {
  getActiveTracking,
  getTrackingDetail,
  pingTracking,
  startTracking,
  stopTracking,
} from "../../../services/user/trackingService";

const DEFAULT_CONFIG = {
  ping_interval_seconds: 20,
  geofence_radius_m: 1000,
  max_points_per_batch: 100,
};

// Batasi data yang disimpan di browser supaya halaman tetap ringan.
const MAX_BUFFER = 500;
const MAX_TRAIL = 3000;

// Titik hanya dicatat bila jarak/waktu sudah cukup, agar kuota GPS
// tidak boros saat sinyal terus berubah dalam hitungan detik.
const MIN_RECORD_INTERVAL_MS = 5000;
const MIN_RECORD_DISTANCE_M = 8;

const formatDuration = (seconds) => {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;

  return [hours, minutes, rest]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
};

const formatClock = (value) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const formatTanggal = (value) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const distanceMeters = (lat1, lon1, lat2, lon2) => {
  if ([lat1, lon1, lat2, lon2].some((value) => value == null)) return null;

  const earthRadius = 6371000;
  const dLat = ((Number(lat2) - Number(lat1)) * Math.PI) / 180;
  const dLon = ((Number(lon2) - Number(lon1)) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((Number(lat1) * Math.PI) / 180) *
      Math.cos((Number(lat2) * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatDistance = (meters) => {
  if (meters == null || Number.isNaN(Number(meters))) return "-";

  if (meters < 1000) return `${Math.round(meters)} m`;

  return `${(meters / 1000).toFixed(2)} km`;
};

const makeClientUuid = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

const geoErrorMessage = (error) => {
  if (!error) return "Gagal mengakses GPS.";

  switch (error.code) {
    case 1:
      return "Izin lokasi ditolak. Aktifkan akses lokasi untuk situs ini lalu coba lagi.";
    case 2:
      return "Posisi GPS tidak tersedia. Pastikan GPS aktif dan kamu berada di area terbuka.";
    case 3:
      return "Waktu permintaan lokasi habis. Coba lagi beberapa saat.";
    default:
      return error.message || "Gagal mengakses GPS.";
  }
};

const getBatteryLevel = () => {
  const battery = navigator.getBattery ? navigator.getBattery() : null;

  if (!battery?.then) return null;

  return battery;
};

function StatItem({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-sm font-extrabold text-[#244275]">{value}</p>
    </div>
  );
}

export default function LacakPendakian() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);
  const [session, setSession] = useState(null);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [trail, setTrail] = useState([]);
  const [lastPoint, setLastPoint] = useState(null);
  const [bufferCount, setBufferCount] = useState(0);
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [gpsState, setGpsState] = useState("idle");
  const [notice, setNotice] = useState("");
  const [battery, setBattery] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [lastSentAt, setLastSentAt] = useState(null);

  const mountedRef = useRef(true);
  const sessionRef = useRef(null);
  const configRef = useRef(DEFAULT_CONFIG);
  const bufferRef = useRef([]);
  const watchIdRef = useRef(null);
  const pingTimerRef = useRef(null);
  const sendingRef = useRef(false);
  const lastRecordedRef = useRef(null);
  const batteryRef = useRef(null);
  const wakeLockRef = useRef(null);
  const flushRef = useRef(async () => {});

  const releaseWakeLock = useCallback(() => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;

    if (lock?.release) {
      try {
        lock.release();
      } catch {
        // Wake lock bersifat opsional, abaikan kegagalan.
      }
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    try {
      if (!("wakeLock" in navigator)) return;
      if (document.visibilityState !== "visible") return;
      if (wakeLockRef.current) return;

      const lock = await navigator.wakeLock.request("screen");
      wakeLockRef.current = lock;

      lock.addEventListener?.("release", () => {
        if (wakeLockRef.current === lock) {
          wakeLockRef.current = null;
        }
      });
    } catch {
      // Layar tetap bisa mati bila browser menolak wake lock.
    }
  }, []);

  const clearTrackingTimers = useCallback(() => {
    if (watchIdRef.current != null) {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }

    releaseWakeLock();
  }, [releaseWakeLock]);

  const stopTrackingLocally = useCallback(
    (message = "", sessionEnded = false) => {
      clearTrackingTimers();
      sendingRef.current = false;
      setSending(false);
      setGpsState("idle");

      if (message) setNotice(message);

      if (sessionEnded) {
        sessionRef.current = null;
        setSession(null);
        bufferRef.current = [];
        setBufferCount(0);
      }
    },
    [clearTrackingTimers]
  );

  const flushBuffer = useCallback(async () => {
    const current = sessionRef.current;

    if (!current || bufferRef.current.length === 0 || sendingRef.current) {
      return;
    }

    const batch = bufferRef.current.slice(
      0,
      Math.max(1, Number(configRef.current.max_points_per_batch) || 100)
    );

    if (batch.length === 0) return;

    sendingRef.current = true;
    setSending(true);

    try {
      await pingTracking({
        session_id: current.id,
        battery: batteryRef.current ?? undefined,
        points: batch.map((point) => ({
          client_uuid: point.client_uuid,
          latitude: point.latitude,
          longitude: point.longitude,
          accuracy: point.accuracy,
          altitude: point.altitude,
          speed: point.speed,
          recorded_at: point.recorded_at,
        })),
      });

      if (!mountedRef.current) return;

      bufferRef.current = bufferRef.current.slice(batch.length);
      setBufferCount(bufferRef.current.length);
      setLastSentAt(new Date());
      setNotice("");
    } catch (err) {
      if (!mountedRef.current) return;

      if (err.response?.status === 409) {
        bufferRef.current = [];
        setBufferCount(0);
        setTrail([]);
        setLastPoint(null);
        setBooking(null);
        stopTrackingLocally(
          "Pendakian sudah di-checkout oleh admin. Sesi tracking dihentikan.",
          true
        );
        return;
      }

      if (bufferRef.current.length > MAX_BUFFER) {
        bufferRef.current = bufferRef.current.slice(-MAX_BUFFER);
        setBufferCount(bufferRef.current.length);
      }

      setNotice(
        typeof navigator !== "undefined" && navigator.onLine === false
          ? "Tidak ada koneksi. Titik GPS disimpan sementara dan akan dikirim saat online."
          : "Gagal mengirim titik GPS. Data disimpan sementara dan dicoba lagi."
      );
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  }, [stopTrackingLocally]);

  useEffect(() => {
    flushRef.current = flushBuffer;
  }, [flushBuffer]);

  const attachWatcher = useCallback(
    (activeSession) => {
      if (!activeSession) return;

      if (!navigator.geolocation) {
        setGpsState("error");
        setError(
          "Browser ini tidak mendukung GPS. Gunakan browser modern dan akses melalui HTTPS."
        );
        return;
      }

      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      const base = lastRecordedRef.current;
      let lastAt = base?.recorded_at ? new Date(base.recorded_at).getTime() : 0;
      let lastLat = base?.latitude ?? null;
      let lastLon = base?.longitude ?? null;

      setGpsState("waiting");

      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          if (!mountedRef.current) return;

          const recordedAt = new Date(position.timestamp || Date.now());
          const coords = position.coords;

          const point = {
            client_uuid: makeClientUuid(activeSession.id),
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy ?? null,
            altitude: coords.altitude ?? null,
            speed: coords.speed ?? null,
            recorded_at: recordedAt.toISOString(),
          };

          setGpsState("watching");
          setLastPoint(point);

          const moved =
            lastLat == null || lastLon == null
              ? Infinity
              : distanceMeters(
                  lastLat,
                  lastLon,
                  point.latitude,
                  point.longitude
                );

          const elapsedMs = lastAt
            ? recordedAt.getTime() - lastAt
            : Infinity;

          const shouldRecord =
            elapsedMs >= MIN_RECORD_INTERVAL_MS ||
            moved >= MIN_RECORD_DISTANCE_M;

          if (!shouldRecord) return;

          lastAt = recordedAt.getTime();
          lastLat = point.latitude;
          lastLon = point.longitude;
          lastRecordedRef.current = point;

          bufferRef.current.push(point);
          setBufferCount(bufferRef.current.length);

          setTrail((prev) => {
            const next = [...prev, [point.latitude, point.longitude]];
            return next.length > MAX_TRAIL
              ? next.slice(next.length - MAX_TRAIL)
              : next;
          });
        },
        (geoError) => {
          if (!mountedRef.current) return;

          setGpsState(geoError.code === 1 ? "denied" : "error");
          setError(geoErrorMessage(geoError));
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 20000,
        }
      );

      if (pingTimerRef.current) {
        clearInterval(pingTimerRef.current);
      }

      const intervalMs =
        Math.max(5, Number(configRef.current.ping_interval_seconds) || 20) *
        1000;

      pingTimerRef.current = setInterval(() => {
        flushRef.current();
      }, intervalMs);

      requestWakeLock();
    },
    [requestWakeLock]
  );

  const loadTrail = useCallback(async (sessionId) => {
    try {
      const res = await getTrackingDetail(sessionId);
      const points = res?.data?.data?.points || [];

      const mapped = points
        .filter((point) => point.latitude != null && point.longitude != null)
        .map((point) => [Number(point.latitude), Number(point.longitude)]);

      setTrail(mapped.slice(-MAX_TRAIL));
    } catch (err) {
      console.log("ERROR LOAD TRAIL:", err.response?.data || err);
    }
  }, []);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        setError("");

        const res = await getActiveTracking();
        const body = res?.data || {};
        const payload = body.data || {};
        const nextConfig = { ...DEFAULT_CONFIG, ...(body.config || {}) };

        configRef.current = nextConfig;
        setConfig(nextConfig);
        setBooking(payload.booking || null);

        if (payload.session) {
          sessionRef.current = payload.session;
          setSession(payload.session);

          const last =
            payload.session.last_latitude != null &&
            payload.session.last_longitude != null
              ? {
                  latitude: Number(payload.session.last_latitude),
                  longitude: Number(payload.session.last_longitude),
                  accuracy: payload.session.last_accuracy ?? null,
                  recorded_at: payload.session.last_recorded_at || null,
                }
              : null;

          if (last) {
            lastRecordedRef.current = last;
            setLastPoint(last);
          }

          await loadTrail(payload.session.id);

          if (mountedRef.current) {
            attachWatcher(payload.session);
          }
        } else {
          sessionRef.current = null;
          setSession(null);
          setTrail([]);
          setLastPoint(null);
          lastRecordedRef.current = null;
          bufferRef.current = [];
          setBufferCount(0);
          setGpsState("idle");
        }
      } catch (err) {
        console.log("ERROR LOAD TRACKING:", err.response?.data || err);

        if (!mountedRef.current) return;

        setError(
          err.response?.data?.message ||
            "Gagal memuat data tracking. Silakan coba lagi."
        );
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    },
    [attachWatcher, loadTrail]
  );

  const handleStart = async () => {
    if (!booking?.id || starting) return;

    setStarting(true);
    setError("");

    try {
      if (!navigator.geolocation) {
        throw new Error(
          "Browser ini tidak mendukung GPS. Gunakan browser modern dan akses melalui HTTPS."
        );
      }

      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 25000,
          maximumAge: 0,
        });
      });

      const coords = position.coords;
      const recordedAt = new Date(position.timestamp || Date.now());

      const res = await startTracking({
        booking_id: booking.id,
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy ?? null,
        altitude: coords.altitude ?? null,
        speed: coords.speed ?? null,
        battery: batteryRef.current ?? undefined,
        client_uuid: makeClientUuid(`start-${booking.id}`),
        recorded_at: recordedAt.toISOString(),
      });

      const body = res?.data || {};
      const nextSession = body.data?.session;

      if (!nextSession) {
        throw new Error("Sesi tracking tidak diterima server.");
      }

      if (body.config) {
        const nextConfig = { ...DEFAULT_CONFIG, ...body.config };
        configRef.current = nextConfig;
        setConfig(nextConfig);
      }

      sessionRef.current = nextSession;
      setSession(nextSession);

      const firstPoint = {
        latitude: Number(coords.latitude),
        longitude: Number(coords.longitude),
        accuracy: coords.accuracy ?? null,
        recorded_at: recordedAt.toISOString(),
      };

      lastRecordedRef.current = firstPoint;
      setLastPoint(firstPoint);
      setTrail((prev) =>
        prev.length ? prev : [[firstPoint.latitude, firstPoint.longitude]]
      );

      bufferRef.current = [];
      setBufferCount(0);

      if (body.data?.already_active) {
        await loadTrail(nextSession.id);
      }

      attachWatcher(nextSession);

      setNotice(
        "Tracking dimulai. Biarkan halaman ini tetap terbuka agar posisi terus terkirim."
      );
    } catch (err) {
      const isGeoError = typeof err?.code === "number";

      setError(
        err.response?.data?.message ||
          (isGeoError ? geoErrorMessage(err) : err.message) ||
          "Gagal memulai tracking."
      );
      setGpsState(isGeoError && err.code === 1 ? "denied" : "idle");
    } finally {
      if (mountedRef.current) setStarting(false);
    }
  };

  const handleStop = async () => {
    const current = sessionRef.current;

    if (!current || stopping) return;

    if (!window.confirm("Hentikan tracking pendakian sekarang?")) return;

    setStopping(true);
    setError("");

    try {
      await flushBuffer();

      const last = lastRecordedRef.current;
      const payload = { session_id: current.id };

      if (last?.latitude != null && last?.longitude != null) {
        payload.latitude = last.latitude;
        payload.longitude = last.longitude;
        payload.accuracy = last.accuracy ?? null;
        payload.client_uuid = makeClientUuid(`stop-${current.id}`);
        payload.recorded_at = last.recorded_at || new Date().toISOString();
      }

      if (batteryRef.current != null) {
        payload.battery = batteryRef.current;
      }

      await stopTracking(payload);

      stopTrackingLocally(
        "Tracking dihentikan. Kamu bisa memulai lagi bila masih dalam masa pendakian.",
        true
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal menghentikan tracking. Silakan coba lagi."
      );
    } finally {
      if (mountedRef.current) setStopping(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    load();

    const handleOnline = () => {
      setNotice("");
      flushRef.current();
    };

    const handleOffline = () => {
      setNotice(
        "Tidak ada koneksi. Titik GPS tetap disimpan dan dikirim saat online kembali."
      );
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearTrackingTimers();
    };
  }, [load, clearTrackingTimers]);

  useEffect(() => {
    if (!session?.started_at) {
      setElapsed(0);
      return undefined;
    }

    const tick = () => {
      const started = new Date(session.started_at).getTime();
      if (Number.isNaN(started)) return;

      setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    };

    tick();
    const timer = setInterval(tick, 1000);

    return () => clearInterval(timer);
  }, [session?.started_at]);

  useEffect(() => {
    let cancelled = false;
    let manager = null;

    const update = () => {
      if (cancelled || !manager) return;

      const level = Math.round((manager.level ?? 0) * 100);
      batteryRef.current = level;
      setBattery(level);
    };

    const batteryPromise = getBatteryLevel();

    if (batteryPromise) {
      batteryPromise
        .then((batteryManager) => {
          if (cancelled) return;

          manager = batteryManager;
          update();
          manager.addEventListener?.("levelchange", update);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      manager?.removeEventListener?.("levelchange", update);
    };
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && sessionRef.current) {
        requestWakeLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [requestWakeLock]);

  const basecamp = booking?.basecamp || null;

  const basecampPosition =
    basecamp?.latitude != null && basecamp?.longitude != null
      ? {
          latitude: Number(basecamp.latitude),
          longitude: Number(basecamp.longitude),
        }
      : null;

  const position =
    lastPoint?.latitude != null && lastPoint?.longitude != null
      ? {
          latitude: Number(lastPoint.latitude),
          longitude: Number(lastPoint.longitude),
        }
      : null;

  const distanceFromBasecamp =
    position && basecampPosition
      ? distanceMeters(
          position.latitude,
          position.longitude,
          basecampPosition.latitude,
          basecampPosition.longitude
        )
      : null;

  const geofenceRadius = Number(config.geofence_radius_m) || 1000;
  const startDistance = session?.start_distance_m;

  const gpsLabel = {
    idle: "GPS belum aktif",
    waiting: "Menunggu sinyal GPS...",
    watching: sending ? "Mengirim titik GPS..." : "GPS aktif",
    denied: "Izin lokasi ditolak",
    error: "GPS bermasalah",
  }[gpsState] || "GPS belum aktif";

  const gpsBadgeClass = {
    idle: "bg-slate-100 text-slate-500",
    waiting: "bg-amber-100 text-amber-700",
    watching: "bg-green-100 text-green-700",
    denied: "bg-red-100 text-red-700",
    error: "bg-red-100 text-red-700",
  }[gpsState] || "bg-slate-100 text-slate-500";

  const focusKey = `${session?.id || "idle"}-${
    position ? "position" : "empty"
  }`;

  return (
    <UserPrivateLayout>
      <div className="bg-[#f8fafc] min-h-screen -mx-4 -my-6 px-4 sm:px-6 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#244275]/60">
                GPS Pendakian
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#244275] tracking-tight">
                Lacak Pendakian
              </h1>
              <p className="text-slate-500 text-sm mt-1 max-w-xl">
                Kirim posisi GPS kamu ke admin basecamp selama pendakian.
                Tracking tersedia setelah tiket di-check-in oleh admin.
              </p>
            </div>

            <button
              type="button"
              onClick={() => load()}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-[#244275] text-sm font-bold transition-all"
            >
              <RefreshCcw size={16} />
              Muat Ulang
            </button>
          </div>

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-start justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                className="font-bold text-red-500 hover:text-red-700"
              >
                Tutup
              </button>
            </div>
          )}

          {notice && !error && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
              <Info size={16} className="mt-0.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center text-slate-400">
              Memuat data pendakian...
            </div>
          ) : !booking ? (
            <div className="bg-white rounded-2xl border border-slate-200 px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#244275]/10 text-[#244275]">
                <Ticket size={28} />
              </div>
              <h2 className="text-lg font-bold text-[#244275]">
                Belum ada pendakian aktif untuk dilacak
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
                Tracking baru bisa dimulai setelah tiket dibayar, diverifikasi
                admin, dan kamu melakukan check-in di basecamp. Setelah
                check-in, halaman ini akan otomatis menampilkan tombol mulai
                tracking.
              </p>
              <Link
                to="/tiket-saya"
                className="mt-5 inline-flex items-center gap-2 bg-[#244275] hover:bg-[#1b3150] text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all"
              >
                <Ticket size={16} />
                Lihat Tiket Saya
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-3 sm:p-4">
                <div className="h-[340px] sm:h-[460px]">
                  <TrackingMap
                    basecamp={basecampPosition}
                    position={position}
                    trail={trail}
                    accuracy={lastPoint?.accuracy}
                    online={gpsState === "watching"}
                    focusKey={focusKey}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${gpsBadgeClass}`}
                  >
                    <Satellite size={13} />
                    {gpsLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {trail.length} titik perjalanan · buffer {bufferCount}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-[#244275]">
                        <Mountain size={18} />
                        {basecamp?.gunung?.nama || "Pendakian"}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin size={14} />
                        Basecamp {basecamp?.nama || "-"}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                        session
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {session ? "Tracking aktif" : "Belum dimulai"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-slate-500">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={15} />
                      Tanggal naik: {formatTanggal(booking.tanggal_naik)}
                    </p>
                    <p className="flex items-center gap-2">
                      <Ticket size={15} />
                      Kode booking:{" "}
                      <span className="font-bold tracking-wider text-[#244275]">
                        {booking.kode_booking || "-"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#244275]">
                    <Activity size={16} />
                    Status Perjalanan
                  </h3>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <StatItem
                      icon={<Activity size={12} />}
                      label="Durasi"
                      value={formatDuration(elapsed)}
                    />
                    <StatItem
                      icon={<Crosshair size={12} />}
                      label="Jarak basecamp"
                      value={formatDistance(distanceFromBasecamp)}
                    />
                    <StatItem
                      icon={<Satellite size={12} />}
                      label="Akurasi"
                      value={
                        lastPoint?.accuracy != null
                          ? formatDistance(lastPoint.accuracy)
                          : "-"
                      }
                    />
                    <StatItem
                      icon={<BatteryMedium size={12} />}
                      label="Baterai"
                      value={battery != null ? `${battery}%` : "-"}
                    />
                    <StatItem
                      icon={<Activity size={12} />}
                      label="Titik terekam"
                      value={String(trail.length)}
                    />
                    <StatItem
                      icon={<RefreshCcw size={12} />}
                      label="Terakhir kirim"
                      value={formatClock(lastSentAt)}
                    />
                  </div>

                  {startDistance != null &&
                    geofenceRadius > 0 &&
                    Number(startDistance) > geofenceRadius && (
                      <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">
                        Tracking dimulai sekitar{" "}
                        {formatDistance(startDistance)} dari basecamp. Pastikan
                        kamu memang sudah berada di area pendakian.
                      </p>
                    )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  {session ? (
                    <button
                      type="button"
                      onClick={handleStop}
                      disabled={stopping}
                      className="w-full inline-flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white text-sm font-bold px-5 py-3 rounded-xl transition-all"
                    >
                      <Square size={16} />
                      {stopping ? "Menghentikan..." : "Hentikan Tracking"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStart}
                      disabled={starting}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#244275] hover:bg-[#1b3150] disabled:opacity-60 text-white text-sm font-bold px-5 py-3 rounded-xl transition-all"
                    >
                      <Navigation size={16} />
                      {starting
                        ? "Menunggu izin lokasi..."
                        : "Mulai Lacak Pendakian (GPS)"}
                    </button>
                  )}

                  <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                    {session
                      ? `Posisi dikirim otomatis tiap ${config.ping_interval_seconds} detik. Jangan tutup tab ini selama mendaki; bila tab ditutup, GPS berhenti mengirim.`
                      : "Browser akan meminta izin lokasi. Aktifkan GPS dan biarkan halaman ini tetap terbuka selama tracking berjalan."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </UserPrivateLayout>
  );
}
