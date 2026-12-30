# The Dance of Forever — Web Kado Ulang Tahun 3D

Proyek website kado ulang tahun interaktif berbasis **Three.js + WebGL + GLSL Custom Shader**.  
Tampilan bersih tanpa panel "Kustom" dan tanpa bar "Adegan 1–6" — seluruh kustomisasi dikumpulkan rapi di satu file **`config.js`** agar mudah diedit lewat **VS Code**.

---

## Struktur Folder

```text
the-dance-of-forever/
├── index.html                  # Halaman utama, modal surat, galeri & lightbox
├── style.css                   # Desain obsidian–emas–ruby & responsif HP
├── config.js                   # ← EDIT SEMUA DATA PERSONAL DI SINI
├── audio.js                    # Pemutar MP3 + fallback kotak musik waltz bawaan
├── geometry.js                 # Pembentuk partikel 3D kotak musik, roda gigi, figur tengah
├── main.js                     # Mesin Three.js, shader cahaya, alur otomatis & orbit 360°
├── assets/
│   ├── photos/                 # Simpan foto kenangan: 01.jpg, 02.jpg, dst.
│   └── audio/                  # Simpan lagu pilihan: music.mp3
└── .vscode/
    └── extensions.json         # Rekomendasi ekstensi Live Server
```

---

## Cara Menjalankan di VS Code

1. Ekstrak file `.zip`, lalu buka folder **`the-dance-of-forever`** di **VS Code** (`File → Open Folder...`).
2. Pasang ekstensi **Live Server** (`ritwickdey.LiveServer`).
3. Klik kanan `index.html` → pilih **Open with Live Server**.
4. Website otomatis terbuka di browser (disarankan juga diuji lewat ukuran layar HP via DevTools `Ctrl+Shift+M`).

> *Tips:* Walaupun file bisa dibuka ganda langsung (`file://`), menggunakan **Live Server** membuat foto lokal dan MP3 termuat 100% stabil tanpa blokir keamanan browser.

---

## Cara Mengubah Isi & Menambah Aset

### 1. Edit teks, nama, tanggal, surat, dan partikel (`config.js`)
Buka `config.js` di VS Code, lalu ubah bagian:
- `recipientName`, `senderName`, `initials`, `birthdayDate`, `age`
- `openingTitle`, `openingSubtitle`, `shortWish`
- `letterTitle`, `letterParagraphs`, `letterSignature`
- `centerPieceMode`: pilih `"couple"`, `"ballerina"`, atau `"monogram"`
- `visuals.particleDensity`: default `1.25` (sudah ditebalkan; naikkan ke `1.3` jika ingin ekstra penuh di laptop, atau turunkan ke `0.85` jika HP agak terasa berat)
- `visuals.pointSizeScale`: ketebalan titik cahaya partikel (default `1.30`)

### 2. Memasukkan Foto Kenangan
- Pilih 6–10 foto terbaik (rasio **4:5 portrait** atau **1:1 kotak**, ukuran **150–400 KB** per file).
- Simpan di folder **`assets/photos/`** dengan nama `01.jpg`, `02.jpg`, `03.jpg`, dst.
- Sesuaikan judul, tanggal, dan `caption` di array `photos` pada `config.js`.
- *Catatan:* Selama file belum dimasukkan, website otomatis menampilkan ilustrasi polaroid emas sementara tanpa error.

### 3. Memasukkan Musik / Lagu
- Simpan file `.mp3` pilihanmu (disarankan **128 kbps** agar ringan) di **`assets/audio/music.mp3`**.
- Ubah `audio.title` di `config.js`.
- Jika file belum dimasukkan, `audio.js` otomatis memainkan melodi **kotak musik waltz 3/4 bawaan** via Web Audio API.

---

## Kontrol Keyboard (Desktop)
- `Space` : Putar / Jeda
- `R` : Ulangi dari awal
- `M` : Bisukan / Nyalakan musik
- `F` : Layar penuh
- `← / →` : Geser foto saat Lightbox terbuka
- `Esc` : Tutup surat / galeri / lightbox

---

## Cara Online-kan Gratis (Kirim 1 Tautan ke Pacar)
- **Netlify Drop:** Buka `app.netlify.com/drop`, lalu seret folder `the-dance-of-forever` (yang sudah berisi foto & MP3) → langsung dapat tautan HTTPS.
- **Vercel:** Unggah ke repository GitHub (atur privat jika memakai lagu berhak cipta pribadi), lalu *import* di `vercel.com`.
- **GitHub Pages:** Push ke repository → `Settings → Pages → Deploy from branch`.
