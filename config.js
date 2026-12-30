/**
 * =====================================================================
 *  KONFIGURASI UTAMA — "THE DANCE OF FOREVER"
 * =====================================================================
 *  Semua data personal, teks ucapan, foto kenangan, musik, dan pengaturan
 *  visual bisa langsung kamu ubah dari file ini di VS Code tanpa perlu
 *  mengutak-atik logika animasi 3D di file lain.
 *
 *  Setelah mengedit dan menyimpan (Ctrl+S), refresh browser untuk melihat
 *  perubahannya.
 * =====================================================================
 */

window.MUSIC_BOX_CONFIG = {
  // ── 1. Identitas & Ucapan Utama ─────────────────────────────────────
  recipientName: "Laila Rohmida Anshori",
  senderName: "Rifaldi",
  initials: "R & L",                 // Digunakan di layar pembuka & mode monogram
  birthdayDate: "31 Desember 2026",
  age: 23,

  openingLabel: "A Little Gift",
  openingTitle: "For Your Special Day",
  openingSubtitle: "A small music box of light, melodies, and us.",
  startButtonText: "Open Music Box",

  // Judul kecil & ucapan singkat yang muncul perlahan saat tutup kotak terbuka
  revealTitle: "The Dance of Forever",
  shortWish: "Terima kasih sudah menjadi rumah hangat dan tawa terbaik di setiap saat.",

  // ── 2. Figur Tengah di Atas Roda Gigi ───────────────────────────────
  // Pilihan:
  //   "couple"    → siluet partikel emas pasangan berdansa (waltz)
  //   "ballerina" → siluet partikel emas ballerina berputar
  //   "monogram"  → inisial nama (diambil dari `initials` & `age`) dalam karangan bunga emas
  centerPieceMode: "couple",

  // ── 3. Surat Ulang Tahun (Modal Penutup) ────────────────────────────
  letterTitle: "Selamat Ulang Tahun❤️",
  letterGreeting: "Untukmu yang paling berharga,",
  letterParagraphs: [
    "Di hari spesialmu ini, aku hanya memberimu sesuatu yang sederhana, maafkan aku ya sayang, tidak bisa memberikan kado spesial seperti orang-orang. Semoga kotak musik kecil yang aku buat ini bisa membuat sayang bahagia dan setiap cahayanya menyimpan doa baik untuk sayang.",
    "Terima kasih ya sayang sudah hadir dengan sabar, tawa, dan kehangatan yang selalu berhasil menenangkan hari-hari paling buruk sekali pun. Bersamamu, hal-hal kecil pun terasa layak aku dikenang.",
    "Semoga di usia yang baru ini, langkahmu selalu dimudahkan, kesehatan selalu menemanimu, dan semua hal baik yang sedang sayang perjuangkan menemukan jalannya dengan indah.",
    "Apa pun yang ada di depan nanti, semoga kita tetap punya banyak alasan untuk tertawa, pulang ke satu sama lain, dan menari pelan melewati waktu.",
    "I love you, now and forever."
  ],
  letterClosing: "Dengan penuh Cinta,",
  letterSignature: "Rifaldi",

  // ── 4. Pengaturan Audio & Musik ─────────────────────────────────────
  // Letakkan file MP3 favoritmu di folder `assets/audio/music.mp3`.
  // mode:
  //   "auto"  → coba putar file `src` (MP3). Jika file belum ada, otomatis pakai
  //             melodi kotak musik waltz bawaan (Web Audio API) tanpa error.
  //   "mp3"   → hanya putar file MP3 dari `src`.
  //   "synth" → langsung pakai melodi kotak musik waltz bawaan.
  audio: {
    mode: "auto",
    src: "./assets/audio/music.mp3",
    title: "Perahu kertas ",
    loop: true,
    volume: 0.72,
    startTime: 57.80,               // detik mulai (ubah sesuai keinginan, misal 0)
    endTime: null,                 // detik berhenti/ulang (isi null jika sampai habis)
    fadeInSec: 2.5,                // durasi fade-in (detik)
    fadeOutSec: 3.0                // durasi fade-out (detik)
  },


  // ── 5. Kepadatan Partikel & Visual ──────────────────────────────────
  // Sudah disetel lebih padat & tebal agar kilau emas-ruby terasa penuh dan mewah.
  // Jika dibuka di HP kentang terasa agak berat, turunkan `particleDensity` ke 0.85.
  // Jika ingin lebih dramatis di laptop/PC, naikkan ke 1.25 – 1.4.
  visuals: {
    particleDensity: 1.25,   // Pengali jumlah partikel global (0.6 – 1.5)
    mobileDensityRatio: 0.78,// Rasio otomatis di layar HP <= 768px agar tetap mulus
    pointSizeScale: 1.30,    // Ketebalan titik cahaya partikel (0.9 – 1.6)
    glowIntensity: 1.08,     // Intensitas pendaran cahaya emas & ruby (0.7 – 1.4)
    autoRotateSpeed: 0.095,  // Kecepatan putar halus di mode bebas
    showFloorReflection: true,
    showLightShaft: true
  },

  // ── 6. Durasi Alur Cerita Otomatis (dalam detik) ────────────────────
  // Urutan mengalir mulus otomatis tanpa panel angka adegan di bagian atas.
  timeline: {
    assemblyEnd: 15.5,       // Perakitan kotak musik selesai
    clockworkEnd: 20.5,      // Roda gigi & inti cahaya menyala penuh
    lidOpenEnd: 24.5,        // Tutup terbuka memperlihatkan mandala sunburst
    danceEnd: 45.0,          // Puncak tarian figur tengah & ucapan singkat
    photosEnd: 60.0          // Galeri polaroid 3D muncul penuh, lalu lanjut mode bebas
  },

  // ── 7. Daftar Foto Kenangan (6–10 Foto Terbaik, Rasio 4:5 atau 1:1) ─
  // Simpan foto asli di folder `assets/photos/` (misal `01.jpg`, `02.jpg`, dst.)
  // dengan ukuran ideal 150–400 KB agar cepat dibuka dari HP.
  // Jika file belum dimasukkan, sistem menampilkan ilustrasi polaroid emas sementara.
  photos: [
    {
      src: "./assets/photos/01.jpg",
      date: "Bab I",
      title: "Awal yang Manis",
      caption: "Cerita Panjang yang pernah kita jalani, dari yang kenal hanya karena sebatas pertemanan hingga ingin menjadikan mu pasangan ku seumur hidup.",
      motif: "moon"
    },
    {
      src: "./assets/photos/02.jpg",
      date: "Bab II",
      title: "Perjalanan Kecil Kita",
      caption: "Ke mana pun langkah pergi, bagian terbaiknya selalu karena ada kamu.",
      motif: "star"
    },
    {
      src: "./assets/photos/03.jpg",
      date: "Bab III",
      title: "Disaat Kebahagiaan menyapa",
      caption: "Di antara obrolan random dan cerita receh yang entah kenapa tak pernah bosan.",
      motif: "constellation"
    },
    {
      src: "./assets/photos/04.jpg",
      date: "Bab IV",
      title: "Senyum Favoritku",
      caption: " Satu hal sederhana yang selalu sanggup memperbaiki hari paling melelahkan.",
      motif: "spark"
    },
    {
      src: "./assets/photos/05.jpg",
      date: "Bab V",
      title: "Cerita yang tak pernah usai",
      caption: "Kita mungkin tak tahu apa yang akan terjadi di depan, tapi aku yakin kita akan selalu punya banyak cerita untuk dikenang.",
      motif: "lantern"
    },
    {
      src: "./assets/photos/06.jpg",
      date: "Bab VI",
      title: "Untuk Tahun Berikutnya",
      caption: "Masih banyak cerita, mimpi, dan tawa baru yang menunggu kita jalani bersama.",
      motif: "heart"
    }
  ]
};
