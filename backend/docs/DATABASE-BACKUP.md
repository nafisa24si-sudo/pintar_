# Backup dan restore database PINTAR

## Backup lokal

```powershell
Set-Location D:\pintar\backend
.\scripts\backup-mysql.ps1
```

Script memverifikasi koneksi environment, mengambil snapshot InnoDB dengan `mysqldump`, menggunakan file konfigurasi sementara dengan ACL terbatas, lalu menghapus file kredensial sementara. Nama file memuat tanggal dan waktu, misalnya `pintar_db-20261217-090000.sql`. Direktori default `D:\pintar-backups` berada di luar repository, public root, dan datadir MySQL. Dump `mysqldump` memuat `DROP TABLE IF EXISTS`; jangan restore ke schema aktif atau schema yang berisi data.

Simpan salinan tambahan hanya di media penyimpanan perusahaan yang diizinkan. Jangan mengunggah data perusahaan ke cloud pribadi. Pastikan akses folder hanya untuk akun Windows yang berwenang dan administrator sistem.

## Uji restore terisolasi

Jangan menguji restore dengan menimpa database aktif. Gunakan instance MySQL sementara yang terpisah, bind hanya ke loopback, dan schema kosong khusus uji pada instance tersebut. Buat schema uji di instance sementara, restore file SQL ke schema itu, kemudian verifikasi tabel, migration, jumlah baris, dan konsistensi foreign key. Hentikan instance dan kelola datadir uji sesuai prosedur pengelolaan data perusahaan setelah verifikasi.

Uji lokal 2026-12-17 berhasil pada MySQL 8.4.3 terisolasi di `127.0.0.1:33317`: dump terbaru memulihkan 12 tabel InnoDB, 9 baris migration, foreign-key checks aktif, dan jumlah record bisnis cocok dengan snapshot. Instance uji sudah berhenti dan port tertutup. Datadir uji masih tersimpan di `D:\pintar-backups\pintar-restore-test-20261217-1005` dengan ACL terbatas; penghapusan otomatis ditolak kebijakan tool dan tidak dicoba ulang. Datadir itu bukan database aktif aplikasi.

Contoh alur pada instance uji yang sudah disetujui:

```powershell
# Jalankan di instance MySQL uji yang terpisah, bukan instance aktif PINTAR.
mysql --defaults-extra-file="C:\secure\mysql-test.cnf" -e "CREATE DATABASE pintar_restore_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci"
mysql --defaults-extra-file="C:\secure\mysql-test.cnf" --database=pintar_restore_test --execute="source D:/pintar-backups/pintar_db-YYYYMMDD-HHMMSS.sql"
```

File opsi MySQL harus dilindungi ACL Windows; jangan menaruh password dalam baris perintah atau repository. Sesuaikan lokasi file backup dengan file aktual.

## Jadwal dan retensi yang disarankan

### Jadwal otomatis lokal

- Task Scheduler `PINTAR-MySQL-Backup` dipasang pada 2026-12-17 untuk menjalankan `backend/scripts/backup-mysql.ps1` setiap hari pukul 22.00 WIB sebagai akun Windows aktif dengan privilege terbatas. Jika jadwal terlewat saat laptop mati atau pengguna belum login, task berjalan setelah pengguna login kembali (`StartWhenAvailable`).
- Task diuji langsung: `LastTaskResult=0`; dump baru bertimestamp berhasil dibuat di folder ACL-terbatas. Ini backup lokal, bukan salinan off-device atau pengganti media perusahaan.
- Retensi otomatis tidak menghapus file lama. Folder akan bertambah sampai kebijakan retensi disepakati dan proses prune diuji aman.

- Lokal selama pengembangan aktif: backup harian setelah perubahan data yang bermakna dan sebelum perubahan skema.
- Salin backup terenkripsi ke media perusahaan terpisah secara berkala sesuai kebijakan IT perusahaan.
- Simpan backup harian 14 hari, mingguan 8 minggu, dan bulanan 12 bulan hanya jika disetujui kebijakan retensi perusahaan.
- Lakukan uji restore terisolasi per kuartal dan sebelum rilis besar; catat waktu pemulihan serta hasil pemeriksaan.
- Untuk production, atur backup otomatis pada host/database production, bukan pada laptop Laragon.

## Migration dengan akun administrator sementara

Migration schema tidak boleh dijalankan memakai `pintar_runtime`. Gunakan akun administrator MySQL yang sudah tersedia hanya melalui prompt interaktif, lalu jalankan dari PowerShell lokal:

```powershell
Set-Location D:\pintar\backend
.\scripts\run-migrations-with-admin.ps1 -MigrationUser root
```

Script meminta password secara interaktif, tidak menulisnya ke repository, lalu menghapus environment variable setelah selesai. Laravel tetap memakai `pintar_runtime`; kredensial administrator tidak masuk `.env`, command history, atau Git. Jangan reset password root secara paksa.
