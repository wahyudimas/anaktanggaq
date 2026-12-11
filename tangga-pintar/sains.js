/* Lab Sains Kiko: Fisika, Kimia, Biologi, Astronomi, Bumi dan Cuaca.
   Permainan pendek bersuara untuk anak yang belum bisa membaca. Semua jenis permainan
   memakai data: sort (pilah ke kotak), order (urutkan), find (tunjuk yang benar),
   mix (campur warna), state (panaskan/dinginkan), grow (rawat tanaman). */
(function (root) {
  const PIC = (k) => "img/sc/" + k + ".webp";
  // ikon: kalau gambar Google Flow ada, pakai gambar; kalau belum, pakai emoji
  function icon(it, cls = "scic") {
    const box = h("span", { class: cls });
    if (it.p) { const im = h("img", { src: PIC(it.p), alt: "", draggable: "false" }); im.onerror = () => { im.remove(); box.textContent = it.ic || "❓"; }; box.append(im); }
    else box.textContent = it.ic || "❓";
    return box;
  }

  const ROOMS = [
    { id: "fis", nm: "Fisika", ic: "🧲", p: "r_fis", col: "#3B82F6", say: "Di ruang Fisika, kita belajar gerak, magnet, dan bunyi." },
    { id: "kim", nm: "Kimia", ic: "🧪", p: "r_kim", col: "#A855F7", say: "Di ruang Kimia, kita mencampur, mencairkan, dan melarutkan." },
    { id: "bio", nm: "Biologi", ic: "🌱", p: "r_bio", col: "#22A55B", say: "Di ruang Biologi, kita belajar tentang hewan, tumbuhan, dan tubuh kita." },
    { id: "ast", nm: "Astronomi", ic: "🪐", p: "r_ast", col: "#4F46E5", say: "Di ruang Astronomi, kita menjelajah matahari, bulan, dan planet." },
    { id: "bum", nm: "Bumi dan Cuaca", ic: "🌦️", p: "r_bum", col: "#0EA5E9", say: "Di ruang Bumi dan Cuaca, kita belajar hujan, awan, dan pelangi." },
  ];

  const I = (nm, ic, p) => ({ nm, ic, p });
  const GAMES = [
    /* ---------- FISIKA ---------- */
    { id: "fis_lab", room: "fis", nm: "Lab Gerak", ic: "🍎", p: "o_apel", type: "link", say: "Atur papan, trampolin, dan kipas di Lab Gerak." },
    { id: "fis_mag", room: "fis", nm: "Magnet", ic: "🧲", p: "b_magnet", type: "sort",
      intro: "Magnet suka menarik benda dari besi. Mana yang ditarik magnet?",
      bins: [I("Ditarik magnet", "🧲", "b_magnet"), I("Tidak ditarik", "🚫", "b_tidak")],
      items: [[I("paku", "📌", "o_paku"), 0], [I("daun", "🍃", "o_daun"), 1], [I("klip kertas", "📎", "o_klip"), 0], [I("pensil kayu", "✏️", "o_pensil"), 1], [I("kunci", "🔑", "o_kunci"), 0], [I("bola karet", "⚽", "o_bola"), 1]],
      why: "Magnet menarik benda dari besi, seperti paku, klip, dan kunci." },
    { id: "fis_bunyi", room: "fis", nm: "Keras atau Pelan", ic: "🔊", p: "o_drum", type: "sort",
      intro: "Ada bunyi yang keras, ada yang pelan. Pilah, yuk!",
      bins: [I("Bunyi keras", "🔊", "b_keras"), I("Bunyi pelan", "🔈", "b_pelan")],
      items: [[I("drum", "🥁", "o_drum"), 0], [I("bisikan", "🤫", "o_bisik"), 1], [I("petir", "⚡", "o_petir"), 0], [I("kucing tidur", "🐈", "o_kucingtidur"), 1], [I("terompet", "🎺", "o_terompet"), 0], [I("daun jatuh", "🍂", "o_daunjatuh"), 1]],
      why: "Bunyi keras bisa mengagetkan. Bunyi pelan terdengar lembut." },
    { id: "fis_berat", room: "fis", nm: "Mana Lebih Berat", ic: "⚖️", p: "o_gajah", type: "find",
      intro: "Jungkat-jungkit turun ke sisi yang lebih berat. Mana yang lebih berat?",
      rounds: [["gajah", [I("gajah", "🐘", "o_gajah"), I("semut", "🐜", "o_semut")]], ["semangka", [I("anggur", "🍇", "o_anggur"), I("semangka", "🍉", "o_semangka")]], ["batu besar", [I("bulu", "🪶", "o_bulu"), I("batu besar", "🪨", "o_batu")]], ["truk", [I("truk", "🚚", "o_truk"), I("sepeda", "🚲", "o_sepeda")]]],
      why: "Benda yang lebih berat membuat jungkat-jungkit turun." },
    { id: "fis_gerak", room: "fis", nm: "Dorong dan Tarik", ic: "🛒", p: "o_troli", type: "sort",
      intro: "Ada yang kita dorong, ada yang kita tarik. Pilah, yuk!",
      bins: [I("Didorong", "👐", "b_dorong"), I("Ditarik", "🪢", "b_tarik")],
      items: [[I("kereta belanja", "🛒", "o_troli"), 0], [I("layang-layang", "🪁", "o_layang"), 1], [I("ayunan", "🛝", "o_ayunan"), 0], [I("pintu laci", "🗄️", "o_laci"), 1], [I("bola", "⚽", "o_bola"), 0], [I("tali timba", "🪣", "o_timba"), 1]],
      why: "Mendorong membuat benda menjauh. Menarik membuat benda mendekat." },

    /* ---------- KIMIA ---------- */
    { id: "kim_warna", room: "kim", nm: "Campur Warna", ic: "🎨", p: "r_kim", type: "mix",
      intro: "Campur dua warna cat, lalu lihat warna baru yang muncul!",
      targets: [["oranye", "#FF8A1F", ["merah", "kuning"]], ["hijau", "#2DB84C", ["kuning", "biru"]], ["ungu", "#8B3FD9", ["merah", "biru"]], ["merah muda", "#FF8FB8", ["merah", "putih"]]],
      why: "Dua warna yang dicampur bisa menjadi warna baru." },
    { id: "kim_es", room: "kim", nm: "Es, Air, Uap", ic: "🧊", p: "o_es", type: "state",
      intro: "Kalau dipanaskan, es mencair jadi air. Air yang dipanaskan jadi uap. Kalau didinginkan, kembali lagi.",
      why: "Air bisa padat seperti es, cair seperti air, dan berupa gas seperti uap." },
    { id: "kim_apung", room: "kim", nm: "Mengapung atau Tenggelam", ic: "🛁", p: "o_bebek", type: "sort",
      intro: "Masukkan ke dalam air. Mengapung atau tenggelam?",
      bins: [I("Mengapung", "🛟", "b_apung"), I("Tenggelam", "⚓", "b_tenggelam")],
      items: [[I("bebek karet", "🐤", "o_bebek"), 0], [I("batu", "🪨", "o_batu"), 1], [I("daun", "🍃", "o_daun"), 0], [I("kunci", "🔑", "o_kunci"), 1], [I("kapal kertas", "⛵", "o_kapal"), 0], [I("koin", "🪙", "o_koin"), 1]],
      why: "Benda ringan seperti daun mengapung. Benda berat dan padat seperti batu tenggelam." },
    { id: "kim_larut", room: "kim", nm: "Larut atau Tidak", ic: "🥛", p: "b_larut", type: "sort",
      intro: "Aduk di dalam air. Mana yang hilang larut, mana yang tetap kelihatan?",
      bins: [I("Larut", "🥤", "b_larut"), I("Tidak larut", "🫙", "b_tidaklarut")],
      items: [[I("gula", "🍬", "o_gula"), 0], [I("pasir", "🏖️", "o_pasir"), 1], [I("garam", "🧂", "o_garam"), 0], [I("kerikil", "🪨", "o_kerikil"), 1], [I("sirup", "🍯", "o_sirup"), 0], [I("kelereng", "🔮", "o_kelereng"), 1]],
      why: "Gula dan garam larut di air. Pasir dan kerikil tidak larut." },
    { id: "kim_wujud", room: "kim", nm: "Padat, Cair, Gas", ic: "🫧", p: "b_gas", type: "sort",
      intro: "Benda ada yang padat, ada yang cair, ada yang berupa gas. Pilah, yuk!",
      bins: [I("Padat", "🧱", "b_padat"), I("Cair", "💧", "b_cair"), I("Gas", "💨", "b_gas")],
      items: [[I("batu bata", "🧱", "o_bata"), 0], [I("susu", "🥛", "o_susu"), 1], [I("asap", "💨", "o_asap"), 2], [I("apel", "🍎", "o_apel"), 0], [I("jus", "🧃", "o_jus"), 1], [I("udara di balon", "🎈", "o_balon"), 2]],
      why: "Benda padat punya bentuk tetap. Benda cair bisa dituang. Gas seperti udara tidak terlihat." },

    /* ---------- BIOLOGI ---------- */
    { id: "bio_kupu", room: "bio", nm: "Siklus Kupu-kupu", ic: "🦋", p: "o_kupu", type: "order",
      intro: "Kupu-kupu tumbuh dalam empat tahap. Urutkan, yuk!",
      steps: [I("telur", "🥚", "o_telurkupu"), I("ulat", "🐛", "o_ulat"), I("kepompong", "🫘", "o_kepompong"), I("kupu-kupu", "🦋", "o_kupu")],
      why: "Telur menetas jadi ulat, ulat jadi kepompong, lalu keluar kupu-kupu yang cantik." },
    { id: "bio_tanam", room: "bio", nm: "Rawat Tanaman", ic: "🌻", p: "o_bunga2", type: "grow",
      intro: "Biji butuh air dan sinar matahari supaya tumbuh. Beri yang tepat!",
      why: "Tanaman butuh air, sinar matahari, dan tanah supaya tumbuh besar." },
    { id: "bio_katak", room: "bio", nm: "Siklus Katak", ic: "🐸", p: "o_katak", type: "order",
      intro: "Katak juga tumbuh bertahap. Urutkan dari telur sampai katak!",
      steps: [I("telur katak", "🫧", "o_telurkatak"), I("berudu", "🐟", "o_berudu"), I("berudu berkaki", "🦎", "o_berudukaki"), I("katak", "🐸", "o_katak")],
      why: "Telur katak menetas jadi berudu. Berudu tumbuh kaki, lalu menjadi katak." },
    { id: "bio_rumah", room: "bio", nm: "Rumah Hewan", ic: "🏡", p: "o_paus", type: "sort",
      intro: "Setiap hewan punya rumah. Di air, di darat, atau di udara?",
      bins: [I("Air", "🌊", "b_air"), I("Darat", "🌳", "b_darat"), I("Udara", "☁️", "b_udara")],
      items: [[I("ikan", "🐟", "o_ikan"), 0], [I("singa", "🦁", "o_singa"), 1], [I("burung", "🐦", "o_burung"), 2], [I("paus", "🐳", "o_paus"), 0], [I("kelinci", "🐰", "o_kelinci"), 1], [I("kupu-kupu", "🦋", "o_kupu"), 2]],
      why: "Ikan hidup di air, singa di darat, dan burung terbang di udara." },
    { id: "bio_makan", room: "bio", nm: "Makanan Sehat", ic: "🥦", p: "o_brokoli", type: "sort",
      intro: "Makanan sehat bikin badan kuat. Mana yang sehat, mana yang dikurangi?",
      bins: [I("Sehat", "💪", "b_sehat"), I("Dikurangi", "✋", "b_kurangi")],
      items: [[I("brokoli", "🥦", "o_brokoli"), 0], [I("permen", "🍭", "o_permen"), 1], [I("pisang", "🍌", "o_pisang"), 0], [I("minuman bersoda", "🥤", "o_soda"), 1], [I("ikan", "🐟", "o_ikanmakan"), 0], [I("kentang goreng", "🍟", "o_kentang"), 1]],
      why: "Sayur, buah, dan ikan membuat badan sehat. Permen dan soda boleh sedikit saja." },
    { id: "bio_indra", room: "bio", nm: "Lima Indra", ic: "👀", p: "o_mata", type: "find",
      intro: "Kita punya lima indra. Tunjuk yang Kiko tanyakan!",
      rounds: [["mata", [I("mata", "👀", "o_mata"), I("telinga", "👂", "o_telinga"), I("hidung", "👃", "o_hidung")], "Untuk melihat, kita pakai apa?"], ["telinga", [I("lidah", "👅", "o_lidah"), I("telinga", "👂", "o_telinga"), I("tangan", "✋", "o_tangan")], "Untuk mendengar, kita pakai apa?"], ["hidung", [I("hidung", "👃", "o_hidung"), I("mata", "👀", "o_mata"), I("lidah", "👅", "o_lidah")], "Untuk mencium bau, kita pakai apa?"], ["lidah", [I("telinga", "👂", "o_telinga"), I("tangan", "✋", "o_tangan"), I("lidah", "👅", "o_lidah")], "Untuk merasakan makanan, kita pakai apa?"], ["tangan", [I("tangan", "✋", "o_tangan"), I("hidung", "👃", "o_hidung"), I("mata", "👀", "o_mata")], "Untuk meraba, kita pakai apa?"]],
      why: "Mata melihat, telinga mendengar, hidung mencium, lidah merasa, dan kulit meraba." },
    { id: "bio_hidup", room: "bio", nm: "Hidup atau Tidak", ic: "🌿", p: "o_pohon", type: "sort",
      intro: "Makhluk hidup bisa tumbuh, makan, dan bernapas. Pilah, yuk!",
      bins: [I("Makhluk hidup", "💚", "b_hidup"), I("Benda mati", "🪨", "b_mati")],
      items: [[I("kucing", "🐱", "o_kucing"), 0], [I("batu", "🪨", "o_batu"), 1], [I("pohon", "🌳", "o_pohon"), 0], [I("mobil mainan", "🚗", "o_mobil"), 1], [I("bunga", "🌷", "o_bunga"), 0], [I("kursi", "🪑", "o_kursi"), 1]],
      why: "Kucing, pohon, dan bunga adalah makhluk hidup. Batu dan kursi adalah benda mati." },

    /* ---------- ASTRONOMI ---------- */
    { id: "ast_planet", room: "ast", nm: "Kenal Planet", ic: "🪐", p: "o_saturnus", type: "find",
      intro: "Ayo kenalan dengan planet-planet. Tunjuk yang Kiko sebut!",
      rounds: [["Bumi", [I("Bumi", "🌍", "o_bumi"), I("Saturnus", "🪐", "o_saturnus"), I("Mars", "🔴", "o_mars")], "Mana planet Bumi, rumah kita?"], ["Saturnus", [I("Mars", "🔴", "o_mars"), I("Saturnus", "🪐", "o_saturnus"), I("Bumi", "🌍", "o_bumi")], "Mana Saturnus, planet bercincin?"], ["Mars", [I("Mars", "🔴", "o_mars"), I("Jupiter", "🟠", "o_jupiter"), I("Bumi", "🌍", "o_bumi")], "Mana Mars, planet merah?"], ["Jupiter", [I("Saturnus", "🪐", "o_saturnus"), I("Bumi", "🌍", "o_bumi"), I("Jupiter", "🟠", "o_jupiter")], "Mana Jupiter, planet paling besar?"]],
      why: "Bumi rumah kita. Mars berwarna merah. Saturnus punya cincin. Jupiter paling besar." },
    { id: "ast_urut", room: "ast", nm: "Dekat Matahari", ic: "☀️", p: "o_matahari", type: "order",
      intro: "Urutkan planet dari yang paling dekat dengan Matahari!",
      steps: [I("Merkurius", "⚫", "o_merkurius"), I("Venus", "🟡", "o_venus"), I("Bumi", "🌍", "o_bumi"), I("Mars", "🔴", "o_mars")],
      why: "Dari Matahari: Merkurius, Venus, Bumi, lalu Mars." },
    { id: "ast_bulan", room: "ast", nm: "Bentuk Bulan", ic: "🌙", p: "o_purnama", type: "order",
      intro: "Bulan seperti berubah bentuk. Urutkan dari bulan sabit sampai bulan purnama!",
      steps: [I("bulan sabit", "🌒", "o_sabit"), I("bulan separuh", "🌓", "o_separuh"), I("hampir penuh", "🌔", "o_cembung"), I("bulan purnama", "🌕", "o_purnama")],
      why: "Bulan terlihat berubah dari sabit, separuh, sampai purnama yang bulat penuh." },
    { id: "ast_siang", room: "ast", nm: "Siang atau Malam", ic: "🌗", p: "b_siang", type: "sort",
      intro: "Bumi berputar. Bagian yang menghadap Matahari siang, yang membelakangi malam. Pilah, yuk!",
      bins: [I("Siang", "☀️", "b_siang"), I("Malam", "🌙", "b_malam")],
      items: [[I("matahari", "☀️", "o_matahari"), 0], [I("bintang", "⭐", "o_bintang"), 1], [I("ayam berkokok", "🐓", "o_ayam"), 0], [I("burung hantu", "🦉", "o_burunghantu"), 1], [I("bermain di taman", "🛝", "o_taman"), 0], [I("tidur", "😴", "o_tidur"), 1]],
      why: "Siang hari ada Matahari. Malam hari kita melihat Bulan dan bintang." },
    { id: "ast_langit", room: "ast", nm: "Benda Langit", ic: "🚀", p: "o_roket", type: "find",
      intro: "Di langit ada banyak benda. Tunjuk yang Kiko sebut!",
      rounds: [["bintang", [I("bintang", "⭐", "o_bintang"), I("roket", "🚀", "o_roket"), I("bulan", "🌙", "o_bulanlangit")], "Mana bintang yang berkelip?"], ["roket", [I("komet", "☄️", "o_komet"), I("roket", "🚀", "o_roket"), I("matahari", "☀️", "o_matahari")], "Mana roket yang membawa astronot?"], ["komet", [I("komet", "☄️", "o_komet"), I("bintang", "⭐", "o_bintang"), I("bulan", "🌙", "o_bulanlangit")], "Mana komet yang berekor?"], ["astronot", [I("roket", "🚀", "o_roket"), I("matahari", "☀️", "o_matahari"), I("astronot", "🧑‍🚀", "o_astronot")], "Mana astronot, penjelajah luar angkasa?"]],
      why: "Bintang berkelip, komet berekor, dan astronot naik roket ke luar angkasa." },

    /* ---------- BUMI DAN CUACA ---------- */
    { id: "bum_air", room: "bum", nm: "Perjalanan Air", ic: "💧", p: "o_hujan", type: "order",
      intro: "Air hujan berasal dari laut. Urutkan perjalanannya!",
      steps: [I("air laut", "🌊", "o_laut"), I("menguap ke atas", "♨️", "o_uap"), I("jadi awan", "☁️", "o_awan"), I("turun hujan", "🌧️", "o_hujan")],
      why: "Matahari memanaskan air laut, airnya naik jadi awan, lalu turun sebagai hujan." },
    { id: "bum_baju", room: "bum", nm: "Baju Sesuai Cuaca", ic: "☂️", p: "o_payung", type: "sort",
      intro: "Hari hujan atau hari panas? Pilih barang yang cocok!",
      bins: [I("Hari hujan", "🌧️", "b_hujan"), I("Hari panas", "☀️", "b_panas")],
      items: [[I("payung", "☂️", "o_payung"), 0], [I("topi pantai", "👒", "o_topi"), 1], [I("jas hujan", "🧥", "o_jashujan"), 0], [I("kacamata hitam", "🕶️", "o_kacamata"), 1], [I("sepatu bot", "👢", "o_bot"), 0], [I("es krim", "🍦", "o_eskrim"), 1]],
      why: "Saat hujan pakai payung dan jas hujan. Saat panas pakai topi dan minum yang banyak." },
    { id: "bum_pelangi", room: "bum", nm: "Warna Pelangi", ic: "🌈", p: "o_cungu", type: "order",
      intro: "Pelangi muncul setelah hujan. Urutkan warnanya dari atas!",
      steps: [I("merah", "🟥", "o_cmerah"), I("jingga", "🟧", "o_cjingga"), I("kuning", "🟨", "o_ckuning"), I("hijau", "🟩", "o_chijau"), I("biru", "🟦", "o_cbiru"), I("ungu", "🟪", "o_cungu")],
      why: "Pelangi muncul saat sinar matahari menembus titik air hujan." },
    { id: "bum_cuaca", room: "bum", nm: "Tebak Cuaca", ic: "⛅", p: "o_awan", type: "find",
      intro: "Cuaca bisa berubah-ubah. Tunjuk yang Kiko sebut!",
      rounds: [["cerah", [I("cerah", "☀️", "o_cerah"), I("hujan", "🌧️", "o_hujan"), I("berawan", "☁️", "o_awan")], "Mana cuaca cerah?"], ["hujan", [I("berangin", "🌬️", "o_angin"), I("hujan", "🌧️", "o_hujan"), I("cerah", "☀️", "o_cerah")], "Mana cuaca hujan?"], ["berangin", [I("berangin", "🌬️", "o_angin"), I("petir", "⛈️", "o_badai"), I("berawan", "☁️", "o_awan")], "Mana cuaca berangin?"], ["petir", [I("cerah", "☀️", "o_cerah"), I("berawan", "☁️", "o_awan"), I("petir", "⛈️", "o_badai")], "Mana cuaca berpetir? Kalau ada petir, masuk ke rumah, ya."]],
      why: "Cuaca bisa cerah, berawan, berangin, hujan, atau berpetir." },
  ];

  const FREE_PER_ROOM = 1; // permainan pertama di tiap ruang gratis
  const prog = () => ST.sains || (ST.sains = {});
  const gidx = (g) => GAMES.filter((x) => x.room === g.room).indexOf(g);
  const open = (g) => gidx(g) < FREE_PER_ROOM || owned().length > 0;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // kalimat suara: kunci sc_* (file audio/sc_*.mp3 dari CapCut; kalau belum ada, suara bawaan HP)
  const LN = { sc_hub: "Selamat datang di Lab Sains Kiko! Pilih ruangan yang mau kamu jelajahi.", sc_lock: "Permainan ini masih terkunci. Minta tolong Ayah atau Bunda, ya.",
    sc_ok: "Hebat, benar!", sc_no: "Hampir! Coba lagi, ya.", sc_done: "Kamu hebat! Semua sudah selesai.", sc_next: "Sekarang yang berikutnya." };
  ROOMS.forEach((r) => (LN["sc_r_" + r.id] = r.say));
  GAMES.forEach((g) => { LN["sc_" + g.id] = g.intro || g.say; if (g.why) LN["sc_" + g.id + "_why"] = g.why;
    (g.rounds || []).forEach((r, i) => (LN[`sc_${g.id}_q${i}`] = r[2] || `Mana ${r[0]}?`)); });
  try { Object.assign(LINES, LN); } catch (e) {}

  const top = (title, back, extra) => h("div", { class: "top" }, h("button", { class: "round", onclick: () => { sfx.tap(); back(); } }, "⬅️"), h("b", { style: "font-family:Baloo;font-size:22px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" }, title), extra || null);
  const stars = (n) => h("span", { class: "fzs" }, "★".repeat(n), h("i", {}, "★".repeat(3 - n)));
  const roomStars = (r) => GAMES.filter((g) => g.room === r.id).reduce((a, g) => a + (g.type === "link" ? Object.values(ST.fis || {}).reduce((x, y) => x + y, 0) > 0 ? 3 : 0 : prog()[g.id] || 0), 0);

  /* ---------- layar utama Lab Sains ---------- */
  function screenSains() {
    showKiko(false); setBg(null);
    const tiles = ROOMS.map((r, i) => h("button", { class: "scroom", style: `--c:${r.col};animation-delay:${i * .06}s`, onclick: () => { sfx.whoosh(); screenRoomSains(r); } },
      icon(r, "scic s-big"), h("b", {}, r.nm), h("small", {}, `⭐ ${roomStars(r)}`)));
    mount(top("🔬 Lab Sains Kiko", () => screenHome()),
      h("div", { class: "stage", style: "justify-content:flex-start;overflow:auto" }, h("div", { class: "scrooms" }, tiles)));
    say("sc_hub");
  }

  function screenRoomSains(r) {
    showKiko(false);
    const list = GAMES.filter((g) => g.room === r.id);
    const tiles = list.map((g, i) => { const lk = !open(g), st = prog()[g.id] || 0;
      return h("button", { class: "fztile" + (lk ? " lk" : ""), style: `animation-delay:${i * .05}s`, onclick: () => {
        if (lk) { sfx.boing(); say("sc_lock"); parentGate(() => screenBuy()); return; }
        sfx.whoosh(); if (g.type === "link") return screenFisika(); start(g); } },
        h("span", { class: "fzn" }, i + 1), lk ? h("span", { class: "fzi" }, "🔒") : icon(g, "scic s-tile"), h("b", {}, g.nm), g.type === "link" ? h("small", {}, "12 level") : stars(st),
        i < FREE_PER_ROOM && !owned().length ? h("span", { class: "fr" }, "GRATIS") : null); });
    mount(top(r.ic + " " + r.nm, screenSains), h("div", { class: "stage", style: "justify-content:flex-start;overflow:auto" }, h("div", { class: "fzgrid" }, tiles)));
    say("sc_r_" + r.id);
  }

  /* ---------- kerangka permainan ---------- */
  function shell(g, body, opts = {}) {
    const r = ROOMS.find((x) => x.id === g.room);
    const hear = h("button", { class: "round", onclick: () => { sfx.tap(); say(opts.hear ? opts.hear() : "sc_" + g.id); } }, "🔊");
    const tok = mount(top(g.ic + " " + g.nm, () => screenRoomSains(r), hear), h("div", { class: "stage scstage" }, body));
    showKiko(false); document.querySelectorAll(".confetti,.burst").forEach((e) => e.remove());
    return tok;
  }
  function finish(g, mistakes) {
    const st = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, P = prog();
    const first = !P[g.id]; P[g.id] = Math.max(P[g.id] || 0, st); ST.coins = (ST.coins || 0) + (first ? 10 : 3); save();
    sfx.fanfare(); confettiRain(); kikoAct("jump");
    const r = ROOMS.find((x) => x.id === g.room);
    const card = h("div", { class: "scwin" }, h("div", { class: "fzwst" }, "★".repeat(st), h("i", {}, "★".repeat(3 - st))), h("b", {}, "Hebat!"), h("p", {}, g.why || ""),
      h("div", { class: "row" }, h("button", { class: "btn g", onclick: () => start(g) }, "🔁 Main lagi"), h("button", { class: "btn", onclick: () => screenRoomSains(r) }, "Selesai ▶")));
    document.querySelector(".scstage").append(card);
    say(["sc_done", "sc_" + g.id + "_why"]);
  }
  const fly = (el, to, cb) => { const a = el.getBoundingClientRect(), b = to.getBoundingClientRect();
    el.style.transition = "transform .45s cubic-bezier(.3,1.3,.5,1), opacity .45s"; el.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.45)`; el.style.opacity = ".2"; setTimeout(cb, 460); };
  const nope = (el) => { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); sfx.boing(); kikoAct("sad"); };
  const yes = (el) => { sfx.ding ? sfx.ding() : sfx.pop(); const [x, y] = center(el); burst(x, y, 8); };

  function start(g) {
    ({ sort: playSort, order: playOrder, find: playFind, mix: playMix, state: playState, grow: playGrow })[g.type](g);
  }

  // pilah: satu benda muncul, anak menyeret atau mengetuk kotak yang tepat
  function playSort(g) {
    const items = shuffle(g.items); let k = 0, miss = 0;
    const slot = h("div", { class: "scitemslot" });
    const bins = g.bins.map((b, i) => h("button", { class: "scbin", style: `--n:${g.bins.length}`, onclick: () => pick(i) }, icon(b, "scic s-bin"), h("b", {}, b.nm), h("div", { class: "scpile" })));
    const tok = shell(g, [h("div", { class: "scprog" }, items.map(() => h("i"))), slot, h("div", { class: "scbins" }, bins)]);
    let cur = null;
    function show() {
      if (k >= items.length) return finish(g, miss);
      const [it] = items[k]; slot.innerHTML = "";
      cur = h("div", { class: "scitem pop" }, icon(it, "scic s-item"), h("b", {}, it.nm)); slot.append(cur); dragify(cur, bins, pick);
      setTimeout(() => cur && cur.classList.remove("pop"), 420);
      LINES["sc_nm_" + it.p] = it.nm; say(k === 0 ? ["sc_" + g.id, "sc_nm_" + it.p] : ["sc_nm_" + it.p]);
    }
    function pick(i) {
      if (!cur || !alive(tok)) return; const [it, ans] = items[k];
      if (i !== ans) { miss++; nope(cur); nope(bins[i]); say("sc_no"); return; }
      const el = cur; cur = null; yes(bins[i]);
      fly(el, bins[i], () => { bins[i].querySelector(".scpile").append(icon(it, "scic s-mini")); el.remove(); document.querySelectorAll(".scprog i")[k].classList.add("on"); k++; say("sc_ok").then(() => alive(tok) && show()); });
    }
    show();
  }
  // seret dengan jari; kalau dilepas di atas kotak, dianggap memilih kotak itu
  function dragify(el, targets, pick) {
    let sx = 0, sy = 0, on = false;
    el.addEventListener("pointerdown", (e) => { on = true; sx = e.clientX; sy = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add("drag"); });
    el.addEventListener("pointermove", (e) => { if (!on) return; el.style.transform = `translate(${e.clientX - sx}px,${e.clientY - sy}px) scale(1.08)`; });
    const end = (e) => { if (!on) return; on = false; el.classList.remove("drag");
      const hit = targets.findIndex((t) => { const r = t.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
      el.style.transition = "transform .25s"; el.style.transform = ""; setTimeout(() => (el.style.transition = ""), 260);
      if (hit >= 0) pick(hit); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  }

  // urutkan: ketuk kartu sesuai urutan; kotak kosong terisi satu per satu
  function playOrder(g) {
    let k = 0, miss = 0;
    const slots = g.steps.map((s, i) => h("div", { class: "scslot" }, h("span", { class: "scn" }, i + 1)));
    const cards = shuffle(g.steps.map((s, i) => ({ s, i }))).map(({ s, i }) => { const c = h("button", { class: "sccard", onclick: () => tap(c, s, i) }, icon(s, "scic s-card"), h("b", {}, s.nm)); return c; });
    const tok = shell(g, [h("div", { class: "scslots" + (g.steps.length > 4 ? " six" : "") }, slots.flatMap((s, i) => (i ? [h("span", { class: "scarr" }, "➜"), s] : [s]))), h("div", { class: "sccards" }, cards)]);
    say("sc_" + g.id);
    function tap(c, s, i) {
      if (!alive(tok) || c.disabled) return;
      LINES["sc_nm_" + s.p] = s.nm;
      if (i !== k) { miss++; nope(c); say("sc_no"); return; }
      c.disabled = true; yes(c); say("sc_nm_" + s.p);
      fly(c, slots[k], () => { slots[i].innerHTML = ""; slots[i].classList.add("on"); slots[i].append(icon(s, "scic s-card"), h("b", {}, s.nm)); c.style.visibility = "hidden"; k++; if (k === g.steps.length) setTimeout(() => alive(tok) && finish(g, miss), 600); });
    }
  }

  // tunjuk: beberapa ronde, Kiko bertanya, anak mengetuk jawaban
  function playFind(g) {
    let k = 0, miss = 0; const rounds = g.rounds;
    const q = h("div", { class: "scask" }), opts = h("div", { class: "scopts" });
    const tok = shell(g, [h("div", { class: "scprog" }, rounds.map(() => h("i"))), q, opts], { hear: () => ["sc_" + g.id + "_q" + k] });
    function show() {
      if (k >= rounds.length) return finish(g, miss);
      const [ans, list, text] = rounds[k]; q.textContent = text || `Mana ${ans}?`; opts.innerHTML = "";
      shuffle(list).forEach((it) => { const b = h("button", { class: "scopt pop", onclick: () => {
        if (!alive(tok)) return;
        if (it.nm !== ans) { miss++; nope(b); say("sc_no"); return; }
        yes(b); b.classList.add("ok"); document.querySelectorAll(".scprog i")[k].classList.add("on"); k++; say("sc_ok").then(() => alive(tok) && show()); } }, icon(it, "scic s-opt"), h("b", {}, it.nm)); opts.append(b); });
      say(k === 0 ? ["sc_" + g.id, "sc_" + g.id + "_q0"] : ["sc_" + g.id + "_q" + k]);
    }
    show();
  }

  // campur warna: ketuk dua botol cat, gelas berubah warna, cocokkan dengan target
  const PAINT = { merah: "#E8343C", kuning: "#FFD12E", biru: "#2E6FE0", putih: "#FFFFFF" };
  function playMix(g) {
    let k = 0, miss = 0, sel = [];
    const target = h("div", { class: "sctarget" }), beaker = h("div", { class: "scbeaker" }, h("div", { class: "liq" }), h("div", { class: "glass" }));
    const pots = Object.entries(PAINT).map(([nm, col]) => h("button", { class: "scpot", style: `--p:${col}`, onclick: () => add(nm) }, h("span", { class: "blob" }), h("b", {}, nm)));
    const tok = shell(g, [h("div", { class: "scprog" }, g.targets.map(() => h("i"))), target, beaker, h("div", { class: "scpots" }, pots)]);
    function show() {
      if (k >= g.targets.length) return finish(g, miss);
      const [nm, col] = g.targets[k]; sel = []; target.innerHTML = ""; target.append(h("span", { class: "sw", style: `background:${col}` }), h("b", {}, "Buat warna " + nm + "!"));
      beaker.querySelector(".liq").style.cssText = "height:0;background:#ffffff";
      LINES["sc_mix_" + k] = "Ayo buat warna " + nm + "!"; say(k === 0 ? ["sc_" + g.id, "sc_mix_0"] : ["sc_mix_" + k]);
    }
    function add(nm) {
      if (!alive(tok) || sel.length >= 2 || sel.includes(nm)) return;
      sel.push(nm); sfx.pop(); const liq = beaker.querySelector(".liq");
      liq.style.height = sel.length * 38 + "%"; liq.style.background = sel.length === 1 ? PAINT[nm] : mixHex(PAINT[sel[0]], PAINT[sel[1]]);
      if (sel.length < 2) return;
      beaker.classList.add("stir"); setTimeout(() => beaker.classList.remove("stir"), 900);
      const need = g.targets[k][2];
      setTimeout(() => { if (!alive(tok)) return;
        if (need.every((x) => sel.includes(x))) { yes(beaker); liq.style.background = g.targets[k][1]; document.querySelectorAll(".scprog i")[k].classList.add("on"); k++; say("sc_ok").then(() => alive(tok) && setTimeout(show, 500)); }
        else { miss++; nope(beaker); say("sc_no"); setTimeout(() => { sel = []; liq.style.height = "0"; }, 900); } }, 950);
    }
    show();
  }
  function mixHex(a, b) { const p = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return "#" + x.map((v, i) => Math.round((v + y[i]) / 2).toString(16).padStart(2, "0")).join(""); }

  // es-air-uap: tombol panas dan dingin, tugas berurutan
  function playState(g) {
    const ST3 = [{ nm: "es batu", ic: "🧊", p: "o_es" }, { nm: "air", ic: "💧", p: "o_airgelas" }, { nm: "uap", ic: "♨️", p: "o_uapair" }];
    const tasks = [[0, 1, "Panaskan es supaya mencair jadi air!"], [1, 2, "Panaskan air sampai jadi uap!"], [2, 1, "Dinginkan uap supaya jadi air lagi!"], [1, 0, "Dinginkan air sampai beku jadi es!"]];
    let s = 0, k = 0, miss = 0;
    const view = h("div", { class: "scstate" }), task = h("div", { class: "scask" }), lab = h("b", { class: "scstn" });
    const hot = h("button", { class: "scheat hot", onclick: () => go(1) }, "🔥", h("b", {}, "Panaskan")), cold = h("button", { class: "scheat cold", onclick: () => go(-1) }, "❄️", h("b", {}, "Dinginkan"));
    const tok = shell(g, [h("div", { class: "scprog" }, tasks.map(() => h("i"))), task, view, lab, h("div", { class: "row" }, hot, cold)], { hear: () => ["sc_st_" + k] });
    tasks.forEach((t, i) => (LINES["sc_st_" + i] = t[2]));
    const draw = () => { view.innerHTML = ""; view.append(icon(ST3[s], "scic s-state")); view.className = "scstate s" + s; lab.textContent = ST3[s].nm; };
    function next() { if (k >= tasks.length) return finish(g, miss); task.textContent = tasks[k][2]; say(k === 0 ? ["sc_" + g.id, "sc_st_0"] : ["sc_st_" + k]); }
    function go(d) {
      if (!alive(tok)) return; const want = tasks[k][1] - tasks[k][0];
      if (d !== Math.sign(want)) { miss++; nope(d > 0 ? hot : cold); say("sc_no"); return; }
      s += d; draw(); sfx.whoosh();
      if (s === tasks[k][1]) { yes(view); document.querySelectorAll(".scprog i")[k].classList.add("on"); k++; say("sc_ok").then(() => alive(tok) && next()); }
    }
    draw(); next();
  }

  // rawat tanaman: seret matahari dan air ke pot; benda lain ditolak
  function playGrow(g) {
    const stagesI = [{ nm: "biji", ic: "🌰", p: "o_biji" }, { nm: "tunas", ic: "🌱", p: "o_tunas" }, { nm: "tanaman kecil", ic: "🌿", p: "o_tanamankecil" }, { nm: "bunga", ic: "🌻", p: "o_bunga2" }];
    const tools = [{ nm: "air", ic: "🚿", p: "o_siram", ok: true }, { nm: "sinar matahari", ic: "☀️", p: "o_matahari", ok: true }, { nm: "permen", ic: "🍭", p: "o_permen", ok: false }, { nm: "mainan", ic: "🧸", p: "o_boneka", ok: false }];
    let st = 0, miss = 0, need = ["air", "sinar matahari"], got = [];
    const pot = h("div", { class: "scpot2" }), lab = h("b", { class: "scstn" });
    const tb = tools.map((t) => { const b = h("button", { class: "sctool", onclick: () => give(t, b) }, icon(t, "scic s-tool"), h("b", {}, t.nm)); return b; });
    const tok = shell(g, [h("div", { class: "scprog" }, [1, 2, 3].map(() => h("i"))), pot, lab, h("div", { class: "sctools" }, tb)]);
    tb.forEach((b, i) => dragify(b, [pot], () => give(tools[i], b)));
    LINES.sc_grow_more = "Tanamannya tumbuh! Beri air dan sinar matahari lagi.";
    LINES.sc_grow_no = "Tanaman tidak butuh itu. Coba yang lain, ya.";
    const draw = () => { pot.innerHTML = ""; pot.append(icon(stagesI[st], "scic plant s" + st), h("span", { class: "soil" })); lab.textContent = stagesI[st].nm; };
    function give(t, b) {
      if (!alive(tok) || st >= 3) return;
      if (!t.ok) { miss++; nope(b); say("sc_grow_no"); return; }
      if (got.includes(t.nm)) { bubble("Sudah! Sekarang yang satunya lagi."); return; }
      got.push(t.nm); yes(pot); sfx.pop();
      if (need.every((x) => got.includes(x))) { got = []; st++; draw(); document.querySelectorAll(".scprog i")[st - 1].classList.add("on"); kikoAct("jump");
        if (st >= 3) setTimeout(() => alive(tok) && finish(g, miss), 700); else say("sc_grow_more"); }
    }
    draw(); say("sc_" + g.id);
  }

  root.screenSains = screenSains;
  root.SAINS = { ROOMS, GAMES };

  const css = document.createElement("style");
  css.textContent = `
.scic{display:inline-flex;align-items:center;justify-content:center;line-height:1}.scic img{width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
.scic.s-big{width:84px;height:84px;font-size:62px}.scic.s-tile{width:56px;height:56px;font-size:42px}.scic.s-item{width:120px;height:120px;font-size:92px}.scic.s-bin{width:56px;height:56px;font-size:42px}
.scic.s-mini{width:26px;height:26px;font-size:20px}.scic.s-card{width:64px;height:64px;font-size:48px}.scic.s-opt{width:96px;height:96px;font-size:74px}.scic.s-state{width:130px;height:130px;font-size:104px}
.scic.s-tool{width:52px;height:52px;font-size:40px}.scic.plant{font-size:96px;width:120px;height:120px;transition:transform .5s}.scic.plant.s0{transform:scale(.55) translateY(40px)}.scic.plant.s1{transform:scale(.75) translateY(18px)}
.scrooms{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;width:min(640px,94vw);margin:8px 0 24px}
.scroom{background:linear-gradient(160deg,#fff 0%,#fff 55%,color-mix(in srgb,var(--c) 22%,#fff) 100%);border:4px solid var(--navy);border-radius:28px;box-shadow:0 7px 0 var(--navy);padding:16px 8px 12px;display:flex;flex-direction:column;align-items:center;gap:4px;font:inherit;color:var(--navy);cursor:pointer;animation:pop .4s both}
.scroom:active{transform:translateY(4px);box-shadow:0 3px 0 var(--navy)}.scroom b{font:800 20px Baloo;line-height:1.1;text-align:center}.scroom small{font:800 14px Nunito;color:#5a6a95}
.scroom:last-child:nth-child(odd){grid-column:1/-1}
.scstage{justify-content:flex-start;gap:12px;padding:6px 10px 150px;overflow:auto;position:relative}
.scprog{display:flex;gap:6px}.scprog i{width:22px;height:10px;border-radius:6px;background:#fff;border:2px solid var(--navy)}.scprog i.on{background:#3DBE8B}
.scitemslot{min-height:178px;display:flex;align-items:center;justify-content:center}
.scitem{background:#fff;border:4px solid var(--navy);border-radius:30px;box-shadow:0 7px 0 var(--navy);padding:10px 16px 8px;display:flex;flex-direction:column;align-items:center;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.scitem b{font:800 20px Baloo}.scitem.drag{cursor:grabbing;z-index:20;box-shadow:0 14px 18px #0003}
.scbins{display:flex;gap:10px;width:min(640px,96vw)}
.scbin{flex:1;min-height:150px;background:#fff;border:4px dashed var(--navy);border-radius:26px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;font:inherit;color:var(--navy);cursor:pointer}
.scbin b{font:800 17px Baloo;line-height:1.1;text-align:center}.scpile{display:flex;flex-wrap:wrap;gap:2px;justify-content:center}
.scslots{display:flex;align-items:center;gap:4px;width:min(700px,98vw);justify-content:center}.scarr{font-size:18px;color:var(--navy);opacity:.6}
.scslot{width:min(130px,21vw);aspect-ratio:1/1.25;background:#ffffffb0;border:4px dashed var(--navy);border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px}
.scslots.six .scslot{width:min(96px,13vw)}.scslots.six .scic.s-card{width:40px;height:40px;font-size:30px}.scslots.six .scarr{font-size:12px}
.scslot.on{background:#fff;border-style:solid;animation:pop .35s}.scslot b{font:800 11px Baloo;line-height:1.05;text-align:center;white-space:nowrap}
.scslots.six .scslot b{font-size:9px}.scn{font:800 28px Baloo;color:#9aa6c8}
.sccards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;width:min(640px,96vw)}
.sccard,.scopt,.sctool{background:#fff;border:4px solid var(--navy);border-radius:22px;box-shadow:0 6px 0 var(--navy);padding:8px 10px 6px;display:flex;flex-direction:column;align-items:center;font:inherit;color:var(--navy);cursor:pointer;min-width:104px}
.sccard b,.scopt b,.sctool b{font:800 15px Baloo;line-height:1.1;text-align:center}.sccard:active,.scopt:active,.sctool:active{transform:translateY(3px);box-shadow:0 3px 0 var(--navy)}
.scask{background:#fff;border:4px solid var(--navy);border-radius:22px;box-shadow:0 5px 0 var(--navy);padding:10px 16px;font:800 21px Baloo;text-align:center;max-width:640px}
.scopts{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.scopt{min-width:130px;padding:12px}.scopt.ok{background:#DFF7E8}
.shake{animation:scshake .45s}@keyframes scshake{20%{transform:translateX(-9px) rotate(-3deg)}40%{transform:translateX(9px) rotate(3deg)}60%{transform:translateX(-6px)}80%{transform:translateX(5px)}}
.pop{animation:pop .4s both}
.sctarget{display:flex;align-items:center;gap:10px;background:#fff;border:4px solid var(--navy);border-radius:22px;box-shadow:0 5px 0 var(--navy);padding:8px 16px;font:800 21px Baloo}.sctarget .sw{width:42px;height:42px;border-radius:50%;border:3px solid var(--navy)}
.scbeaker{position:relative;width:150px;height:170px;margin:6px 0}.scbeaker .glass{position:absolute;inset:0;border:5px solid var(--navy);border-top:none;border-radius:0 0 40px 40px;background:linear-gradient(90deg,#ffffff55,#ffffff00 40%,#ffffff66)}
.scbeaker .liq{position:absolute;left:5px;right:5px;bottom:5px;border-radius:0 0 34px 34px;transition:height .5s,background .8s}
.scbeaker.stir{animation:scstir .9s}@keyframes scstir{25%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}75%{transform:rotate(-3deg)}}
.scpots{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.scpot{background:#fff;border:4px solid var(--navy);border-radius:22px;box-shadow:0 6px 0 var(--navy);padding:10px 12px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;font:inherit;color:var(--navy);cursor:pointer}
.scpot .blob{width:58px;height:58px;border-radius:50% 50% 46% 54%;background:radial-gradient(circle at 35% 30%,#ffffffaa 0 12%,transparent 13%),var(--p);border:3px solid var(--navy)}.scpot b{font:800 15px Baloo}
.scstate{width:180px;height:180px;border-radius:50%;background:#fff;border:5px solid var(--navy);box-shadow:0 7px 0 var(--navy);display:flex;align-items:center;justify-content:center;transition:background .6s}
.scstate.s0{background:#DDF3FF}.scstate.s1{background:#BFE6FB}.scstate.s2{background:#FFF0E6}.scstn{font:800 24px Baloo}
.scheat{border:4px solid var(--navy);border-radius:24px;box-shadow:0 6px 0 var(--navy);padding:8px 18px;font-size:42px;display:flex;flex-direction:column;align-items:center;cursor:pointer}.scheat b{font:800 16px Baloo;color:var(--navy)}
.scheat.hot{background:#FFE1D2}.scheat.cold{background:#DDF1FF}
.scpot2{position:relative;width:200px;height:200px;display:flex;align-items:flex-end;justify-content:center}.scpot2 .soil{position:absolute;bottom:0;left:30px;right:30px;height:56px;background:linear-gradient(#C98A55,#9A5F33);border:4px solid var(--navy);border-radius:6px 6px 30px 30px;z-index:-1}
.scpot2 .scic.plant{margin-bottom:40px}
.sctools{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.sctool{touch-action:none}
.scwin{position:fixed;inset:auto 10px 16px 10px;max-width:520px;margin:0 auto;z-index:30;background:#fff;border:4px solid var(--navy);border-radius:28px;box-shadow:0 8px 0 var(--navy);padding:14px 16px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;animation:pop .4s both}
.scwin b{font:800 28px Baloo}.scwin p{margin:0;font-size:17px}.scwin .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
body.scplay .kiko{display:none}
`;
  document.head.append(css);
})(typeof window !== "undefined" ? window : globalThis);
