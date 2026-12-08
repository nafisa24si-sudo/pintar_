# PINTAR

Aplikasi pendataan dan administrasi peserta magang berbasis React, Vite, dan Tailwind CSS.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Untuk data peserta dan absensi, jalankan MySQL Laragon serta Laravel API di `backend` pada `127.0.0.1:8000` sebelum membuka Vite. Atur kredensial MySQL di `backend/.env`; jangan menaruhnya di frontend.

```powershell
Set-Location backend
php artisan serve --host=127.0.0.1 --port=8000
```

Kemudian, di terminal lain:

```bash
npm run dev
```

API menggunakan MySQL `pintar_db`. Pada instalasi baru, buat database dan akun khusus dengan akses minimum, salin `backend/.env.example` ke `backend/.env`, isi kredensial akun tersebut, lalu jalankan `php artisan migrate`. PHP 8.3 atau lebih baru diperlukan; gunakan PHP Laragon 8.4.12.

Saat database masih kosong, data peserta dan absensi lama dari localStorage diimpor satu kali. Setelah impor, data server menjadi sumber utama dan localStorage tetap menjadi cache browser. Jika API tidak tersedia, cache masih dapat dibaca tetapi perubahan peserta/absensi tidak akan disimpan. Akun dan sesi peserta kini dikelola Laravel; pengajuan izin dan pengingat masih lokal.

## Struktur project

- `src/App.jsx` mengatur navigasi, shell halaman, dan alur sesi antarmuka.
- `src/features/participant-onboarding/` mengelompokkan login/registrasi akun peserta, kompatibilitas akun lama, dan formulir lengkapi data.
- `src/components/` berisi komponen halaman/admin/absensi yang dipakai lintas alur.
- `src/services/pintarApi.js` menjadi satu klien React untuk komunikasi dengan Laravel.
- `backend/routes/web.php` menangani sesi akun peserta dan perlindungan CSRF; `backend/routes/api.php` memuat API data lama.
- `backend/app/Http/Controllers/Api/` berisi handler API, `backend/app/Models/` berisi relasi model, dan `backend/database/migrations/` mendefinisikan skema.
- `tests/` dan `backend/tests/` menyimpan tes frontend/API dan tes Laravel.

## Alur akun dan data peserta

1. Peserta membuat akun menggunakan email dan kata sandi di `/buat-akun`. Akun tersimpan di MySQL dengan hash kata sandi dan sesi Laravel.
2. Setelah akun berhasil dibuat, aplikasi langsung membuka `/lengkapi-data`. Akun baru belum menjadi data peserta sampai profil selesai dilengkapi.
3. Email profil dikunci agar sama dengan email akun. Laravel membuat ID/kode peserta dan menautkan profil ke akun.
4. Setelah profil tersimpan, peserta masuk ke `/peserta`. Login berikutnya memakai akun server; sesi tidak lagi bergantung pada kredensial localStorage.
5. Untuk akun lama, masuk dari browser yang masih menyimpan kredensial lama agar akun dapat ditautkan ke profil tersimpan. Data peserta dan absensi lama tidak dihapus.

QR lama `/?daftar=magang` tetap berlaku dan kini memulai alur buat akun terlebih dahulu. Registrasi akun saat ini terbuka dan belum memakai verifikasi email; tetap jalankan API/MySQL hanya di `127.0.0.1` untuk pengembangan. Sebagian API lama (bootstrap, pembacaan/perubahan data admin, dan absensi) belum dilindungi autentikasi, sehingga sistem belum siap untuk deployment publik atau data privat.

Pemindaian QR memerlukan izin kamera browser dan koneksi aman (HTTPS atau `localhost`). Pendataan dapat dibuka lewat tombol di beranda atau QR pendataan.

## Absensi QR

Admin membuka menu **Absensi** untuk memindai QR, melihat riwayat, rekap kedisiplinan, memproses izin/sakit, meninjau peringatan, dan melihat diagram radius kantor. ID Card menampilkan QR yang berisi kode peserta, bukan data pribadi. Admin mengonfirmasi catatan setelah melihat identitas yang ditemukan; kode peserta juga dapat dimasukkan manual. Peserta masuk melalui `/login`; halaman `/peserta` menampilkan kehadiran, riwayat, pengajuan izin/sakit, ID Card, dan profil akun tersebut.

Menu **Sertifikat** peserta memakai record peserta yang dipilih berdasarkan `participantId` dari sesi login. Komponen sertifikat yang sama digunakan untuk preview dan cetak; Admin tetap memakai direktori sertifikat seluruh peserta. Nomor sertifikat berasal dari record peserta yang ada, dan tidak dibuat otomatis jika belum tersedia.

Status kehadiran memakai waktu WIB: hadir tepat waktu sampai pukul 07.45 Senin–Kamis atau 07.30 Jumat; setelah batas tersebut status menjadi terlambat. Peserta yang belum memiliki catatan berstatus belum absen, izin yang disetujui admin berstatus izin, dan tanggal kerja lampau tanpa catatan atau izin dihitung tidak hadir. Akhir pekan tidak menerima absensi. Pengingat browser tersedia lima menit sebelum mulai, saat mulai, dan setelah batas masuk; browser harus tetap terbuka.

Catatan absensi menggunakan key `pintar-attendance` sebagai cache browser dan disinkronkan ke MySQL melalui API Laravel. Pengajuan izin dan peringatan tetap disimpan lokal. Persentase kehadiran menggunakan jumlah hari hadir dibagi hari kerja terjadwal setelah pengajuan disetujui. Bukti izin/sakit bersifat opsional dan dibatasi 1 MB.

Autentikasi peserta sekarang memakai sesi server Laravel, tetapi belum ada verifikasi email atau pemulihan kata sandi. Login Admin masih memakai kredensial demo lokal. API data lama belum seluruhnya memiliki autentikasi/otorisasi dan hanya layak dijalankan untuk pengembangan di loopback, bukan deployment publik atau data privat. Untuk produksi dibutuhkan verifikasi identitas, otorisasi per peserta/admin, dan validasi waktu/lokasi yang tepercaya.

Konfirmasi absensi meminta lokasi perangkat dan hanya diterima dalam radius 50 meter dari pin kantor Pelindo Regional 1 Dumai. Jarak hasil GPS ditampilkan kepada admin. Browser harus mengizinkan akses lokasi dan aplikasi harus dibuka lewat HTTPS atau `localhost`. Pemeriksaan lokasi, penghitungan status, dan peringatan aktivitas berjalan di browser; waktu perangkat tidak dapat diverifikasi secara tepercaya tanpa backend. Diagram peta bersifat skematis dan pemeriksaan jarak menggunakan koordinat kantor.

Pemindaian QR bukan bukti identitas orang yang memegang kartu. Selfie tidak diwajibkan. Waktu absensi sekarang dicatat API berdasarkan jam server lokal, tetapi server masih berjalan pada komputer pengembangan dan dapat dimanipulasi oleh pemilik perangkat. Pemeriksaan jarak GPS tetap menerima angka dari browser dan bukan validasi lokasi yang aman. Jangan gunakan sebagai satu-satunya kontrol kehadiran atau unggah bukti sensitif sebelum autentikasi dan kebijakan penyimpanan ditetapkan.