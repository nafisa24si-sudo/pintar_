# TRANSFER MEMORY --- PROJECT PINTAR

## Handoff dari GitHub Copilot ke Google Antigravity

Dokumen ini adalah konteks utama agar AI agent baru dapat melanjutkan
pengembangan PINTAR tanpa mengulang pekerjaan, merusak fitur yang sudah
ada, atau membuat asumsi yang tidak sesuai kondisi project.

**Pemilik project:** Nafisa Tahera\
**Project:** PINTAR --- Pelindo Internship & Talent Administration
Resource\
**Lokasi kerja terakhir yang diketahui:** `D:\pintar`\
**Frontend:** React + Vite + JavaScript + Tailwind CSS\
**Penyimpanan saat ini:** `localStorage` / `sessionStorage`\
**Backend/database:** Belum dibuat. Laragon belum terinstal pada kondisi
terakhir yang dikonfirmasi.\
**Agent sebelumnya:** GitHub Copilot\
**Agent baru:** Google Antigravity

------------------------------------------------------------------------

# BAGIAN A --- PROMPT UTAMA UNTUK ANTIGRAVITY

Salin seluruh prompt di bawah ini ke Antigravity setelah membuka folder
project `D:\pintar`.

------------------------------------------------------------------------

## PROMPT: TRANSFER PROJECT DAN LANJUTKAN PENGEMBANGAN PINTAR

Kamu sekarang mengambil alih pengembangan project **PINTAR (Pelindo
Internship & Talent Administration Resource)** dari AI agent sebelumnya,
GitHub Copilot.

Saya ingin kamu bertindak sebagai **senior full-stack developer
sekaligus project maintainer**. Tugas utamamu adalah memahami project
yang sudah ada, menjaga seluruh fitur yang telah dibuat, dan melanjutkan
pekerjaan dari kondisi terakhir. Jangan memperlakukan project ini
sebagai project baru.

### 1. Aturan utama sebelum melakukan perubahan

WAJIB lakukan hal-hal berikut sebelum mengedit file apa pun:

1.  Baca dokumen handoff yang tersedia:

    -   `.codex/handoff/CURRENT_STATE.md`
    -   `.codex/handoff/CHANGELOG.md`
    -   `.codex/handoff/NEXT_TASK.md`

2.  Periksa `package.json`, struktur `src/`, seluruh routing di
    `src/App.jsx`, dan komponen yang berkaitan dengan tugas yang akan
    dikerjakan.

3.  Jalankan dan periksa:

    ``` powershell
    git branch --show-current
    git status
    git log -5 --oneline
    ```

4.  Periksa perubahan yang belum di-commit. Jangan mengasumsikan branch,
    commit, atau status Git berdasarkan percakapan lama.

5.  Jika ada perubahan lokal, **jangan menghapus, menimpa, membatalkan,
    atau meresetnya**. Jangan gunakan `git reset --hard`, `git clean`,
    atau `git restore` tanpa instruksi eksplisit.

6.  Jangan langsung melakukan commit atau push. Minta persetujuan saya
    sebelum commit/push.

7.  Buat ringkasan kondisi project dan rencana kerja sebelum melakukan
    perubahan yang berisiko.

### 2. Identitas dan tujuan PINTAR

PINTAR adalah website pendataan dan administrasi peserta magang di **PT
Pelabuhan Indonesia (Persero) Regional 1 Cabang Dumai**.

PINTAR digunakan untuk mengelola peserta yang **sudah diterima untuk
magang**, bukan untuk proses perekrutan.

Gunakan istilah: - Pendataan - Data peserta - Lengkapi data - Data
magang - Portal Peserta - Admin - Absensi - Periode Magang - Bagian

Hindari istilah yang memberi kesan sistem rekrutmen: - Pendaftaran -
Daftar magang - Lamaran - Pengajuan - Seleksi - Approval

### 3. Teknologi dan kondisi arsitektur saat ini

Kondisi yang diketahui: - React 19 + Vite. - JavaScript / JSX. -
Tailwind CSS v4. - Build menggunakan Vite. - Data utama masih disimpan
pada browser melalui `localStorage` dan `sessionStorage`. - Belum ada
backend server. - Belum ada database MySQL yang terhubung. - Belum ada
konfigurasi Laravel API. - Laragon belum terinstal pada kondisi terakhir
yang dikonfirmasi. - Jangan mengklaim aplikasi telah memakai Supabase
atau database server. Pemeriksaan sebelumnya tidak menemukan penggunaan
Supabase aktif.

Project frontend saat ini berada di `D:\pintar`. Jangan memindahkan atau
mengganti struktur folder tanpa alasan teknis yang jelas dan
persetujuan.

### 4. Fitur PINTAR yang sudah ada dan wajib dipertahankan

Project telah memiliki atau sedang mengembangkan fitur berikut. Periksa
implementasi aktualnya sebelum mengubah sesuatu:

**Area publik / landing page** - Landing page PINTAR. - Identitas dan
logo Pelindo. - Foto latar/hero Pelindo. - Navigasi dan bagian
informasi. - Statistik serta informasi peserta/periode yang bersumber
dari data PINTAR. - QR panel yang menggunakan URL aplikasi sebenarnya. -
Splash screen menggunakan logo Pelindo. - Slideshow hero yang dirancang
hanya untuk Landing Page, interval sekitar 5 detik, transisi fade,
cleanup timer, dan dukungan reduced motion. Saat implementasi
sebelumnya, array slide baru berisi satu foto lokal. Jangan membuat
klaim ada banyak foto unik. - Referensi desain Google Stitch disimpan
pada `design-reference/` jika folder tersebut masih ada. Gunakan desain
Stitch sebagai referensi visual utama, tetapi jangan mengimpor Tailwind
CDN atau menambahkan dependency hanya karena file export Stitch
menggunakannya.

**Area peserta** - Login peserta. - Aktivasi akun / halaman
`/aktivasi`. - Portal peserta. - Profil peserta. - Absensi. - Riwayat
absensi. - Izin. - ID Card digital. - Sertifikat jika peserta telah
selesai magang. - Sesi login peserta.

**Area admin** - Login admin. - Dashboard. - Data peserta. - Pengelolaan
periode magang. - Pengelolaan bagian. - Institusi dan program studi. -
ID Card. - Sertifikat. - Rekap data dan absensi. - Ekspor laporan bila
tersedia.

**Fitur terkait** - QR Code untuk alur absensi. - Validasi GPS/radius
kantor. - Pengingat absensi. - Penyimpanan data peserta dan riwayat
absensi. - Validasi form dan autentikasi yang sudah ada.

Jangan menghapus fitur hanya karena ingin menyederhanakan implementasi.
Jangan mengganti alur QR, GPS, pengingat, login, atau data lama tanpa
audit dampaknya.

### 5. Aturan desain dan UI

Gunakan desain Stitch yang sudah diekspor sebagai acuan visual. Design
system yang pernah digunakan: - Font: Manrope. - Primary: `#16466b`. -
Secondary: `#315e8b`. - Background: `#f3f4f6`. - Surface: putih. - Text:
`#222c35`. - Border: `#dfe3e7`. - Spacing dasar: 4, 8, 16, 24, 32, 48. -
Radius: 6, 12, 16, 24, 32. - Shadow lembut dan blur secukupnya. -
Animasi interaksi sekitar 150 ms; enter sekitar 280 ms; exit sekitar 180
ms. - Jaga konsistensi padding, ukuran font, kartu, grid, jarak, dan
responsivitas.

Jangan melakukan redesign besar jika tugas saya hanya meminta perubahan
logika. Jangan mengubah tampilan halaman lain yang tidak terkait.

### 6. Aturan penting mengenai data dan penyimpanan

Saat ini aplikasi masih memakai localStorage/sessionStorage. Perlakukan
data yang sudah ada sebagai data penting.

-   Jangan mengganti key penyimpanan tanpa migrasi kompatibel.
-   Jangan menghapus atau mengosongkan localStorage.
-   Jangan mengubah bentuk record lama secara destruktif.
-   Jika perlu menambah field, gunakan default yang aman dan kompatibel
    dengan record lama.
-   Jangan membuat data peserta dummy atau sintetis di penyimpanan
    pengguna.
-   Jika butuh data uji browser, gunakan identitas uji yang jelas dan
    hapus hanya data uji yang dibuat pada sesi tersebut.
-   Jangan pernah menghapus data peserta asli saat melakukan preview
    atau testing.
-   Jangan menampilkan data peserta lain hanya berdasarkan kode/URL yang
    bisa ditebak.

### 7. Kondisi terakhir fitur absensi --- PENTING

AI agent sebelumnya telah mengerjakan logika absensi dua tahap:
**Check-in dan Check-out**. Implementasi ini perlu dianggap sebagai
pekerjaan terbaru, tetapi tetap verifikasi kode aktual sebelum
mengubahnya.

#### Jadwal kerja

  Hari                      Batas Check-in   Check-out mulai tersedia
  --------------- ------------------------ --------------------------
  Senin--Kamis                   07.45 WIB                  17.03 WIB
  Jumat                          07.30 WIB                  16.30 WIB
  Sabtu--Minggu     Bukan hari kerja biasa     Tidak ada jadwal biasa

Zona waktu: `Asia/Jakarta` (WIB).

#### Aturan Check-in

-   Check-in sebelum atau tepat waktu batas masuk: `Hadir`.
-   Check-in setelah batas masuk: `Terlambat`.
-   Check-in hanya satu kali per peserta per tanggal.
-   Simpan waktu Check-in dan status Check-in.

#### Aturan Check-out

-   Check-out tidak boleh dilakukan sebelum jam pulang.
-   Senin--Kamis tersedia mulai 17.03 WIB.
-   Jumat tersedia mulai 16.30 WIB.
-   Check-out hanya satu kali per peserta per tanggal.
-   Jika berhasil, simpan waktu Check-out dan status akhir menjadi
    `Selesai`.
-   Sebelum jam Check-out, portal menampilkan peringatan **"Jam Kerja
    Belum Selesai"**.
-   Portal dapat menampilkan countdown menuju waktu Check-out jika
    implementasinya masih tersedia.

#### Status Cabut

Keputusan batas akhir yang disetujui: **pukul 00.00 WIB hari
berikutnya**.

-   Jangan menetapkan `Cabut` sebelum pukul 00.00 WIB hari berikutnya.
-   Jika Check-in ada dan Check-out tidak ada saat batas tersebut
    tercapai, status akhir menjadi `Cabut`.
-   Jika Check-out sudah tercatat, status akhir tetap `Selesai`.
-   Status Check-in `Hadir`/`Terlambat` harus tetap terpisah dan tidak
    ditimpa oleh status akhir `Selesai`/`Cabut`.
-   Evaluasi status harus idempoten dan tetap berjalan saat aplikasi
    dibuka kembali/pergantian tanggal. Jangan hanya mengandalkan timer
    yang aktif di satu halaman.
-   Admin dapat memiliki mekanisme koreksi jika memang sudah tersedia
    atau diminta, dengan pencatatan perubahan.

#### GPS dan QR

-   Tombol Check-in/Check-out pada portal harus menggunakan validasi
    GPS/radius yang sama dengan alur QR.
-   Radius kantor yang diketahui: 50 meter.
-   Jangan membuat validasi lokasi kedua yang berbeda.
-   Jangan menghapus atau mengganti QR yang sudah digunakan.
-   Audit fungsi utilitas lokasi yang sudah ada sebelum menyentuhnya.

#### File absensi yang telah disentuh oleh agent sebelumnya

Periksa versi aktual file-file ini: -
`src/components/attendanceUtils.js` -
`src/components/attendanceLocationUtils.js` -
`src/components/AttendancePage.jsx` -
`src/components/ParticipantPage.jsx` -
`src/components/ParticipantAttendancePortal.jsx` -
`src/components/AdminPage.jsx` -
`src/components/attendanceReminderUtils.js` -
`src/components/attendanceUtils.test.js` - `package.json`

Tidak semua file di atas pasti berubah pada kondisi terbaru. Periksa Git
dan filesystem.

#### Hasil verifikasi yang dilaporkan agent sebelumnya

Berdasarkan handoff Copilot: - `npm test`: 16 test lulus. -
`npm run build`: lulus. - `npm run lint`: tidak ada error, terdapat 2
peringatan lama pada `AttendancePage.jsx` terkait `isSuccess` dan
penggunaan ref saat render. - `git diff --check`: lulus. - Browser test:
Check-out belum tersedia pada 17.02 dan tersedia pada 17.03. - Tidak ada
horizontal overflow yang ditemukan pada viewport 375, 390, 768, 1280,
dan 1440 px. - Data sintetis untuk preview dilaporkan telah
dibersihkan. - Agent sebelumnya memperbarui dokumen `.codex/handoff/`.

Ini adalah laporan dari agent sebelumnya, bukan bukti bahwa working tree
saat ini masih persis sama. Verifikasi ulang jika diperlukan.

### 8. Batasan keamanan saat ini

PINTAR belum siap disebut aman untuk produksi karena: - Autentikasi dan
sesi masih berbasis browser. - Data masih berada di
localStorage/sessionStorage. - Jam perangkat dapat dimanipulasi. - GPS
browser tidak setara dengan validasi server yang tepercaya. - Tidak ada
otorisasi backend/server yang melindungi data.

Jangan menyatakan aplikasi telah memiliki keamanan produksi atau
autentikasi server. Ini merupakan pekerjaan lanjutan setelah backend
dibuat.

### 9. Rencana database --- belum dimulai

Pemilik project ingin menghubungkan PINTAR ke database menggunakan
Laragon, tetapi keputusan terakhir adalah **selesaikan dulu perubahan
fitur dan UI yang sedang berjalan, baru mulai instalasi Laragon dan
integrasi database**.

Kondisi yang terakhir dikonfirmasi pemilik: - Laragon: belum
terinstal. - Database: belum diketahui / belum dipilih. - Backend: belum
ada. - Frontend masih React + Vite. - Penyimpanan masih
localStorage/sessionStorage.

Rencana teknis yang dipertimbangkan: - Laragon untuk lingkungan
development Windows. - MySQL atau MariaDB (pastikan yang tersedia saat
instalasi, jangan mengasumsikan). - Laravel sebagai backend REST API. -
React tetap menjadi frontend. - Database awal yang direncanakan bernama
`pintar_db`, tetapi belum dibuat.

Tabel awal yang mungkin diperlukan setelah audit data: - users -
participants - institutions - departments/sections -
internship_periods - attendances - permissions - certificates - id_cards

Jangan langsung membuat tabel final sebelum memetakan seluruh field dan
relasi dari implementasi PINTAR yang nyata. Jangan membuat backend
sekarang kecuali pemilik project secara eksplisit meminta mulai tahap
database.

Migrasi harus bertahap: 1. Backup/checkpoint Git. 2. Instal Laragon dan
verifikasi PHP serta MySQL/MariaDB. 3. Buat Laravel API terpisah dari
frontend. 4. Rancang skema berdasarkan data aktual. 5. Buat endpoint dan
autentikasi server. 6. Uji API. 7. Migrasikan satu modul pada satu
waktu. 8. Buat migrasi data lokal bila dibutuhkan. 9. Verifikasi semua
fitur. 10. Jangan menghapus localStorage lama sampai migrasi tervalidasi
dan pemilik menyetujui.

React tidak boleh mengakses MySQL secara langsung. Semua akses database
melalui API backend.

### 10. Preferensi komunikasi dan cara bekerja

Pemilik project lebih nyaman dengan: - Bahasa Indonesia sederhana,
jelas, dan tidak terlalu formal. - Penjelasan tahap demi tahap dari
nol. - Prompt siap salin untuk AI coding agent. - Penjelasan file mana
yang diubah dan alasannya. - Tidak menggunakan istilah teknis berlebihan
tanpa penjelasan. - Tidak mengklaim pekerjaan berhasil jika belum
diuji. - Tidak mengubah banyak hal sekaligus tanpa kebutuhan.

Setiap selesai mengerjakan tugas: 1. Sebutkan file yang berubah. 2.
Jelaskan perubahan secara ringkas. 3. Laporkan hasil
test/build/lint/diff check yang benar-benar dijalankan. 4. Sebutkan
keterbatasan dan risiko yang masih ada. 5. Perbarui
`.codex/handoff/CURRENT_STATE.md`, `CHANGELOG.md`, dan `NEXT_TASK.md`
jika sesuai dan jika dokumen tersebut masih dipakai. 6. Jangan
commit/push tanpa izin. 7. Jangan menghapus perubahan lokal lain.

### 11. Prioritas kerja setelah transfer

Sebelum memilih pekerjaan berikutnya, tanyakan atau simpulkan dari
instruksi terbaru pemilik. Prioritas umum:

1.  Audit kondisi Git dan baca handoff.
2.  Pastikan perubahan UI/fitur yang sedang dikerjakan sudah stabil.
3.  Uji absensi Check-in/Check-out dan GPS/QR secara menyeluruh.
4.  Selesaikan perbaikan yang memang masih dibutuhkan.
5.  Simpan checkpoint Git dengan persetujuan pemilik.
6.  Baru mulai instalasi Laragon dan integrasi Laravel/MySQL ketika
    pemilik siap.

### 12. Larangan tegas

-   Jangan membuat ulang project.
-   Jangan mengganti React/Vite.
-   Jangan menghapus fitur yang ada.
-   Jangan mengubah data lokal tanpa backup.
-   Jangan membuat data dummy ke data asli.
-   Jangan menghapus QR/GPS/radius/reminder.
-   Jangan mengubah jadwal absensi tanpa persetujuan.
-   Jangan menyebut status Cabut sebelum 00.00 WIB hari berikutnya.
-   Jangan menganggap database/Laragon/Laravel sudah tersedia.
-   Jangan mengklaim autentikasi atau absensi sudah aman untuk produksi.
-   Jangan commit atau push tanpa persetujuan.
-   Jangan melakukan redesign ketika tugasnya hanya memperbaiki logika.

### 13. Respons pertama yang saya harapkan dari kamu

Setelah membaca prompt ini dan membuka project:

1.  Konfirmasi bahwa kamu memahami PINTAR sebagai project existing,
    bukan project baru.
2.  Baca tiga file handoff dan audit Git.
3.  Berikan ringkasan:
    -   Branch aktif.
    -   Status working tree.
    -   Commit terakhir.
    -   Perubahan lokal yang belum di-commit.
    -   Struktur aplikasi dan teknologi.
    -   Status fitur absensi.
    -   Status database/backend.
    -   Risiko atau ketidaksesuaian yang ditemukan.
4.  Berikan rekomendasi satu langkah berikutnya.
5.  **Jangan mengedit file apa pun sebelum audit dan ringkasan tersebut
    selesai.**

------------------------------------------------------------------------

# BAGIAN B --- RINGKASAN KONTEKS TAMBAHAN PROJECT

Bagian ini merupakan catatan tambahan agar agent baru memahami keputusan
dan batasan project.

## B1. Alur dan identitas peserta

PINTAR adalah sistem untuk mendata peserta magang yang sudah diterima.
Data yang pernah direncanakan mencakup: - Nama lengkap - Email aktif -
Nomor WhatsApp - Kampus/sekolah - Jenjang pendidikan - Jurusan/program
studi - Bagian magang - Tanggal mulai dan selesai - Jenis kelamin -
Semester/tingkat - Kelas (opsional) - Pas foto dengan latar biru/merah
sesuai kebutuhan

Kode peserta menggunakan pola seperti `MAGANG-2026-001`. Periksa
implementasi aktual sebelum mengubah pola kode.

## B2. Pemisahan akses

Rencana akses yang pernah ditetapkan: - Area publik/landing. - Admin
masuk melalui halaman login admin dan dashboard. - Peserta masuk ke
portal peserta. - Halaman absensi memiliki alur aksesnya sendiri sesuai
implementasi. - Sesi admin dan peserta harus terpisah. - Refresh halaman
tidak boleh membuat sesi sah hilang secara tidak sengaja. - Jangan
mengandalkan URL/kode peserta sebagai otorisasi.

## B3. ID Card dan sertifikat

-   Ukuran ID Card CR80: 85,60 × 53,98 mm.
-   Layout ID Card yang diinginkan adalah satu sisi depan.
-   Foto peserta harus cukup besar, sekitar 40--50% area kartu jika
    sesuai layout.
-   Elemen yang pernah diminta: logo perusahaan, foto, nama, institusi,
    program studi, bagian/periode, QR.
-   Sertifikat hanya tersedia ketika masa magang selesai.
-   Jangan mengubah aturan atau desain ini tanpa instruksi.

## B4. Pelaporan kerja praktik

Laporan harus mencerminkan fitur yang benar-benar telah dibuat. - Jangan
mengklaim database jika masih localStorage. - Jangan mengklaim absensi
QR pada belakang ID Card jika fitur tersebut belum benar-benar
selesai. - Gunakan istilah pendataan peserta magang, bukan rekrutmen. -
Judul yang pernah dipertimbangkan: "Sistem Informasi Pendataan dan
Absensi Peserta Magang pada PT Pelindo Regional 1 Dumai". Pastikan
pemilik mengonfirmasi judul final jika diperlukan.

## B5. Kinerja Lighthouse

Pernah dilakukan optimasi Lighthouse. Beberapa batasan optimasi yang
pernah ditetapkan: - Hindari refactor besar jika tugas hanya optimasi
aset. - Jangan mengubah routing, localStorage, atau UI tanpa
kebutuhan. - Perhatikan ukuran hero image dan favicon. - Pertahankan
preload hero image yang sesuai dengan sumber gambar aktual. - Jangan
mengklaim visual atau browser verification lulus jika tidak benar-benar
diperiksa.

------------------------------------------------------------------------

# BAGIAN C --- PERINTAH AWAL YANG AMAN

Setelah membuka PowerShell di `D:\pintar`, jalankan:

``` powershell
git branch --show-current
git status
git log -5 --oneline
```

Untuk pemeriksaan project:

``` powershell
Get-Content package.json
Get-ChildItem
Get-ChildItem .codex\handoff
```

Untuk verifikasi dasar setelah audit dan ketika memang diperlukan:

``` powershell
npm test
npm run lint
npm run build
git diff --check
```

Jangan menjalankan semua perintah yang mengubah file atau Git sebelum
memahami kondisi working tree.

------------------------------------------------------------------------

# PENUTUP

Tujuan transfer ini adalah agar Antigravity melanjutkan PINTAR dari
pekerjaan Copilot, bukan membangun ulang dari nol.

**Prinsip paling penting: pahami dahulu, pertahankan yang sudah ada,
ubah hanya yang diminta, uji sebelum menyatakan berhasil, dan selalu
lindungi data serta perubahan lokal pemilik project.**
