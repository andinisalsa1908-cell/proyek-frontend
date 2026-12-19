import QRCode from "qrcode";

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

export const formatRupiah = (value) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

export const formatTanggalPanjang = (value) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const getGunungName = (booking) => {
  const gunung =
    booking?.basecamp?.gunung?.nama ||
    booking?.gunung?.nama ||
    (typeof booking?.gunung === "string" ? booking.gunung : "");

  return gunung || booking?.gunung_nama || booking?.nama_gunung || "-";
};

const getBasecampName = (booking) => {
  const basecamp =
    booking?.basecamp?.nama ||
    (typeof booking?.basecamp === "string" ? booking.basecamp : "");

  return basecamp || booking?.basecamp_nama || "-";
};

const getRentalItems = (booking) => {
  const items = booking?.detail_sewa || booking?.detailSewa || [];
  return Array.isArray(items) ? items : [];
};

const getRentalSubtotal = (item) => {
  if (item?.subtotal != null) return Number(item.subtotal);

  const jumlah = Number(item?.jumlah || 0);
  const harga =
    item?.harga_satuan != null
      ? Number(item.harga_satuan)
      : Number(item?.peralatan?.harga_sewa || 0);

  return jumlah * harga;
};

const getStatusLabel = (status) => {
  const key = String(status || "").toLowerCase();

  switch (key) {
    case "confirmed":
      return "Terkonfirmasi / Lunas";
    case "checkin":
      return "Sedang Mendaki";
    case "completed":
      return "Pendakian Selesai";
    case "pending":
      return "Menunggu Pembayaran";
    case "cancelled":
    case "canceled":
      return "Dibatalkan";
    default:
      return status ? String(status) : "-";
  }
};

export const buildQrDataUrl = (text) =>
  QRCode.toDataURL(String(text || "-"), {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 240,
    color: { dark: "#111111", light: "#ffffff" },
  });

export const buildTicketFilename = (booking) => {
  const code = String(booking?.kode_booking || booking?.id || "booking")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `tiket-${code || "booking"}.pdf`;
};

export const extractBlobError = async (error) => {
  const fallback = "Gagal mengunduh tiket. Silakan coba lagi.";

  if (error?.code === "ERR_NETWORK") {
    return "Tidak dapat terhubung ke server. Periksa koneksi kamu.";
  }

  const data = error?.response?.data;
  if (!data) return error?.message || fallback;

  if (data instanceof Blob) {
    try {
      const text = await data.text();
      try {
        const parsed = JSON.parse(text);
        return parsed?.message || fallback;
      } catch {
        return text || fallback;
      }
    } catch {
      return fallback;
    }
  }

  if (typeof data === "object") return data.message || fallback;
  return String(data) || fallback;
};

export const triggerBlobDownload = (data, filename) => {
  const blob = data instanceof Blob ? data : new Blob([data], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
};

export const buildReceiptHtml = ({ booking, user, qrDataUrl }) => {
  const kode = booking?.kode_booking || `BOOK-${booking?.id || "-"}`;
  const status = String(booking?.status || "").toLowerCase();
  const isCompleted = status === "completed";
  const total = Number(booking?.total_price || 0);
  const diskon = Number(booking?.diskon || 0);
  const kodePromo = booking?.kode_promo || booking?.promo?.kode_promo || "";
  const jumlahPendaki = Number(booking?.jumlah_pendaki || 0);
  const tanggal =
    booking?.tanggal_naik || booking?.tanggal || booking?.created_at || "";
  const pemesan =
    user?.name ||
    user?.nama ||
    booking?.user?.name ||
    booking?.nama_pemesan ||
    "-";

  const logoUrl = new URL(
    `${process.env.PUBLIC_URL || ""}/logo.png`,
    window.location.origin
  ).href;

  const rentalRows = getRentalItems(booking)
    .map((item) => {
      const nama =
        item?.peralatan?.nama_alat || item?.nama_alat || item?.nama || "Alat";
      const jumlah = Number(item?.jumlah || 0);

      return `
        <tr>
          <td>${escapeHtml(nama)} x${escapeHtml(jumlah)}</td>
          <td class="right">${escapeHtml(formatRupiah(getRentalSubtotal(item)))}</td>
        </tr>
      `;
    })
    .join("");

  const rentalSection = rentalRows
    ? `
      <div class="divider"></div>
      <div class="section-title">SEWA ALAT</div>
      <table class="items">${rentalRows}</table>
    `
    : "";

  const printedAt = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Struk ${escapeHtml(kode)}</title>
  <style>
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; }
    body {
      width: 80mm;
      color: #111;
      font-family: "Courier New", Courier, monospace;
      font-size: 11px;
      line-height: 1.35;
    }
    .page { width: 80mm; padding: 4mm 4mm 5mm; }
    .center { text-align: center; }
    .logo { display: block; width: 20mm; height: auto; margin: 0 auto 1.5mm; }
    .brand { font-size: 17px; font-weight: 700; letter-spacing: 1.5px; }
    .muted { color: #444; font-size: 9.5px; }
    .divider { border-top: 1px dashed #111; margin: 2.5mm 0; }
    .code { font-size: 14px; font-weight: 700; letter-spacing: 1px; word-break: break-all; }
    .section-title { font-size: 10px; font-weight: 700; letter-spacing: .5px; margin-bottom: 1mm; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: .6mm 0; vertical-align: top; font-size: 10.5px; }
    td.label { width: 42%; color: #333; }
    td.value { text-align: right; font-weight: 700; word-break: break-word; }
    .right { text-align: right; }
    .items td { font-size: 10px; }
    .total td { font-size: 13px; font-weight: 700; padding-top: 1.5mm; }
    .qr { display: block; width: 32mm; height: 32mm; margin: 0 auto 1mm; }
    .status {
      display: inline-block;
      border: 1px solid #111;
      padding: 1mm 2.5mm;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .5px;
    }
    .footer { margin-top: 2.5mm; text-align: center; font-size: 9.5px; }
    .footer.muted { margin-top: 1mm; }
    @media print {
      html, body { width: 80mm; }
      .page { width: 80mm; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="center">
      <img class="logo" src="${escapeHtml(logoUrl)}" alt="SummitGo" />
      <div class="brand">SUMMITGO</div>
      <div class="muted">${isCompleted ? "Struk Pendakian" : "Struk Pemesanan Tiket"}</div>
    </div>

    <div class="divider"></div>
    <div class="center code">${escapeHtml(kode)}</div>
    <div class="center muted">Kode Booking</div>
    <div class="divider"></div>

    <table>
      <tr><td class="label">Nama Pemesan</td><td class="value">${escapeHtml(pemesan)}</td></tr>
      <tr><td class="label">Gunung</td><td class="value">${escapeHtml(getGunungName(booking))}</td></tr>
      <tr><td class="label">Basecamp</td><td class="value">${escapeHtml(getBasecampName(booking))}</td></tr>
      <tr><td class="label">Tanggal Naik</td><td class="value">${escapeHtml(formatTanggalPanjang(tanggal))}</td></tr>
      <tr><td class="label">Jumlah Pendaki</td><td class="value">${escapeHtml(jumlahPendaki)} orang</td></tr>
      ${
        booking?.harga_per_orang
          ? `<tr><td class="label">Harga / Orang</td><td class="value">${escapeHtml(formatRupiah(booking.harga_per_orang))}</td></tr>`
          : ""
      }
    </table>

    ${rentalSection}

    <div class="divider"></div>
    <table>
      ${
        diskon > 0
          ? `<tr><td class="label">Potongan Promo${kodePromo ? ` (${escapeHtml(kodePromo)})` : ""}</td><td class="value" style="color:#0a7a3d;">- ${escapeHtml(formatRupiah(diskon))}</td></tr>`
          : ""
      }
      <tr class="total"><td>TOTAL</td><td class="right">${escapeHtml(formatRupiah(total))}</td></tr>
    </table>
    <div class="divider"></div>

    <div class="center">
      <img class="qr" src="${escapeHtml(qrDataUrl)}" alt="QR ${escapeHtml(kode)}" />
      <div class="muted">Pindai QR ini saat check-in</div>
    </div>

    <div class="divider"></div>
    <div class="center"><span class="status">${escapeHtml(getStatusLabel(status))}</span></div>

    <div class="footer">Tunjukkan struk ini kepada petugas basecamp.</div>
    <div class="footer">Terima kasih telah mendaki bersama SummitGo.</div>
    <div class="footer muted">Dicetak: ${escapeHtml(printedAt)}</div>
  </div>
</body>
</html>`;
};

export const printHtmlDocument = (html) =>
  new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";

    document.body.appendChild(iframe);

    let finished = false;
    const cleanup = () => {
      if (finished) return;
      finished = true;
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        resolve();
      }, 800);
    };

    const win = iframe.contentWindow;
    const doc = win.document;

    const startPrint = () => {
      if (finished) return;

      try {
        win.focus();
        win.print();
      } catch {
        // Browser tetap menampilkan dialog print pada umumnya.
      } finally {
        cleanup();
      }
    };

    doc.open();
    doc.write(html);
    doc.close();

    const images = Array.from(doc.images || []);
    let remaining = images.length;

    if (remaining === 0) {
      window.setTimeout(startPrint, 200);
      return;
    }

    const onDone = () => {
      remaining -= 1;
      if (remaining <= 0) window.setTimeout(startPrint, 150);
    };

    images.forEach((image) => {
      if (image.complete) {
        onDone();
      } else {
        image.addEventListener("load", onDone, { once: true });
        image.addEventListener("error", onDone, { once: true });
      }
    });

    window.setTimeout(startPrint, 3000);
  });
