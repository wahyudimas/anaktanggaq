// Mesin bersama untuk semua alat di /alat/. Diturunkan dari Dompet (dompet/alat.js dan dompet/dompet.js).
// Setiap alat hanya mengisi skema data, layar, panel, dan aksi, lalu memanggil jalankan({...}).
// Ikon Lucide (lisensi ISC). Gambar di art/: Fluent Emoji dari Microsoft (lisensi MIT).
const ICONS = {
  "send": '<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/>',
  "settings": '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  "install": '<rect width="14" height="20" x="5" y="2" rx="2" /><path d="M12 7v8" /><path d="m9 12 3 3 3-3" />',
  "chevron-left": '<path d="m15 18-6-6 6-6"/>',
  "chevron-right": '<path d="m9 18 6-6-6-6"/>',
  "x": '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  "check": '<path d="M20 6 9 17l-5-5"/>',
  "trash-2": '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  "download": '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  "upload": '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  "table": '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  "grid": '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  "plus": '<path d="M5 12h14"/><path d="M12 5v14"/>',
  "house": '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  "lightbulb": '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  "calendar-days": '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
  "package": '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
  "wallet": '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  "shirt": '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23"/>',
  "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  "chart-column": '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  "receipt-text": '<path d="M13 16H8"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
  "door-open": '<path d="M10 21H2"/><path d="M10 3H7a2 2 0 0 0-2 2v16"/><path d="M14 12h.01"/><path d="M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z"/><path d="M22 21h-3"/>',
  "file-text": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  "user-round": '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  "moon": '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  "heart": '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  "book-open": '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
  "calculator": '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
  "shopping-basket": '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
  "utensils": '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/>',
  "qr-code": '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  "copy": '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  "printer": '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  "hammer": '<path d="m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>',
  "ruler": '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
  "cookie": '<path d="M11 17h.01"/><path d="M11.496 2c.324-.016.558.292.529.615a4 4 0 0 0 4.235 4.368.713.713 0 0 1 .758.757 4 4 0 0 0 4.366 4.237c.323-.03.63.204.614.527a10 10 0 0 1-2.915 6.566A1 1 0 1 1 4.93 4.918 10 10 0 0 1 11.496 2"/><path d="M12 12h.01"/><path d="M16 16h.01"/><path d="M16 3h.01"/><path d="M21 4h.01"/><path d="M21 8h.01"/><path d="M7 14h.01"/><path d="M9 8h.01"/>',
  "clipboard-list": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  "clock": '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  "hand-coins": '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
  "scissors": '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  "banknote": '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  "minus": '<path d="M5 12h14"/>',
  "pencil": '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  "shopping-cart": '<path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
  "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  "search": '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  "star": '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
  "list-checks": '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
  "eye": '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  "link": '<path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13"/><path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11"/><path d="m9 15 6-6"/>',
  "hourglass": '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  "sparkles": '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  "image": '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  "tag": '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
};
const I = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
const $ = (id) => document.getElementById(id);

/* ---------- Teks, angka, tanggal ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (n, d = 2) => Number(n || 0).toLocaleString("id-ID", { maximumFractionDigits: d });
const rp = (n) => (Math.round(n) < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n || 0)).toLocaleString("id-ID");
const short = (n) => (Math.abs(n) >= 1e6 ? nf(n / 1e6, 1) + " jt" : Math.abs(n) >= 1e3 ? nf(n / 1e3, 0) + " rb" : nf(n, 0));
const sum = (list, fn = (x) => x) => list.reduce((total, x) => total + fn(x), 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const text = (x, max = 80) => String(x ?? "").trim().slice(0, max);
const whole = (x) => (Number.isFinite(Number(x)) ? Math.min(1e12, Math.max(0, Math.round(Number(x)))) : 0);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d || 1); };
const plusDays = (key, n) => { const d = toDate(key); d.setDate(d.getDate() + n); return dayKey(d); };
const daysAgo = (n) => plusDays(dayKey(), -n);
const gap = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5); // selisih hari dari a ke b
const isDate = (x) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return false; const d = toDate(x); return dayKey(d) === x; };
const niceDate = (key) => (!key ? "" : key === dayKey() ? "Hari ini" : key === daysAgo(1) ? "Kemarin" : key === daysAgo(-1) ? "Besok" : toDate(key).toLocaleDateString("id-ID", { day: "numeric", month: "short" }));
const nearDate = (key) => niceDate(key).replace(/^(Hari|Kemarin|Besok)/, (x) => x.toLowerCase()); // untuk di tengah kalimat
const longDate = (key) => (key ? toDate(key).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "");
const dayName = (key, style = "short") => toDate(key).toLocaleDateString("id-ID", { weekday: style });
const monthName = (m) => toDate(m + "-01").toLocaleDateString("id-ID", { month: "long", year: "numeric" });
const daysIn = (m) => { const [y, n] = m.split("-").map(Number); return new Date(y, n, 0).getDate(); };
const moveMonth = (m, n) => { const [y, k] = m.split("-").map(Number); return dayKey(new Date(y, k - 1 + n, 1)).slice(0, 7); };
const nowMonth = () => dayKey().slice(0, 7);
const byDate = (k = "tgl") => (a, b) => String(b[k]).localeCompare(String(a[k]));

// "2,5" menjadi 2.5 dan "1.250" menjadi 1250
function num(x) {
  let s = String(x ?? "").replace(/[^\d.,]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? Math.min(1e9, n) : 0;
}
// "15rb", "2,5jt", "25.000". Angka polos di bawah 1.000 dianggap ribuan, kecuali ditulis dengan "Rp".
function money(x) {
  const m = String(x ?? "").trim().toLowerCase().match(/^(rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(ribu|rb|k|juta|jt)?$/);
  if (!m) return 0;
  const plain = /^\d{1,3}([.,]\d{3})+$/.test(m[2]);
  let v = plain ? Number(m[2].replace(/[.,]/g, "")) : parseFloat(m[2].replace(",", "."));
  if (/^(ribu|rb|k)$/.test(m[3])) v *= 1e3; else if (m[3]) v *= 1e6; else if (!m[1] && !plain && v < 1000) v *= 1e3;
  return whole(v);
}
const phone = (x) => { const n = String(x ?? "").replace(/\D/g, ""); return n.startsWith("0") ? "62" + n.slice(1) : n.startsWith("8") ? "62" + n : n; };
const waLink = (no, msg) => `https://wa.me/${phone(no)}?text=${encodeURIComponent(msg)}`;

// 1250000 menjadi "satu juta dua ratus lima puluh ribu"
function terbilang(n) {
  n = whole(n);
  const s = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
  const t = (x) => x < 12 ? s[x] : x < 20 ? t(x - 10) + " belas" : x < 100 ? t(Math.floor(x / 10)) + " puluh " + t(x % 10) : x < 200 ? "seratus " + t(x - 100) : x < 1e3 ? t(Math.floor(x / 100)) + " ratus " + t(x % 100) : x < 2e3 ? "seribu " + t(x - 1e3) : x < 1e6 ? t(Math.floor(x / 1e3)) + " ribu " + t(x % 1e3) : x < 1e9 ? t(Math.floor(x / 1e6)) + " juta " + t(x % 1e6) : x < 1e12 ? t(Math.floor(x / 1e9)) + " miliar " + t(x % 1e9) : t(Math.floor(x / 1e12)) + " triliun " + t(x % 1e12);
  return n ? t(n).replace(/\s+/g, " ").trim() : "nol";
}

/* ---------- Data ---------- */
const byId = (list, id) => list.find((x) => x.id === id);
const put = (list, x) => { const i = list.findIndex((y) => y.id === x.id); if (i < 0) list.unshift(x); else list[i] = { ...list[i], ...x }; return x; };
const drop = (list, id) => { const i = list.findIndex((x) => x.id === id); if (i >= 0) list.splice(i, 1); };
// Skema: "t40" teks, "n" bilangan bulat, "f" pecahan, "d" tanggal, "m" bulan, "b" ya/tidak, "id" pengenal,
// ["a","b"] pilihan, [{...}] daftar, {...} kelompok, {"*": x} kamus. Data dari penyimpanan atau berkas cadangan
// selalu dirapikan dengan skema ini, jadi berkas rusak tidak merusak tampilan.
function tidy(s, x) {
  if (typeof s === "string") {
    if (s === "n") return whole(x);
    if (s === "f") return Number.isFinite(Number(x)) ? Math.min(1e9, Math.max(0, Number(x))) : 0;
    if (s === "d") return isDate(x) ? x : "";
    if (s === "m") return /^\d{4}-(0[1-9]|1[0-2])$/.test(x) ? x : "";
    if (s === "b") return x === true;
    if (s === "id") return /^[a-z0-9]{1,40}$/i.test(x) ? String(x) : uid();
    if (s === "ref") return /^[a-z0-9]{1,40}$/i.test(x) ? String(x) : "";
    return text(x, Number(s.slice(1)) || 80);
  }
  if (Array.isArray(s)) {
    if (typeof s[0] === "string" && s.length > 1) return s.includes(x) ? x : s[0];
    return (Array.isArray(x) ? x : []).slice(0, 20000).filter((y) => y != null && (typeof s[0] === "string" || typeof y === "object")).map((y) => tidy(s[0], y));
  }
  const o = x && typeof x === "object" && !Array.isArray(x) ? x : {};
  if (s["*"]) return Object.fromEntries(Object.entries(o).filter(([k]) => /^[\w-]{1,60}$/.test(k) && k !== "__proto__").map(([k, v]) => [k, tidy(s["*"], v)]));
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, tidy(v, o[k])]));
}

/* ---------- Potongan tampilan ---------- */
const ART = new URL("art/", document.currentScript.src).href;
const art = (name, size = 44) => `<img class="art" src="${ART}${name}.webp" alt="" width="${size}" height="${size}">`;
const chip = (name) => `<span class="chip3d">${art(name, 30)}</span>`;
const initial = (name) => `<span class="chip3d ini">${esc((String(name).match(/[\p{L}\d]/u) || ["?"])[0].toUpperCase())}</span>`;
const act = (name, value, label, cls = "btn") => `<button type="button" class="${cls}" data-a="${name}" data-v="${esc(value)}">${label}</button>`;
const open_ = (name, value, label, cls = "btn") => `<button type="button" class="${cls}" data-s="${name}" data-v="${esc(value)}">${label}</button>`;
const wa = (no, msg, label = "Kirim WhatsApp", cls = "btn wa") => `<a class="${cls}" target="_blank" rel="noopener" href="${esc(waLink(no, msg))}">${I("send")}${label}</a>`;
const emptyBox = (pic, title, info, action = "") => `<div class="empty">${art(pic, 96)}<h3>${title}</h3><p>${info}</p>${action}</div>`;
const head = (title, right = "", sub = "") => `<div class="hello"><h2>${sub ? `<small>${sub}</small>` : ""}${title}</h2><div class="right">${right}</div></div>`;
const add = (sheetName, label, value = "") => open_(sheetName, value, I("plus") + label, "btn s p");
const hero = (label, value, foot = "") => `<div class="hero"><span>${label}</span><strong class="huge">${value}</strong>${foot ? `<div class="herofoot">${foot}</div>` : ""}</div>`;
const tag = (label, tone = "") => `<em class="tag ${tone}">${label}</em>`;
const row = (sheetName, id, left, title, sub, right = "") => `<button type="button" class="line" data-s="${sheetName}" data-v="${esc(id)}">${left}<span class="g"><b>${title}</b>${sub ? `<br><span class="mute">${sub}</span>` : ""}</span>${right ? `<span class="end">${right}</span>` : ""}</button>`;
const info = (label, value) => `<div class="line flat"><span class="g mute">${label}</span><b>${value}</b></div>`;
const rows = (list) => (list.length ? `<div class="card rows">${list.join("")}</div>` : "");
const duo = (a, b) => `<div class="duo">${[a, b].map(([l, v]) => `<div class="card"><span class="mute">${l}</span><b class="mid">${v}</b></div>`).join("")}</div>`;
// Saringan: tombol berjajar yang mengubah U[kunci]
const seg = (key, list) => `<div class="hscroll">${list.map(([v, l]) => `<button type="button" class="seg" data-a="_u" data-v="${key}|${esc(v)}" aria-pressed="${String(U[key]) === String(v)}">${l}</button>`).join("")}</div>`;
const monthNav = (free) => `<div class="month"><button type="button" data-a="_m" data-v="-1" aria-label="Bulan sebelumnya">${I("chevron-left")}</button><b>${monthName(month)}</b><button type="button" data-a="_m" data-v="1" aria-label="Bulan berikutnya" ${!free && month >= nowMonth() ? "disabled" : ""}>${I("chevron-right")}</button></div>`;
const bars = (items) => { const max = Math.max(1, ...items.map((x) => x.value)); return `<div class="week">${items.map((x, i) => `<div class="${i === items.length - 1 ? "now" : ""}"><span>${x.top || ""}</span><i style="height:${Math.max(6, (x.value / max) * 96)}px"></i><span>${esc(x.label)}</span></div>`).join("")}</div>`; };
const week = (fn) => bars([6, 5, 4, 3, 2, 1, 0].map((n) => { const k = daysAgo(n), v = fn(k); return { value: v, label: dayName(k), top: v ? nf(v / 1000, 0) : "" }; }));

/* ---------- Isian ---------- */
const attrs = (o = {}) => `${o.req ? " required" : ""}${o.ph ? ` placeholder="${esc(o.ph)}"` : ""}${o.max ? ` maxlength="${o.max}"` : ""}${o.live ? ` data-live="${o.live}"` : ""}${o.list ? ` list="l_${o.list}"` : ""}`;
const wrap = (label, inner, o = {}) => `<label>${label}${inner}${o.small ? `<small>${o.small}</small>` : ""}</label>`;
const field = {
  text: (name, label, value = "", o = {}) => wrap(label, `<input id="i_${name}" name="${name}" autocomplete="off" value="${esc(value)}"${attrs({ max: 80, ...o })}>${o.options ? `<datalist id="l_${o.list}">${o.options.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>` : ""}`, o),
  long: (name, label, value = "", o = {}) => wrap(label, `<textarea id="i_${name}" name="${name}" rows="${o.rows || 3}"${attrs({ max: 600, ...o })}>${esc(value)}</textarea>`, o),
  money: (name, label, value = 0, o = {}) => wrap(label, `<input id="i_${name}" name="${name}" autocomplete="off" inputmode="text" value="${value ? rp(value) : ""}"${attrs({ ph: "15rb", ...o })}>`, o),
  num: (name, label, value = "", o = {}) => wrap(label, `<input id="i_${name}" name="${name}" autocomplete="off" inputmode="decimal" value="${value || value === 0 && o.zero ? nf(value, 3) : ""}"${attrs(o)}>`, o),
  tel: (name, label, value = "", o = {}) => wrap(label, `<input id="i_${name}" name="${name}" type="tel" autocomplete="off" value="${esc(value)}"${attrs({ ph: "0812…", max: 20, ...o })}>`, o),
  date: (name, label, value = "", o = {}) => wrap(label, `<input id="i_${name}" name="${name}" type="date" value="${esc(value)}"${attrs(o)}>`, o),
  time: (name, label, value = "", o = {}) => wrap(label, `<input id="i_${name}" name="${name}" type="time" value="${esc(value)}"${attrs(o)}>`, o),
  pick: (name, label, list, value, o = {}) => wrap(label, `<select id="i_${name}" name="${name}"${attrs(o)}>${list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`, o),
  // Pilihan besar yang mudah diketuk
  radio: (name, label, list, value) => `<fieldset><legend>${label}</legend><div class="opts">${list.map(([v, l], i) => `<label class="opt"><input type="radio" name="${name}" value="${esc(v)}"${String(v) === String(value) ? " checked" : ""} id="r_${name}${i}"><span>${l}</span></label>`).join("")}</div></fieldset>`,
  check: (name, label, on) => `<label class="check"><input type="checkbox" name="${name}" value="1" ${on ? "checked" : ""}><span class="tick">${I("check")}</span><span>${label}</span></label>`,
  hidden: (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`,
  two: (a, b) => `<div class="duo">${a}${b}</div>`,
};
const form = (action, inner, button = "Simpan", extra = "") => `<form data-f="${action}">${inner}<button class="btn p w">${button}</button></form>${extra}`;
const del = (action, id, label = "Hapus") => act(action, id, I("trash-2") + label, "btn w danger");
const unread = (example = "15rb") => ({ toast: `Nominalnya belum terbaca, misalnya ${example}`, keep: true });

// Catatan pengeluaran usaha, dipakai beberapa alat lewat D.keluar
const KELUAR = {
  skema: [{ id: "id", tgl: "d", nama: "t60", jumlah: "n" }],
  panel: { keluar(id) { const x = byId(D.keluar, id) || {}; return `<h3>${x.id ? "Ubah" : "Catat"} pengeluaran</h3>` + form("keluar", field.hidden("id", x.id || "") + field.text("nama", "Untuk apa?", x.nama, { req: 1, max: 60 }) + field.two(field.money("jumlah", "Jumlah", x.jumlah, { req: 1 }), field.date("tgl", "Tanggal", x.tgl || dayKey(), { req: 1 })), "Simpan", x.id ? del("keluar_hapus", x.id) : ""); } },
  aksi: {
    keluar(f) { const jumlah = money(f.jumlah); if (!jumlah) return unread("50rb"); put(D.keluar, { id: f.id || uid(), nama: text(f.nama, 60), jumlah, tgl: f.tgl || dayKey() }); return { toast: "Pengeluaran dicatat", undo: true }; },
    keluar_hapus(id) { drop(D.keluar, id); return { toast: "Pengeluaran dihapus", undo: true }; },
  },
  daftar: (m) => { const list = D.keluar.filter((x) => x.tgl.startsWith(m)).sort(byDate()); return `<div><div class="h">Pengeluaran<span>${rp(sum(list, (x) => x.jumlah))}</span></div>${rows(list.map((x) => row("keluar", x.id, chip("struk"), esc(x.nama), niceDate(x.tgl), rp(x.jumlah))))}${open_("keluar", "", I("plus") + "Catat pengeluaran", "btn w top8")}</div>`; },
  total: (m) => sum(D.keluar.filter((x) => x.tgl.startsWith(m)), (x) => x.jumlah),
};

/* ---------- Berkas dan cetak ---------- */
const download = (name, body, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const cell = (x) => { if (typeof x === "number") return String(x).replace(".", ","); const s = String(x ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; }; // awalan rumus dinetralkan
const csv = (name, list) => { download(`${name}-${dayKey()}.csv`, "\uFEFF" + list.map((r) => r.map(cell).join(";")).join("\r\n"), "text/csv"); return { toast: "Berkas Excel diunduh", stay: true }; };
// Mencetak hanya isi html. size: "a4" atau "nota" (kertas struk 58 mm)
function printHtml(html, size = "a4") {
  const box = $("cetak"); box.className = size; box.innerHTML = html;
  $("ukuran").textContent = size === "nota" ? "@page{size:58mm auto;margin:3mm}" : "@page{size:A4;margin:16mm}";
  const imgs = [...box.querySelectorAll("img")].map((i) => i.decode().catch(() => {}));
  Promise.all(imgs).then(() => setTimeout(() => print(), 60));
  return { stay: true };
}

/* ---------- Mesin layar ---------- */
let D = null, tab = "", month = nowMonth(), sheet = null, U = {}; // U: pilihan tampilan yang tidak perlu disimpan
let APP = null, VIEW, SHEET, ACT, LIVE, DOCK;

function jalankan(app) {
  APP = app; tab = app.tabs[0][0]; U = { ...app.ui };
  const KEY = `atq-alat-${app.id}-v1`, SCHEMA = { ready: "b", sample: "b", savedAt: "d", start: "d", ...app.skema };
  let before = null, timer, opener = null, installer = null, today = dayKey(), saveFailed = false, justInstalled = false;
  const empty = () => tidy(SCHEMA, app.kosong?.() || {});
  const load = () => {
    let raw = null;
    try { raw = localStorage.getItem(KEY); D = raw ? tidy(SCHEMA, JSON.parse(raw)) : empty(); }
    catch { D = empty(); if (raw) try { localStorage.setItem(KEY + "-rusak", raw); } catch {} } // simpan salinan, jangan langsung tertimpa
  };
  const save = () => {
    if (!D.ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(D)); saveFailed = false; }
    catch { if (!saveFailed) { saveFailed = true; setTimeout(() => toast("Browser tidak bisa menyimpan data. Unduh cadangan lewat Pengaturan."), 60); } }
  };

  /* Pasang aplikasi */
  const UA = navigator.userAgent, APPLE = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), IN_APP = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Threads/i.test(UA);
  const isApp = () => justInstalled || navigator.standalone === true || ["standalone", "fullscreen", "minimal-ui"].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  const installButton = () => (isApp() ? "" : `<button type="button" class="gear" data-a="_install" data-v="" aria-label="Pasang aplikasi ${app.nama}">${I("install")}</button>`);
  const steps = () => {
    if (IN_APP) return ["Halaman ini terbuka di dalam aplikasi lain. Buka di browser dulu supaya bisa dipasang.", ["Ketuk menu titik tiga di pojok layar.", `Pilih “Buka di ${APPLE ? "Safari" : "Chrome"}” atau “Buka di browser”.`, "Ketuk lagi tombol pasang di sana."]];
    if (APPLE) return ["", ["Ketuk tombol Bagikan, kotak dengan panah ke atas. Kalau tidak terlihat, buka menu titik tiga dulu.", "Gulir, lalu pilih “Tambahkan ke Layar Utama”.", "Ketuk “Tambah”, lalu buka dari ikonnya."]];
    if (/Macintosh/.test(UA) && !/Chrome|Firefox/.test(UA)) return ["", ["Buka menu Berkas (File) di Safari.", "Pilih “Tambahkan ke Dock”."]];
    return ["", ["Buka menu browser, biasanya titik tiga di pojok kanan atas.", "Pilih “Instal aplikasi” atau “Tambahkan ke Layar Utama”.", "Buka dari ikonnya."]];
  };
  const cornerButtons = () => `<button type="button" class="gear" data-s="atur" data-v="" aria-label="Pengaturan">${I("settings")}</button>${installButton()}`;
  const file = `${app.id}-cadangan`;
  const stale = () => { const from = D.savedAt || (D.start && gap(D.start, dayKey()) >= 7 ? D.start : ""); return from && !D.sample && gap(from, dayKey()) >= (D.savedAt ? 14 : 7); };

  VIEW = {
    ...app.layar,
    mulai: () => `<div class="welcome"><div class="corner"><a class="gear" href="../" aria-label="Semua alat">${I("chevron-left")}</a>${installButton()}</div>${art(app.gambar, 112)}<h1>${app.nama}</h1><p>${app.kalimat}</p>
      <form data-f="_start">${app.awal?.() || ""}<button class="btn p">Mulai</button></form>
      ${act("_sample", "", "Lihat contohnya dulu", "btn w")}${open_("pulih", "", "Punya cadangan? Pulihkan", "btn w")}
      <p class="mute">Tanpa akun. Data tersimpan di browser ini dan tidak dikirim ke mana pun.</p></div>`,
  };
  SHEET = {
    ...app.panel,
    atur: () => `<h3>Pengaturan</h3>${app.atur?.() || ""}
      <div class="h">Cadangan</div>
      <p class="mute">Data hanya ada di browser ini. Kalau data browser dihapus atau HP hilang, datanya ikut hilang. Data di dua HP tidak bisa disatukan. ${D.savedAt ? `Cadangan terakhir: ${nearDate(D.savedAt)}.` : "Belum pernah dicadangkan."}</p>
      <div class="menu">${act("_backup", "", I("download") + "Unduh cadangan")}${open_("pulih", "", I("upload") + "Pulihkan dari cadangan")}${app.excel ? act("_csv", "", I("table") + "Unduh untuk Excel") : ""}</div>
      <div class="h">Aplikasi</div>
      ${isApp() ? `<p class="mute">${app.nama} sudah terpasang.</p>` : act("_install", "", I("install") + `Pasang ${app.nama} di HP`, "btn p w")}
      <div class="menu"><a class="btn" href="../">${I("grid")}Semua alat</a>${open_("hapus", "", I("trash-2") + "Hapus semua data", "btn danger")}</div>`,
    pulih: () => `<h3>Pulihkan dari cadangan</h3><p class="mute">Pilih berkas ${file} yang pernah diunduh.${D.ready && !D.sample ? " Data yang ada sekarang akan diganti." : ""}</p><label>Berkas cadangan<input id="bf" type="file" accept=".json,application/json" data-file="_restore"></label>`,
    pasang: () => { const [why, list] = steps(); return `<div class="center">${art(app.gambar, 76)}<h3>Pasang ${app.nama}</h3></div>${why ? `<p>${why}</p>` : ""}<ol>${list.map((x) => `<li>${x}</li>`).join("")}</ol>${APPLE && !IN_APP && D.ready && !D.sample ? `<p class="mute">Di iPhone, aplikasi yang dipasang mulai dari kosong. Unduh cadangan dulu, lalu pilih “Pulihkan” di aplikasinya.</p>${act("_backup", "", I("download") + "Unduh cadangan", "btn w")}` : ""}`; },
    hapus: () => `<h3>Hapus semua data?</h3><p>Semua data ${app.nama} akan hilang dari browser ini. Unduh cadangan dulu kalau masih dibutuhkan.</p>${act("_backup", "", I("download") + "Unduh cadangan", "btn w")}${act("_wipe", "", I("trash-2") + "Ya, hapus semua", "btn w danger")}`,
    salin: (value) => `<h3>Salin dari sini</h3><textarea id="cp" rows="9" readonly aria-label="Teks untuk disalin">${esc(value)}</textarea><p class="mute">Browser menolak menyalin otomatis. Tekan lama teksnya, lalu pilih Salin.</p>`,
  };
  LIVE = app.langsung || {}; DOCK = app.dok || {};
  const fresh = (data) => { D = data; tab = app.tabs[0][0]; month = nowMonth(); U = { ...app.ui }; };
  ACT = {
    ...app.aksi,
    _start(f) { fresh(empty()); D.ready = true; D.start = dayKey(); app.mulai?.(f); navigator.storage?.persist?.().catch(() => {}); return { fresh: true, toast: app.siap || "Siap dipakai" }; },
    _sample() { fresh({ ...tidy(SCHEMA, app.contoh()), ready: true, sample: true }); return { fresh: true }; },
    _own() { localStorage.removeItem(KEY); fresh(empty()); return { fresh: true }; },
    _u(v) { const [k, x] = [v.slice(0, v.indexOf("|")), v.slice(v.indexOf("|") + 1)]; U[k] = x; return { stay: true }; },
    _m(v) { month = moveMonth(month, Number(v)); return { fresh: true }; },
    _backup() { D.savedAt = dayKey(); download(`${file}-${dayKey()}.json`, JSON.stringify({ app: "atq-alat-" + app.id, ...D }), "application/json"); return { toast: "Cadangan diunduh. Simpan di tempat aman", stay: true }; },
    _csv: () => app.excel(),
    async _restore(f) {
      let raw; try { raw = JSON.parse(await f.text()); } catch {}
      if (raw?.app !== "atq-alat-" + app.id) return { toast: `Ini bukan berkas cadangan ${app.nama}`, keep: true };
      fresh({ ...tidy(SCHEMA, raw), ready: true }); return { fresh: true, toast: "Cadangan dipulihkan", undo: true };
    },
    _wipe() { localStorage.removeItem(KEY); fresh(empty()); return { fresh: true, toast: "Semua data dihapus", undo: true }; },
    async _install() { if (!installer) return { keep: true, sheet: "pasang" }; const p = installer; installer = null; await p.prompt(); if ((await p.userChoice)?.outcome === "accepted") justInstalled = true; },
  };

  const place = () => $("toast").classList.toggle("low", !sheet);
  function toast(message, undo) {
    $("toast").innerHTML = `<span>${esc(message)}</span>${undo ? `<button type="button" id="undo">Urungkan</button>` : ""}`; place();
    $("app").style.setProperty("--low", $("app").clientHeight - $("dock").offsetTop + 10 + "px");
    $("toast").classList.add("on"); clearTimeout(timer); timer = setTimeout(() => $("toast").classList.remove("on"), undo ? 5000 : 2800);
  }
  const keyOf = (el) => el?.id ? "#" + CSS.escape(el.id) : el?.dataset?.a ? `[data-a="${el.dataset.a}"][data-v="${CSS.escape(el.dataset.v)}"]` : el?.dataset?.s ? `[data-s="${el.dataset.s}"][data-v="${CSS.escape(el.dataset.v)}"]` : null;
  function render(isFresh) {
    const screen = $("screen"), y = screen.scrollTop, focus = $("app").contains(document.activeElement) ? keyOf(document.activeElement) : null, sides = [...screen.querySelectorAll(".hscroll")].map((x) => x.scrollLeft);
    const notice = !D.ready ? "" : D.sample ? `<div class="sample"><span>Ini data contoh.</span>${act("_own", "", "Mulai punyaku", "btn s dark")}</div>` : stale() && tab === app.tabs[0][0] ? `<div class="sample"><span>${D.savedAt ? "Cadangan terakhir sudah lebih dari dua minggu." : "Datamu belum pernah dicadangkan."}</span>${act("_backup", "", "Cadangkan", "btn s dark")}</div>` : "";
    screen.innerHTML = VIEW[D.ready ? tab : "mulai"]();
    if (notice) (screen.querySelector(".hello") || screen.firstElementChild).insertAdjacentHTML("afterend", notice);
    if (D.ready) screen.querySelector(".hello .right")?.insertAdjacentHTML("beforeend", tab === app.tabs[0][0] ? cornerButtons() : "");
    screen.classList.toggle("in", !!isFresh); screen.scrollTop = isFresh ? 0 : y;
    if (!isFresh) screen.querySelectorAll(".hscroll").forEach((x, i) => { x.scrollLeft = sides[i] || 0; });
    $("dock").innerHTML = D.ready ? DOCK[tab]?.() || "" : "";
    $("tabs").hidden = !D.ready;
    $("tabs").innerHTML = app.tabs.map(([id, name, icon]) => `<button type="button" data-tab="${id}" aria-current="${id === tab}">${I(icon)}${name}</button>`).join("");
    if (sheet) $("sheetBody").innerHTML = SHEET[sheet[0]](sheet[1]);
    if (focus && !isFresh) (sheet ? $("sheetBody") : $("app")).querySelector(focus)?.focus({ preventScroll: true });
    save(); app.setelah?.();
  }
  const freeze = (on) => { for (const id of ["screen", "dock", "tabs"]) $(id).inert = on; };
  function showSheet(name, value) {
    if (!sheet) opener = keyOf(document.activeElement);
    const body = SHEET[name](value); if (!body) return hideSheet();
    sheet = [name, value]; place(); $("sheetBody").innerHTML = body; $("veil").hidden = false;
    $("sheet").classList.remove("in"); void $("sheet").offsetWidth; $("sheet").classList.add("in"); $("sheet").scrollTop = 0;
    $("sheet").setAttribute("aria-label", $("sheetBody").querySelector("h3")?.textContent || "Detail");
    freeze(true); $("closeSheet").focus({ preventScroll: true }); app.setelah?.();
  }
  function hideSheet() {
    if (!sheet) return;
    sheet = null; place(); $("veil").hidden = true; freeze(false);
    if (opener) $("app").querySelector(opener)?.focus({ preventScroll: true });
  }
  async function run(name, value) {
    const state = JSON.stringify(D), res = (await ACT[name](value)) || {};
    if (res.copy) { try { await navigator.clipboard.writeText(res.copy); toast(res.toast || "Tersalin, tinggal tempel"); } catch { showSheet("salin", res.copy); $("cp").select(); } if (JSON.stringify(D) !== state) save(); return; }
    if (res.undo) before = state; else if (JSON.stringify(D) !== state) { before = null; $("toast").classList.remove("on"); }
    if (!res.keep) { if (!res.stay && !res.sheet) hideSheet(); if (res.sheet) sheet = null; render(res.fresh); }
    if (res.sheet) showSheet(res.sheet, res.value ?? "");
    if (res.toast) toast(res.toast, res.undo);
  }

  $("closeSheet").innerHTML = I("x");
  document.title ||= app.nama;
  $("app").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-a],[data-s],#closeSheet,#undo");
    if (!t) { if (e.target === $("veil")) hideSheet(); return; }
    if (t.id === "closeSheet") return hideSheet();
    if (t.id === "undo") { if (before) { D = JSON.parse(before); before = null; if (!D.ready) localStorage.removeItem(KEY); hideSheet(); render(!D.ready); } $("toast").classList.remove("on"); return; }
    if (t.dataset.tab) { tab = t.dataset.tab; month = nowMonth(); $("toast").classList.remove("on"); render(true); $("tabs").querySelector("[aria-current=true]").focus({ preventScroll: true }); return; }
    if (t.dataset.s) return showSheet(t.dataset.s, t.dataset.v);
    run(t.dataset.a, t.dataset.v);
  });
  $("app").addEventListener("submit", (e) => { e.preventDefault(); const data = new FormData(e.target), f = Object.fromEntries(data); f._all = (k) => data.getAll(k); if (e.submitter?.name) f[e.submitter.name] = e.submitter.value; run(e.target.dataset.f, f); });
  $("app").addEventListener("input", (e) => { const k = e.target.dataset.live; if (k && $(k)) $(k).innerHTML = LIVE[k](e.target.value, e.target.form && Object.fromEntries(new FormData(e.target.form))); });
  $("app").addEventListener("change", (e) => { if (e.target.dataset.file && e.target.files[0]) run(e.target.dataset.file, e.target.files[0]); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") hideSheet(); });
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installer = e; });
  addEventListener("appinstalled", () => { installer = null; justInstalled = true; render(false); });
  // Dibuka di dua tab, atau ganti hari saat masih terbuka
  addEventListener("storage", (e) => { if (e.key === KEY) { before = null; hideSheet(); load(); render(false); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && today !== dayKey()) { today = dayKey(); month = nowMonth(); if (!sheet) render(false); } });

  /* Scroll dan papan ketik di HP: halamannya tidak pernah bergeser, yang bergulir hanya isi layar, panel, dan deretan kartu. */
  let tallest = 0, wide = 0, touch = null;
  function fit() {
    const v = window.visualViewport, box = $("app"), h = v ? v.height : innerHeight;
    if (touch || (v && v.scale > 1.01)) return; // jari masih menempel, atau layar sedang diperbesar
    if (innerWidth !== wide) { wide = innerWidth; tallest = 0; }
    tallest = Math.max(tallest, h, innerHeight);
    const typing = h < tallest * .75 && !!document.activeElement?.matches("input,textarea");
    box.classList.toggle("typing", typing);
    box.style.height = typing ? h + "px" : ""; box.style.top = typing && v ? v.offsetTop + "px" : "";
    if (!typing && (scrollX || scrollY)) scrollTo(0, 0);
  }
  const canMove = (from, dx, dy) => {
    const flat = Math.abs(dx) > Math.abs(dy);
    for (let el = from; el && el !== $("app"); el = el.parentElement) {
      const style = getComputedStyle(el), room = flat ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight, at = flat ? el.scrollLeft : el.scrollTop, d = flat ? dx : dy;
      if (room > 1 && /auto|scroll/.test(flat ? style.overflowX : style.overflowY)) return d > 0 ? at > 0 : at < room - 1;
      if (el.matches("input:not([type=file]),textarea") && flat) return true; // menggeser kursor
    }
    return false;
  };
  addEventListener("touchstart", (e) => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, ok: null } : { ok: true }; }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (!touch || touch.ok || e.touches.length > 1) return;
    const dx = e.touches[0].clientX - touch.x, dy = e.touches[0].clientY - touch.y;
    if (touch.ok === null && (dx || dy)) touch.ok = canMove(e.target, dx, dy); // diputuskan sekali di awal gerakan
    if (!touch.ok && e.cancelable) e.preventDefault();
  }, { passive: false });
  for (const name of ["touchend", "touchcancel"]) addEventListener(name, (e) => { if (!e.touches.length) { touch = null; setTimeout(fit, 60); } }, { passive: true });
  for (const [target, name] of [[window, "resize"], [window, "orientationchange"], [window, "scroll"], [window.visualViewport, "resize"], [window.visualViewport, "scroll"]]) target?.addEventListener(name, fit);
  for (const name of ["focusin", "focusout"]) addEventListener(name, () => setTimeout(fit, 120));
  fit();

  load(); render(true);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("../sw.js").catch(() => {});
}
