// Alat bersama Dompet: ikon, format rupiah, serta pembaca nominal dan tanggal.
// Ikon Lucide (lisensi ISC). Gambar di art/: Fluent Emoji dari Microsoft (lisensi MIT).
const ICONS = {
  "mail": '<rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />',
  "target": '<circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" />',
  "chart-column": '<path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" />',
  "settings": '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" />',
  "receipt": '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 17.5v-11" />',
  "plus": '<path d="M5 12h14" /><path d="M12 5v14" />',
  "x": '<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
  "trash-2": '<path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" />',
  "copy": '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  "pencil": '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />',
  "house": '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />',
  "arrow-up": '<path d="m5 12 7-7 7 7" /><path d="M12 19V5" />',
  "chevron-right": '<path d="m9 18 6-6-6-6" />',
  "download": '<path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />',
  "upload": '<path d="M12 3v12" /><path d="m17 8-5-5-5 5" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />',
  "maximize": '<path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" />',
  "minimize": '<path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" />',
  "chevron-left": '<path d="m15 18-6-6 6-6" />',
};
const I = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rp = (n) => (Math.round(n) < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID");
const short = (n) => n >= 1e6 ? (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt" : Math.round(n / 1000) + " rb";
const sum = (list, fn) => list.reduce((total, x) => total + fn(x), 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); };
const toDate = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
const niceDate = (key) => key === dayKey() ? "Hari ini" : key === daysAgo(1) ? "Kemarin" : toDate(key).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const dayName = (key, style = "short") => toDate(key).toLocaleDateString("id-ID", { weekday: style });

// Membaca nominal: "15rb", "2,5jt", "25.000", atau "15" (dianggap ribuan)
function readAmount(text) {
  const found = [...text.matchAll(/(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(ribu|rb|k|juta|jt)?(?![a-z0-9])/gi)];
  if (!found.length) return null;
  const parsed = found.map((m) => {
    const unit = (m[2] || "").toLowerCase();
    const plain = /^\d{1,3}([.,]\d{3})+$/.test(m[1]);
    let value = plain ? Number(m[1].replace(/[.,]/g, "")) : parseFloat(m[1].replace(",", "."));
    if (/^(rb|ribu|k)$/.test(unit)) value *= 1000;
    else if (unit) value *= 1e6;
    else if (value < 1000) value *= 1000;
    return { value: Math.round(value), unit, raw: m[0] };
  });
  const withUnit = parsed.filter((p) => p.unit);
  return (withUnit.length ? withUnit : parsed).reduce((a, b) => (b.value > a.value ? b : a));
}
const money = (text) => readAmount(String(text || ""))?.value || 0;

const last7 = () => [6, 5, 4, 3, 2, 1, 0].map(daysAgo);


// Membaca keterangan waktu: kemarin, 2 hari lalu, tgl 12, senin
const WEEK = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
function readDate(text) {
  let date = dayKey(), m;
  const cut = (re, fn) => { const hit = text.match(re); if (!hit) return false; date = fn(hit); text = text.replace(hit[0], " "); return true; };
  cut(/\bkemarin (?:lusa|dulu)\b/i, () => daysAgo(2)) || cut(/\b(\d{1,2}) hari (?:yang )?lalu\b/i, (h) => daysAgo(Number(h[1]))) || cut(/\b(?:kemarin|semalam)\b/i, () => daysAgo(1))
    || cut(/\b(?:tgl|tanggal) (\d{1,2})\b/i, (h) => { const d = new Date(), n = Number(h[1]); if (n > d.getDate()) d.setMonth(d.getMonth() - 1, 1); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.max(1, Math.min(n, last))); return dayKey(d); })
    || cut(/\b(?:hari )?(senin|selasa|rabu|kamis|jumat|sabtu)\b(?: lalu)?/i, (h) => daysAgo((new Date().getDay() - WEEK.indexOf(h[1].toLowerCase()) + 7) % 7));
  text = text.replace(/\b(?:hari ini|barusan|tadi(?: pagi| siang| sore| malam)?)\b/gi, " ");
  return { date, text };
}
const softDate = (key) => niceDate(key).replace(/^(Hari|Kemarin)/, (w) => w.toLowerCase());
