# TRANSFER MEMORY & HANDOFF — PROJECT PINTAR

Dokumen ini berisi kondisi aktual terbaru project **PINTAR (Pelindo Internship & Talent Administration Resource)** untuk AI Agent berikutnya agar dapat langsung melanjutkan pekerjaan tanpa mengulang atau merusak fitur yang sudah berjalan.

---

## 1. Identitas & Aturan Bisnis Utama
- **Project:** PINTAR — Pelindo Internship & Talent Administration Resource
- **Lokasi:** `D:\pintar`
- **Tujuan:** Sistem pendataan dan administrasi peserta magang yang **sudah diterima** di PT Pelabuhan Indonesia (Persero) Regional 1 Cabang Dumai.
- **Bukan Rekrutmen:** Gunakan istilah *pendataan, data peserta, lengkapi data, data magang, administrasi*. Hindari istilah *pendaftaran, lamaran, seleksi, approval*.

---

## 2. Teknologi & Lingkungan Lokal Aktual
- **Frontend:** React 19 + Vite 8 + Tailwind CSS v4 (`D:\pintar`).
- **Backend:** Laravel (`D:\pintar\backend\`) dengan MySQL `pintar_db` via Laragon.
  - **PHP:** `php` default di PATH sistem masih `8.2.23`, sedangkan `backend/` membutuhkan **PHP >= 8.4.1**. Gunakan binary PHP Laragon:
    `C:\Users\LENOVO\Downloads\laragon-6.0-minimal\laragon-6.0-minimal\bin\php\php-8.4.12-nts-Win32-vs17-x64\php.exe`
  - **Ekstensi:** `pdo_sqlite` dan `sqlite3` sudah diaktifkan di `php.ini` PHP 8.4.12 sehingga `php artisan test` berjalan penuh.
  - **Database:** `pintar_db` di MySQL 8.0.30 Laragon (7 migrasi sudah `Ran`). `backend/.env` aman ter-ignore oleh `backend/.gitignore`.

---

## 3. Status Git Terakhir
- **Branch aktif:** `main`
- **Commit checkpoint terakhir:** `ff1623c` (`checkpoint: integrasi backend laravel, onboarding peserta, dan perbaikan lint`)
- **Working tree saat ini:** Memiliki perubahan lokal yang belum di-commit (termasuk restrukturisasi folder `src/features/admin/`, `src/features/auth/`, `src/features/user/`, `src/components/ui/`, serta pembaruan `src/App.jsx`, `src/components/AdminPage.jsx`, dan `src/index.css`).
- **Aturan:** Jangan melakukan `git reset --hard`, `git clean`, atau `commit`/`push` tanpa persetujuan eksplisit dari pemilik project.

---

## 4. Perubahan & Perbaikan yang Sudah Diselesaikan
1. **Audit & Perbaikan Lint:**
   - Membersihkan 4 warning `oxlint` di `AttendancePage.jsx` dan `ParticipantPage.jsx` (`0 warnings, 0 errors`).
2. **Perbaikan Redirect Landing Page (`/`):**
   - Menghapus `pathname === '/'` dari kondisi redirect otomatis di `src/App.jsx` agar user yang sudah login tetap bisa mengakses `/` tanpa terpental ke `/peserta`.
3. **Global Design System & UI Primitives:**
   - Menambahkan CSS Design Tokens (`--pintar-primary: #16466b`, `--pintar-secondary: #315e8b`, status colors, radius, shadow, transitions, `:focus-visible`) dan utility classes (`.pintar-card`, `.pintar-input`, `.pintar-btn`, `.pintar-badge`) di `src/index.css`.
   - Membuat komponen reusable di `src/components/ui/PintarPrimitives.jsx` (`PintarCard`, `PintarButton`, `PintarBadge`).
4. **Pembaruan Tampilan Admin Dashboard:**
   - Memperbarui tampilan sidebar, banner dashboard biru, dan kartu statistik di `src/components/AdminPage.jsx` tanpa mengubah struktur atau logika bisnisnya.

---

## 5. Logika Bisnis Kritis (Jangan Diubah Tanpa Izin)
- **Absensi Dua Tahap (WIB / `Asia/Jakarta`):**
  - Senin–Kamis: batas Check-in `07.45 WIB`, Check-out mulai `17.03 WIB`.
  - Jumat: batas Check-in `07.30 WIB`, Check-out mulai `16.30 WIB`.
  - Sabtu–Minggu: bukan hari kerja biasa.
  - Status `Cabut` hanya ditetapkan mulai `00.00 WIB` hari berikutnya jika Check-in ada tetapi Check-out tidak ada.
  - Validasi GPS radius kantor: `50 meter` + alur QR Code.

---

## 6. Perintah Verifikasi Standar
Selalu jalankan verifikasi berikut setelah melakukan perubahan:
- Frontend: `npm test`, `npm run build`, `npm run lint`
- Backend (menggunakan PHP 8.4.12 Laragon):
  `& "C:\Users\LENOVO\Downloads\laragon-6.0-minimal\laragon-6.0-minimal\bin\php\php-8.4.12-nts-Win32-vs17-x64\php.exe" artisan test`
- Untuk menjalankan server lokal agar bisa diakses browser:
  - MySQL Laragon aktif
  - Backend: `php artisan serve --host=127.0.0.1 --port=8000` (pakai PHP 8.4.12)
  - Frontend: `npm run dev`
