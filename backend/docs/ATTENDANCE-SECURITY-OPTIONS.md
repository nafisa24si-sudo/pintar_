# Opsi pengamanan QR dan lokasi absensi

Dokumen ini adalah analisis, bukan perubahan terhadap alur absensi saat ini. QR pada ID Card dan proses scan admin tetap dipertahankan sampai ada persetujuan perubahan business logic.

## Risiko yang terverifikasi

- QR statis berisi identifier yang dapat difoto atau disalin.
- Request scan hanya dapat dilakukan oleh role admin dan memakai waktu server.
- Unique index mencegah dua record untuk peserta, tanggal, dan tahap yang sama.
- Nilai jarak GPS berasal dari browser. Nilai tersebut dapat dimanipulasi dan tidak cukup menjadi bukti lokasi.
- Kamera fisik, GPS nyata, replay lintas perangkat, dan concurrent load belum diuji end-to-end.

## Alternatif

| Alternatif | Dampak pada ID Card cetak | Dampak pengguna/perangkat | Kekuatan dan risiko |
| --- | --- | --- | --- |
| QR statis + kontrol scanner | Tidak berubah | Paling sederhana | Tetap rentan penyalinan dan replay; cocok hanya untuk lingkungan lokal/terkendali |
| QR statis + nonce server berumur pendek saat scan | QR cetak tetap dapat dipertahankan | Scanner harus online dan meminta challenge; operator mengikuti satu langkah tambahan | Mengurangi replay, tetapi identifier awal tetap dapat diketahui |
| QR dinamis di portal peserta + challenge server | QR cetak tetap untuk identitas/ID Card | Peserta perlu membuka portal atau perangkat kedua | Lebih kuat terhadap salin ulang; menambah ketergantungan jaringan dan dukungan perangkat |
| Scanner terdaftar + token perangkat + server nonce | ID Card dapat tetap menjadi pemicu scan | Perangkat scanner harus diprovisioning dan dipantau | Kontrol operasional kuat; membutuhkan manajemen perangkat dan recovery |
| Validasi lokasi dari perangkat terkelola/geofence jaringan | ID Card tidak berubah | Membutuhkan kebijakan perangkat/lokasi dan fallback manual | GPS browser tetap bukan bukti kriptografis; berisiko false reject di area tertutup |

## Rekomendasi sebelum publik

Gunakan challenge/nonce server berumur pendek, batasi nonce pada satu peserta dan satu tahap, simpan waktu server, pertahankan unique constraint, dan audit actor scanner. Perlakukan lokasi browser sebagai sinyal tambahan saja. Untuk kebutuhan bukti lokasi, sepakati perangkat scanner terdaftar atau kontrol jaringan/fisik yang dapat diaudit. Perubahan ini memerlukan persetujuan business owner karena mengubah operasional scan dan perangkat yang digunakan.

## Matriks akses saat ini

| Aktivitas | Tamu | Peserta | Admin |
| --- | --- | --- | --- |
| Registrasi akun | Ya, langsung aktif | Tidak perlu | Tidak diperlukan |
| Melihat data peserta privat | Tidak | Record sendiri | Semua record sesuai endpoint |
| Melengkapi profil | Tidak | Akun sendiri tanpa profil | Tidak melalui alur peserta |
| Mengubah ID/kode/role | Tidak | Ditolak server | Diizinkan melalui endpoint admin yang tersedia |
| Scan absensi | Tidak | Ditolak endpoint scanner | Diizinkan, rate limited |
| Melihat riwayat absensi | Tidak | Record sendiri | Semua record |
| Review izin | Tidak | Tidak | Ya |
