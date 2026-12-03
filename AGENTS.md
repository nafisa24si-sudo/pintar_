# PINTAR — AGENT INSTRUCTIONS

## 1. PROJECT IDENTITY

Project:
PINTAR — Pelindo Internship & Talent Administration Resource

Path:
D:\pintar

PINTAR adalah website untuk pendataan dan administrasi peserta magang yang sudah diterima.

PINTAR BUKAN sistem recruitment.

Gunakan istilah:
- pendataan
- data peserta
- data magang
- lengkapi data
- administrasi peserta magang

Hindari mengubah konsep menjadi:
- pendaftaran
- recruitment
- lamaran
- pengajuan
- seleksi
- approval

---

## 2. TECHNOLOGY STACK

Project menggunakan:

- React
- Vite
- Tailwind CSS
- JavaScript
- localStorage
- QR Code
- html5-qrcode

Storage saat ini:

localStorage / browser

JANGAN melakukan migrasi ke:
- Supabase
- database
- backend
- API

kecuali user meminta secara eksplisit.

Jangan mengganti stack tanpa instruksi.

---

## 3. SOURCE OF TRUTH

Repository adalah source of truth.

Sebelum mengubah kode:

1. baca struktur repository
2. baca file yang berkaitan dengan task
3. periksa git status
4. periksa git diff
5. periksa git log jika diperlukan
6. pahami implementasi yang sudah ada

Jangan mengasumsikan project masih seperti kondisi awal.

Jangan menghapus perubahan agent sebelumnya hanya karena pendekatan implementasinya berbeda.

---

## 4. HANDOFF BETWEEN AI AGENTS

Project dapat dikerjakan oleh lebih dari satu AI agent.

Agent berikutnya WAJIB memahami pekerjaan agent sebelumnya.

Jika tersedia, baca:

- `.codex/handoff/CURRENT_STATE.md`
- `.codex/handoff/CHANGELOG.md`
- `.codex/handoff/NEXT_TASK.md`

Sebelum melakukan perubahan.

Jangan mengulang pekerjaan yang sudah selesai.

Jangan melakukan reset terhadap perubahan agent sebelumnya.

Jangan menggunakan:

git reset --hard

atau tindakan destruktif lainnya tanpa instruksi eksplisit dari user.

---

## 5. PRESERVE EXISTING FEATURES

Jangan merusak fitur yang sudah ada.

Pertahankan:

- Landing Page
- Beranda
- Form Pendataan
- Participant
- Admin Login
- Dashboard
- Data Peserta
- Periode Magang
- Bagian
- Institusi & Program Studi
- ID Card
- Sertifikat
- Rekap Data
- Absensi
- QR
- localStorage
- routing
- validation
- business logic

Jika task hanya meminta UI, jangan mengubah business logic.

---

## 6. PERFORMANCE OPTIMIZATION

Project sudah melalui optimasi performa production.

Optimasi yang sudah dilakukan antara lain:

- WebP image optimization
- responsive image sizing
- hero preload
- favicon optimization
- React.lazy
- code splitting
- lazy loading halaman
- LCP optimization
- accessibility improvements
- SEO metadata
- robots.txt

Jangan mengulang atau membatalkan optimasi tersebut tanpa alasan teknis yang jelas.

Jangan mengejar Lighthouse 100 dengan mengorbankan fitur atau UI.

---

## 7. CURRENT PERFORMANCE TARGET

Production Lighthouse terakhir sudah berada pada kondisi baik.

Mobile sekitar:

Performance 93
Accessibility 100
Best Practices 100
SEO 100

Desktop sekitar:

Performance 100
Accessibility 100
Best Practices 100
SEO 100

Performance bukan prioritas utama saat ini kecuali terdapat regresi nyata.

---

## 8. UI / UX QUALITY

Project harus terlihat seperti website production yang dirancang dengan baik.

Hindari AI slop.

Jangan menambahkan secara berlebihan:

- gradient
- glow
- glassmorphism
- badge
- pill
- shadow
- floating decoration
- decorative blobs
- random shapes
- excessive cards
- excessive icons

Gunakan:

- visual hierarchy
- whitespace
- alignment
- spacing
- consistency
- responsive composition
- restrained visual design

Prinsip:

LESS BUT BETTER.

---

## 9. LANDING PAGE

Landing Page adalah salah satu area utama project.

Asset hero:

public/pelindo-port-background.webp

Jika mengerjakan Landing Page, perhatikan:

- hero composition
- image framing
- grid
- visual hierarchy
- typography
- spacing
- QR panel
- navbar
- glassmorphism
- responsive behavior

Jangan hanya mengubah blur atau opacity.

Perubahan UI harus benar-benar terlihat di browser.

---

## 10. GLASSMORPHISM

Jika menggunakan glassmorphism:

Gunakan secara selektif.

Karakter visual:

- translucent
- subtle
- soft
- premium
- clean

Gunakan kombinasi:

- semi-transparent background
- backdrop blur
- saturation
- thin border
- soft shadow
- subtle highlight

Jangan membuat seluruh halaman menjadi kaca.

Jangan menggunakan neon glow atau gradient berlebihan.

---

## 11. RESPONSIVE

Minimal periksa:

375 × 812
390 × 844
768 × 1024
1280 × 800
1440 × 900

Pastikan:

- tidak horizontal overflow
- gambar tidak rusak
- text tidak bertabrakan
- button tetap terlihat
- card tidak keluar viewport
- navbar aman
- mobile tidak hanya menjadi desktop yang diperkecil

---

## 12. CODE QUALITY

Gunakan kode yang:

- sederhana
- mudah dipahami
- konsisten dengan project
- tidak duplikatif
- tidak over-engineered

Jangan membuat abstraction baru jika tidak diperlukan.

Jangan menambahkan dependency baru tanpa alasan.

---

## 13. VERIFICATION

Setelah perubahan signifikan:

jalankan:

npm run build

npm run lint

dan jika relevan:

git diff --check

Jika perubahan UI:

jalankan production preview dan cek browser.

Jangan menyatakan selesai hanya karena build berhasil.

UI harus diperiksa secara visual.

---

## 14. SCOPE CONTROL

Kerjakan hanya scope yang diminta user.

Jika user meminta Landing Page:

jangan redesign Admin.

Jika user meminta UI:

jangan mengubah data model.

Jika user meminta performance:

jangan mengubah business logic kecuali diperlukan.

Jangan melakukan perubahan unrelated.

---

## 15. HANDOFF DOCUMENTATION

Setelah melakukan perubahan signifikan, dokumentasikan:

- file yang berubah
- perubahan yang dilakukan
- alasan perubahan
- hasil build
- hasil lint
- masalah yang masih ada
- task berikutnya

Gunakan:

.codex/handoff/CURRENT_STATE.md
.codex/handoff/CHANGELOG.md
.codex/handoff/NEXT_TASK.md

Jangan menghapus history agent sebelumnya.

---

## 16. IMPORTANT RULE

Jika informasi dari handoff berbeda dengan kode aktual:

prioritaskan kode aktual sebagai source of truth.

Namun jelaskan perbedaannya sebelum melakukan perubahan besar.

Jangan menebak.

Jangan mengarang implementasi yang belum ada.

---

## 17. WORK STYLE

Sebelum coding:

DISCOVER → UNDERSTAND → PLAN → IMPLEMENT → VERIFY

Jangan langsung coding sebelum memahami perubahan agent sebelumnya.

Setelah implementasi:

BUILD → LINT → TEST → REVIEW

Jika hasil visual belum sesuai, lakukan iterasi.

Jangan menyatakan task selesai hanya karena tidak ada error syntax.

---

## 18. FINAL REPORT

Setelah task selesai, laporkan secara ringkas:

### Files Changed
File yang diubah.

### Changes
Perubahan utama.

### Preserved
Fitur/perubahan lama yang tetap dipertahankan.

### Verification
Build, lint, test, browser check.

### Remaining Issues
Masalah yang masih tersisa.

Jangan menyembunyikan masalah yang belum selesai.