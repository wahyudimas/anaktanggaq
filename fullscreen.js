/* Tombol layar penuh untuk semua halaman Anak Tangga Q.
   Pasang dengan <script src="/fullscreen.js" defer></script>.
   Android, tablet dan laptop: Fullscreen API. iPhone/iPad (tidak mendukung):
   panduan "Tambahkan ke Layar Utama" supaya tampil penuh seperti aplikasi.
   Halaman yang sudah punya tombol sendiri bisa menambah class "no-atq-fs" di <body>. */
(function () {
  "use strict";
  if (window.__atqFs) return;
  window.__atqFs = true;
  var d = document, de = d.documentElement;
  var appMode = function () { return (window.matchMedia && matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches) || navigator.standalone === true; };
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var req = de.requestFullscreen || de.webkitRequestFullscreen;
  var fsEl = function () { return d.fullscreenElement || d.webkitFullscreenElement; };

  var css = ".atq-fs{position:fixed;right:.8rem;bottom:.8rem;z-index:70;width:3.1rem;height:3.1rem;border-radius:50%;border:3px solid #17254A;background:#FFC94A;color:#17254A;font:800 1.35rem/1 system-ui,sans-serif;box-shadow:3px 3px 0 #17254A;cursor:pointer;display:grid;place-items:center;padding:0;-webkit-tap-highlight-color:transparent;transition:transform .15s,opacity .2s}" +
    ".atq-fs.redup{opacity:.4;transform:scale(.78);transform-origin:100% 100%}.atq-fs.redup:hover,.atq-fs.redup:focus-visible{opacity:1}" +
    ".atq-fs:hover{transform:translate(-1px,-1px)}.atq-fs:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #17254A}" +
    "@media (max-width:760px){body:has(.sticky-cta:not(.hide)) .atq-fs{bottom:5.2rem}}" +
    "body.no-atq-fs .atq-fs,body:has(.bar .fsbtn) .atq-fs{display:none}" +
    "@media print{.atq-fs,.atq-fs-help{display:none!important}}" +
    ".atq-fs-help{position:fixed;inset:0;z-index:99;background:rgba(23,37,74,.75);display:grid;place-items:center;padding:18px}" +
    ".atq-fs-help>div{background:#fff;color:#17254A;border:4px solid #17254A;border-radius:24px;padding:18px 20px;max-width:420px;box-shadow:0 6px 0 #17254A;font:400 1rem/1.5 system-ui,sans-serif}" +
    ".atq-fs-help b{font-size:1.3rem}.atq-fs-help ol{padding-left:20px;margin:8px 0}.atq-fs-help button{margin-top:6px;border:3px solid #17254A;border-radius:999px;background:#FFC94A;font:800 1rem system-ui,sans-serif;padding:.6rem 1.2rem;cursor:pointer}";

  function help() {
    var steps = ios
      ? ["Ketuk tombol Bagikan (kotak dengan panah ke atas) di Safari.", "Pilih \"Tambahkan ke Layar Utama\".", "Buka dari ikon di layar utama. Halaman tampil penuh tanpa kolom alamat."]
      : ["Buka menu browser (titik tiga).", "Pilih \"Tambahkan ke layar utama\" atau \"Instal aplikasi\".", "Buka dari ikon di layar utama."];
    var box = d.createElement("div");
    box.className = "atq-fs-help";
    box.innerHTML = "<div><b>⛶ Layar penuh</b><p>Browser ini belum bisa layar penuh langsung. Supaya tampil penuh seperti aplikasi:</p><ol>" +
      steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol><button type=\"button\">Mengerti</button></div>";
    box.addEventListener("click", function (e) { if (e.target === box || e.target.tagName === "BUTTON") box.remove(); });
    d.body.appendChild(box);
  }
  function toggle() {
    if (fsEl()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    if (req && !ios) {
      try { var p = req.call(de, { navigationUI: "hide" }); if (p && p.catch) p.catch(help); } catch (e) { help(); }
      return;
    }
    help();
  }
  window.atqFullscreen = toggle;

  function init() {
    if (appMode()) return; // sudah dibuka dari layar utama: sudah penuh
    var st = d.createElement("style"); st.textContent = css; d.head.appendChild(st);
    var b = d.createElement("button");
    b.type = "button"; b.className = "atq-fs";
    var label = function () { var on = !!fsEl(); b.textContent = on ? "↙" : "⛶"; b.title = on ? "Keluar layar penuh" : "Layar penuh"; b.setAttribute("aria-label", b.title); };
    label();
    b.addEventListener("click", toggle);
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) { d.addEventListener(ev, label); });
    d.body.appendChild(b);
    // meredup saat halaman digulir supaya tidak menutupi isi; kembali terang di bagian atas
    var redup = function () { b.classList.toggle("redup", (window.scrollY || de.scrollTop) > 120); };
    window.addEventListener("scroll", redup, { passive: true }); redup();
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", init); else init();
})();
