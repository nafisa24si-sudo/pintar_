---
name: "PINTAR — Premium Corporate Maritime"
description: "Design system untuk aplikasi pendataan dan administrasi peserta magang Pelindo (PINTAR) dengan estetika Premium Corporate Maritime."
---

# PINTAR — Design & Project Guide

Dokumen ini merangkum struktur aplikasi, sistem visual, komponen, dan alur antarmuka berdasarkan source code repository saat ini. Nilai warna dan pola komponen di bawah menggambarkan implementasi yang ada; beberapa nilai masih ditulis langsung sebagai utility Tailwind dan belum dikumpulkan menjadi design token terpusat.

## 1. Identitas Produk

**PINTAR — Pelindo Internship & Talent Administration Resource** adalah aplikasi untuk pendataan dan administrasi peserta magang yang sudah diterima atau ditetapkan.

Bahasa produk berfokus pada **peserta, pendataan, data magang, periode, administrasi, dan kehadiran**. PINTAR bukan sistem recruitment. Hindari istilah pendaftaran, lamaran, seleksi, pengajuan, dan approval untuk menjelaskan fungsi produk.

## 2. Teknologi dan Cara Aplikasi Berjalan

- React 19 dengan JavaScript.
- Vite untuk development dan production build.
- Tailwind CSS v4 melalui `@tailwindcss/vite`.
- Ikon dari `lucide-react`; transisi UI menggunakan `motion`.
- Data peserta disimpan di browser melalui `localStorage`; sesi peserta memakai `sessionStorage`.
- QR ditampilkan dengan `qrcode.react`; pemindaian absensi menggunakan `html5-qrcode` yang dimuat dinamis.
- Halaman besar dimuat dengan `React.lazy` dan `Suspense`.
- Routing ditangani oleh state dan History API di `src/App.jsx`; project saat ini tidak memakai React Router.

Tidak ada backend atau database server dalam arsitektur saat ini.

## 3. Struktur Repository

```text
/
├── index.html                 # Bahasa dokumen, title/description, font, favicon, preload hero
├── package.json               # Script dan dependency
├── public/                    # Asset statis yang dirujuk dengan URL root
│   ├── pelindo-port-background.webp
│   ├── pelindo-logo.webp
│   ├── pelindo-logo-324x108.png
│   ├── danantara-logo.webp
│   ├── favicon-96x32.png
│   └── robots.txt
├── src/
│   ├── main.jsx               # React root
│   ├── App.jsx                # Area, navigasi, state, dan pemilihan halaman
│   ├── index.css              # Tailwind theme, reset, shell, dan CSS lintas halaman
│   ├── assets/                # Asset yang di-import ke bundel
│   └── components/            # Halaman, komponen, dan helper fitur
└── .codex/handoff/            # Catatan status, perubahan, dan pekerjaan tersisa
```

### Komponen utama

| File | Tanggung jawab |
| --- | --- |
| `App.jsx` | Resolusi path, header/footer, navigasi, data peserta, login state, dan alur antarlayar. |
| `LandingHome.jsx` | Hero, peserta terdata, statistik, informasi, dan aturan magang. |
| `QrPanel.jsx` | QR untuk membuka formulir pendataan. |
| `InternshipForm.jsx` | Input data dasar peserta dan pas foto. |
| `AdminPage.jsx` | Dashboard, menu admin, pengelolaan peserta dan data pendukung, sertifikat, ID Card, absensi, serta rekap. |
| `ParticipantsPage.jsx` | Daftar, filter, dan edit data peserta. |
| `ParticipantDetail.jsx` | Detail administrasi seorang peserta. |
| `ParticipantPage.jsx` | Portal peserta setelah login. |
| `AdminLogin.jsx`, `ParticipantLogin.jsx`, `LoginVisual.jsx` | Tampilan login admin/peserta. |
| `AttendancePage.jsx`, `AttendanceReminder.jsx` | Pencatatan/pemindaian kehadiran serta pengingat. |
| `IdCardPage.jsx` | Tampilan dan cetak ID Card peserta serta QR absensi. |
| `CertificatePage.jsx`, `CertificateDirectory.jsx` | Sertifikat dan direktori sertifikat. |
| `*Utils.js` | Helper domain, misalnya penyimpanan/rekap absensi, sertifikat, autentikasi peserta, dan ekspor laporan. |

## 4. Sistem Visual

### Arah desain

**Premium Corporate Maritime:** tenang, rapi, profesional, jelas, dan berorientasi pada kepercayaan. Hierarki dibuat melalui ukuran teks, alignment, ruang kosong, kontras, dan fotografi pelabuhan. Glassmorphism digunakan hanya pada permukaan yang memang perlu berada di atas gambar atau latar berwarna.

### Warna

Warna berikut diambil dari nilai yang berulang pada komponen utama. Ini adalah referensi praktis, bukan token CSS global yang sudah sepenuhnya dipusatkan.

| Peran | Nilai contoh | Pemakaian |
| --- | --- | --- |
| Teks utama | `#222c35`, `#1f2830` | Heading, teks tombol, dan konten penting. |
| Teks sekunder | `#435b6e`, `#526779`, `#697985` | Deskripsi, helper text, dan label sekunder. |
| Biru maritim utama | `#16466b`, `#315e8b`, `#2f5a84` | Tombol utama, tautan, ikon, dan aksen. |
| Biru tua | `#103b5b`, `#2d4f70` | Hover dan kontras pada elemen penting. |
| Latar aplikasi | `#f3f4f6`, `#f4f6f7` | Latar dasar halaman. |
| Permukaan putih | `#ffffff`, `#f9fbfc` | Form, tabel, panel, dan input. |
| Border | `#dfe3e7`, `#dde1e5`, `#eceef0` | Batas permukaan dan pemisah. |
| Fokus | `#4f7dab`, ring `#659fd8/20` | State fokus input dan kontrol. |
| Status kehadiran | Hijau, biru, merah lembut | State hadir, izin, sakit, terlambat, dan tidak hadir; gunakan makna yang sama secara konsisten. |

Usahakan teks kecil tetap memiliki kontras kuat di atas permukaan transparan. Jangan menggunakan warna aksen sebagai teks paragraf panjang.

```yaml
colors:
  primary: "#16466b"
  on-primary: "#ffffff"
  primary-hover: "#103b5b"
  secondary: "#315e8b"
  on-secondary: "#ffffff"
  primary-container: "#e8f1ff"
  on-primary-container: "#16466b"
  surface: "#f3f4f6"
  on-surface: "#222c35"
  surface-container-low: "#f9fbfc"
  on-surface-container-low: "#222c35"
  surface-container: "#ffffff"
  on-surface-container: "#222c35"
  surface-container-high: "#eceef0"
  on-surface-variant: "#435b6e"
  muted: "#526779"
  outline: "#dfe3e7"
  outline-variant: "#eceef0"
  focus-ring: "#4f7dab"
  status-present: "#166534"
  status-present-bg: "#dcfce7"
  status-leave: "#1e40af"
  status-leave-bg: "#dbeafe"
  status-absent: "#991b1b"
  status-absent-bg: "#fee2e2"
```

### Tipografi

- Font utama: **Manrope**, dimuat dari Google Fonts pada `index.html`, bobot 400–800.
- Body memakai Manrope, antialiasing, dan warna utama `#222c35`.
- Skala teks Tailwind dikustomisasi pada `src/index.css`:

| Kelas | Ukuran aktual |
| --- | ---: |
| `text-xs` | 0.70rem (11.2px) |
| `text-sm` | 0.82rem (13.12px) |
| `text-base` | 0.94rem (15.04px) |
| `text-lg` | 1.06rem (16.96px) |
| `text-xl` | 1.175rem (18.8px) |
| `text-2xl` | 1.41rem (22.56px) |
| `text-3xl` | 1.76rem (28.16px) |
| `text-4xl` | 2.115rem (33.84px) |
| `text-5xl` | 2.82rem (45.12px) |

Heading halaman biasanya tebal (`font-extrabold`), tracking rapat, dan line-height pendek. Isi/deskripsi memakai line-height lebih longgar (umumnya 1.6–1.8). Untuk heading responsif gunakan ukuran `clamp()` atau kelas breakpoint agar tidak terpotong pada layar kecil.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 45px
    fontWeight: 800
    lineHeight: 52px
    letterSpacing: -0.9px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 34px
    fontWeight: 800
    lineHeight: 42px
    letterSpacing: -0.6px
  headline-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
  title-md:
    fontFamily: "Manrope"
    fontSize: 19px
    fontWeight: 700
    lineHeight: 25px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
  body-md:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 25px
  body-sm:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 21px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 15px
    letterSpacing: 0.3px
```

### Spacing, grid, dan ukuran

- Spacing mayoritas mengikuti skala utility Tailwind (kelipatan dasar 4px).
- `.page-shell` pada `src/index.css`: lebar penuh, margin otomatis, padding `1.5rem 1.5rem 5rem`; mulai 1024px menjadi `2rem 2.5rem 6rem`.
- Konten landing dibatasi `max-w-7xl` (80rem). Padding hero: 1rem pada layar kecil, meningkat pada `sm` dan `lg`.
- Form memakai grid satu kolom di layar sempit dan dua kolom mulai `sm`.
- Grid peserta/statistik bertambah kolom pada breakpoint `sm`/`lg`.
- Radius yang sering dipakai: `rounded-xl` untuk kontrol, `rounded-2xl` untuk panel umum, dan radius 1.4–2rem untuk hero/permukaan besar.
- Border umumnya 1px dengan warna abu-biru muda. Gunakan pemisah dan ruang sebelum menambahkan dekorasi tambahan.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  section: 64px
  page-margin: 24px
```

### Permukaan, card, dan shadow

- **Form/input:** permukaan putih atau `#f9fbfc`, border lembut; fokus diberi border biru dan ring.
- **Panel data/card:** latar putih, border abu muda, radius 1–1.5rem, shadow halus. Card dipakai untuk informasi yang benar-benar satu unit.
- **Tombol primer:** biru maritim solid dengan teks putih; hover menggelapkan warna dan dapat memakai gerak naik yang sangat ringan.
- **Glass:** latar putih transparan, blur dan saturasi sedang, border putih tipis, highlight inset dan shadow lembut. QR panel adalah contoh pemakaian. Hindari menerapkan glass ke semua card.
- **Admin glass:** CSS admin saat ini punya latar warna dan efek blur dekoratif yang lebih kuat daripada landing. Jika mengubah admin, lakukan terpisah dan jangan menganggap gaya admin sebagai token umum.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 24px
  xl: 32px
  full: 9999px
```

## 5. Panduan Komposisi Landing Page

### Hero saat ini

- Asset: `public/pelindo-port-background.webp` (jangan diganti tanpa arahan).
- Pada layar di bawah `lg`, urutan adalah teks → gambar rasio 3:2 → QR ringkas → langkah pendataan.
- Pada `lg` ke atas, gambar memenuhi kanvas hero; teks, QR, dan langkah berada di atas gambar.
- Desktop image menggunakan `object-cover` dan `object-position` sekitar 54% vertikal; overlay kiri membantu keterbacaan teks.
- Header landing memakai permukaan transparan/blur. Struktur navigasi tetap ringkas dan tidak menambah menu baru.

### Aturan pengembangan hero

1. Jaga hubungan teks, foto, dan QR sebagai satu narasi: peserta memahami tujuan, dapat mulai dari tombol, atau memakai QR.
2. Foto harus tetap menjadi konteks visual pelabuhan. Hindari crop yang menghilangkan kapal atau menjadikan fokus gambar terlalu sempit.
3. Di mobile, pertahankan urutan baca linear dan ukuran QR yang mudah dipindai namun tidak mendominasi layar.
4. QR tetap hitam-putih dengan area putih yang cukup untuk keterbacaan kamera.
5. Panel kaca harus tetap memiliki kontras teks memadai di atas area gambar yang bervariasi.
6. Hindari badge dekoratif berlebihan, glow, gradien warna mencolok, ornamen acak, dan shadow berat.

## 6. Alur Halaman dan Navigasi

Navigasi diselesaikan di `App.jsx` menggunakan `pathname`, query string, History API, dan state halaman. Ini adalah pemetaan konseptual dari kode saat ini.

```mermaid
flowchart TD
  A[Beranda /] --> B{Aksi pengunjung}
  B -->|Mulai pendataan| C[Form pendataan]
  B -->|Scan QR| C
  B -->|Masuk admin| D[Login admin]
  B -->|Masuk peserta| E[Login peserta]
  C --> F[Konfirmasi data terkirim]
  F --> A
  E --> G[Portal peserta]
  G --> H[Profil dan layanan peserta]
  H --> I[ID Card / QR absensi]
  D --> J[Dashboard admin]
  J --> K[Data peserta]
  K --> L[Detail peserta]
  L --> M[Sertifikat]
  J --> N[Kelola sertifikat / ID Card]
  J --> O[Absensi]
  J --> P[Rekap]
  Q[/absensi] --> R[Login absensi]
  R --> S[Pemindaian / pencatatan]
```

### Path penting yang dikenali

| URL | Area/tujuan |
| --- | --- |
| `/` | Beranda, atau dialihkan ke portal jika sesi peserta aktif. |
| `/?daftar=magang` | Membuka form pendataan. |
| `/login` | Login peserta. |
| `/peserta` | Portal peserta jika sesi aktif; selain itu kembali ke login. |
| `/id-card/:code` | ID Card berdasarkan kode peserta. |
| `/admin` | Login admin. |
| `/absensi` | Login area absensi. |
| `/absensi/scan` | Area pemindaian setelah status autentikasi sesuai. |

Menu dashboard admin aktual: Dashboard, Data Peserta, Kelola Sertifikat, Kelola ID Card, Absensi, dan Rekap. Bagian/periode/institusi dikelola sebagai data pendukung pada alur admin yang sudah ada; periksa `AdminPage.jsx` sebelum menambah atau mengganti navigasi.

## 7. Data, Penyimpanan, dan Keamanan UI

- Key utama peserta: `pintar-participants` di `localStorage`.
- Data sesi peserta memakai `sessionStorage` dan helper `participantAuth.js`.
- Field peserta mencakup nama, email, telepon/WhatsApp, institusi, jenjang, program studi, bagian/divisi, tanggal mulai/akhir, foto, dan data pendukung yang digunakan fitur.
- NIM/NIS/NISN bukan field aktif. `App.jsx` memiliki kompatibilitas untuk mengabaikan properti lama `studentNumber` saat data peserta dimuat; jangan menghapusnya tanpa memahami record lama.
- Jangan mengganti storage key atau menghapus seluruh storage untuk perubahan UI.
- Data browser bersifat lokal pada profil/perangkat browser dan bukan database bersama. Jangan menampilkan klaim sinkronisasi server.
- Jangan pernah mencetak foto/data peserta ke console atau memasukkan nilai privat ke URL/asset publik.

## 8. Responsive dan Aksesibilitas

Breakpoints Tailwind yang digunakan: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px). Titik uji minimum project:

- 375 × 812
- 390 × 844
- 768 × 1024
- 1280 × 800
- 1440 × 900

Saat mengubah UI, periksa horizontal overflow, wrapping teks, batas container, ukuran target klik, crop gambar, posisi QR, dan menu mobile. Gunakan label form, alt text, semantic heading, state fokus keyboard, serta `aria-label` untuk kontrol yang tidak memiliki teks. Ikuti `prefers-reduced-motion` untuk animasi yang tidak esensial.

## 9. Motion dan Performa

- Animasi yang ada memakai `motion` dan CSS; jangan menambah dependency animasi untuk transisi kecil.
- Hormati `React.lazy` dan pemisahan chunk halaman.
- Hero WebP di-preload pada root landing; hero juga memakai `fetchPriority="high"` dan `loading="eager"`.
- Gambar nonkritis sebaiknya memiliki dimensi intrinsik (`width`/`height`) dan lazy loading jika sesuai.
- Pertahankan favicon ringan, metadata, `robots.txt`, dan fallback PNG yang diperlukan untuk kompatibilitas.
- Jangan mengejar angka Lighthouse dengan menurunkan keterbacaan atau menghapus fitur.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## 10. Konvensi Implementasi

- Ikuti pola React dan utility Tailwind yang digunakan; hindari menambah abstraction untuk satu pemakaian.
- Gunakan label dan istilah bahasa Indonesia yang konsisten dengan pendataan/administrasi peserta magang.
- Jangan mengubah model data, validasi, routing, atau mekanisme storage untuk tugas visual.
- Jangan menambah dependency tanpa alasan kuat.
- Perubahan signifikan dicatat pada `.codex/handoff/CURRENT_STATE.md`, `CHANGELOG.md`, dan `NEXT_TASK.md`.

## 11. File Rujukan

- Struktur dan routing: `src/App.jsx`
- Global theme dan CSS: `src/index.css`
- SEO, font, preload, favicon: `index.html`
- Landing dan QR: `src/components/LandingHome.jsx`, `src/components/QrPanel.jsx`
- Form: `src/components/InternshipForm.jsx`
- Dashboard: `src/components/AdminPage.jsx`
- Daftar/edit/detail peserta: `src/components/ParticipantsPage.jsx`, `src/components/ParticipantDetail.jsx`
- Portal peserta: `src/components/ParticipantPage.jsx`
- ID Card dan sertifikat: `src/components/IdCardPage.jsx`, `src/components/CertificatePage.jsx`
- Absensi dan reminder: `src/components/AttendancePage.jsx`, `src/components/AttendanceReminder.jsx`

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
