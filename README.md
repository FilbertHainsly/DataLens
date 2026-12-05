# DataLens — Dataset Quality Studio

**Periksa, validasi, dan bersihkan dataset CSV sebelum digunakan untuk machine learning atau analisis data.**

DataLens adalah aplikasi web berbasis Next.js dan TypeScript yang membantu pengguna memahami struktur dataset, menemukan masalah kualitas, dan menyiapkan hasil pembersihan secara terkontrol. Seluruh pemrosesan dataset dilakukan di browser.

## Tujuan proyek

Dataset yang memiliki nilai kosong, baris duplikat, atau label tidak konsisten dapat mengganggu analisis dan proses pelatihan model. DataLens menyediakan alur untuk:

- Memahami kelengkapan kolom dan distribusi label.
- Menemukan serta menelusuri baris yang bermasalah.
- Menentukan aturan label dan langkah pembersihan.
- Melihat dampak pembersihan sebelum mengunduh hasilnya.
- Menjaga dataset asli tetap utuh selama pemeriksaan.

DataLens cocok untuk mahasiswa, data analyst, dan praktisi machine learning yang ingin melakukan pemeriksaan awal dataset tabular.

> DataLens adalah alat audit berbasis aturan, bukan model AI. Skor kualitas menunjukkan persentase baris yang lolos pemeriksaan, bukan akurasi model atau jaminan bahwa isi dataset benar.

## Fitur utama

| Bagian | Fungsi |
| --- | --- |
| Import dataset | Memilih file CSV melalui kontrol file native atau drag-and-drop. |
| Overview | Jumlah baris, baris bersih, baris bermasalah, skor kualitas, dan grafik ringkasan. Kartu statistik dapat diklik untuk membuka record terkait. |
| Data profile | Kelengkapan kolom, jumlah nilai unik, nilai kosong, dan distribusi delapan label terbanyak. |
| Validasi label | Memilih kolom label dan menentukan daftar label yang diperbolehkan. Hasil audit diperbarui saat aturan berubah. |
| Issue explorer | Pencarian lintas kolom, filter masalah, pagination, dan tampilan data asli atau hasil pembersihan. |
| Cleaning recipe | Menghapus baris dengan nilai kosong, duplikat, atau label tidak valid secara selektif; tersedia opsi merapikan spasi di tepi nilai. |
| Export preview | Jumlah baris sebelum–sesudah, baris dihapus, sel yang dirapikan, serta masalah yang masih tersisa. |
| Export CSV | Mengunduh seluruh hasil recipe, dengan opsi perlindungan formula spreadsheet. |

Antarmuka mendukung layar desktop dan mobile, navigasi keyboard, notifikasi, serta pesan ketika file tidak valid atau filter tidak menemukan hasil.

## Teknologi

- **Next.js 16** dengan App Router.
- **React 19** dan **TypeScript**.
- **CSS** dan ikon SVG untuk antarmuka.
- Parser CSV, mesin audit, dan modul pembersihan lokal.
- **Node.js Test Runner** untuk unit test.
- **GitHub Actions** untuk test, typecheck, dan build.

## Menjalankan secara lokal

Prasyarat: **Node.js 22.13 atau lebih baru**, npm, dan Git.

```bash
git clone https://github.com/FilbertHainsly/DataLens.git
cd DataLens
npm ci
npm run dev
```

Perintah npm dijalankan dari folder yang berisi `package.json`. Buka [http://localhost:3000](http://localhost:3000).

Tidak diperlukan akun, API key, database, atau konfigurasi environment untuk menjalankan fitur utama.

### Mencoba dataset demo

Saat pertama dibuka, aplikasi memuat **24 baris data sintetis**. Dengan aturan label bawaan, hasilnya adalah **20 baris bersih**, **4 baris bermasalah**, dan **skor kualitas 83,3%**.

Tombol **Load demo** mengembalikan dataset dan pengaturan demo. Dataset contoh untuk impor manual tersedia di [public/sample.csv](public/sample.csv).

## Alur penggunaan

1. **Import dataset**
   Klik **Import dataset** atau **Import CSV**, lalu pilih file CSV. File juga dapat diseret ke area impor. Jika file tidak valid, dataset yang sedang aktif tetap dipertahankan.

2. **Overview**
   Tinjau ringkasan kualitas. Klik kartu **Needs attention** atau salah satu jenis masalah untuk melihat baris terkait.

3. **Data profile**
   Periksa kelengkapan kolom. Pilih **Label column**, lalu isi **Allowed labels** bila ingin memvalidasi label, misalnya `heritage, nature, urban`.

4. **Issue explorer**
   Gunakan pencarian dan filter untuk meninjau record. Satu baris dapat memiliki lebih dari satu jenis masalah.

5. **Clean & export**
   Pilih masalah yang barisnya ingin dihapus. Aktifkan **Trim surrounding whitespace** jika diperlukan. Bandingkan jumlah baris asli, baris hasil, dan masalah yang tersisa.

6. **Inspect result**, lalu **Export CSV**
   Periksa hasil recipe sebelum mengunduh. Ekspor mencakup seluruh baris hasil recipe, bukan hanya halaman atau hasil pencarian yang sedang terlihat.

**Catatan aturan label:** impor file baru tidak mewarisi daftar label demo. Isi kembali daftar yang sesuai dengan dataset Anda. Daftar kosong menonaktifkan pemeriksaan label tidak valid.

## Cara audit bekerja

| Pemeriksaan | Definisi |
| --- | --- |
| Missing values | Sel kosong atau hanya berisi whitespace. Semua kolom diperlakukan sebagai kolom wajib. |
| Duplicate rows | Seluruh nilai suatu baris sama dengan baris sebelumnya setelah spasi di tepi diabaikan. Kemunculan pertama dipertahankan. |
| Invalid labels | Label tidak kosong tetapi tidak ada dalam daftar label yang diperbolehkan. Pemeriksaan bersifat case-sensitive. |
| Clean records | Baris tanpa masalah dari pemeriksaan yang aktif. |
| Column completeness | Persentase baris yang memiliki nilai tidak kosong pada suatu kolom. |

```text
Quality score (%) = jumlah baris bersih / jumlah seluruh baris × 100
```

Jumlah baris bermasalah tidak selalu sama dengan penjumlahan semua jenis masalah, karena satu baris bisa memiliki beberapa masalah sekaligus. Distribusi label memakai dataset asli, termasuk label tidak valid; persentasenya menggunakan jumlah seluruh baris sebagai pembagi.

### Perilaku pembersihan

- Recipe default menghapus baris dengan nilai kosong, duplikat, atau label tidak valid.
- Menonaktifkan suatu langkah pembersihan tidak menonaktifkan audit; masalah tersebut dapat tetap muncul pada hasil ekspor.
- Baris dengan masalah yang tumpang tindih dihitung sekali dalam jumlah baris yang dihapus.
- Trim hanya diterapkan pada baris yang dipertahankan.
- Data asli tidak dimodifikasi. Recipe menghasilkan salinan untuk preview dan ekspor.
- Ekspor dinonaktifkan jika tidak ada baris yang tersisa.

**Spreadsheet-safe export** aktif secara default. Opsi ini menambahkan apostrof di depan nilai yang berpotensi menjadi formula spreadsheet, termasuk pada header. Nonaktifkan bila pipeline membutuhkan nilai persis seperti sumber, dan hindari membuka hasil tanpa perlindungan dari sumber tidak tepercaya di spreadsheet.

## Format dan batasan CSV

- Encoding UTF-8, pemisah koma, dan satu baris header.
- Maksimum **5 MB**, **20.000 baris data**, dan **100 kolom**.
- Mendukung quoted fields, koma dan baris baru dalam tanda kutip, escaped quotes, CRLF, serta UTF-8 BOM.
- Nama kolom harus terisi dan unik; jumlah field setiap baris harus sesuai header.
- File kosong, header tanpa data, dan struktur CSV yang tidak valid akan ditolak.
- Nilai disimpan sebagai string agar ID dan angka dengan nol di depan tetap terjaga.
- Daftar allowed labels memakai pemisah koma sehingga label yang mengandung koma belum didukung dalam pengaturan tersebut.
- Format XLSX, JSON, serta CSV berpemisah titik koma belum didukung.

## Privasi dan batas kemampuan

Parsing, audit, dan pembersihan dijalankan di memori browser. Kode aplikasi tidak mengirim isi dataset ke server dan tidak menyimpannya setelah halaman dimuat ulang.

DataLens belum memeriksa kebenaran semantik anotasi, isi gambar atau video, outlier numerik, semantic duplicates, maupun kebocoran antar-split train/test. Dataset besar atau sangat lebar dapat membuat browser melambat. Tinjau dampak penghapusan baris sebelum menggunakan hasil untuk analisis atau pelatihan.

## Struktur proyek

```text
DataLens/
├── app/                    # Halaman, layout, metadata, dan CSS
├── components/
│   └── dashboard.tsx       # Interaksi dashboard dan alur impor–ekspor
├── lib/
│   ├── audit.ts            # Parser CSV, profiling, validasi, serializer
│   ├── clean.ts            # Recipe pembersihan tanpa mutasi sumber
│   └── demo.ts             # Dataset sintetis bawaan
├── public/
│   └── sample.csv          # Contoh CSV untuk dicoba
├── tests/
│   ├── audit.test.ts       # Pengujian parser, audit, dan ekspor
│   └── clean.test.ts       # Pengujian recipe dan keutuhan data sumber
├── .github/workflows/ci.yml
├── next.config.ts
├── package.json
└── tsconfig.json
```

Server Next.js menyajikan halaman aplikasi. Dashboard merupakan React Client Component, sedangkan modul audit dan pembersihan terpisah dari UI agar bisa diuji secara mandiri.

## Pengujian dan build produksi

```bash
npm test
npm run typecheck
npm run build
npm start
```

Sembilan unit test mencakup parsing CSV, penolakan input tidak valid, masalah yang tumpang tindih, validasi label, duplikat, perlindungan ekspor, pembersihan selektif, data asli yang tetap utuh, dan hasil pembersihan kosong.

Workflow GitHub Actions menjalankan test, typecheck, dan build pada push serta pull request. Unit test tidak menggantikan pengujian interaksi di browser; uji pemilih file, drag-and-drop, tampilan mobile, dan unduhan CSV secara manual.

## Troubleshooting

- **Dialog file tidak terbuka:** lakukan hard refresh (`Ctrl + Shift + R`) dan coba melalui browser di `http://localhost:3000`. Area impor juga menerima drag-and-drop.
- **Akses melalui alamat jaringan lokal diblokir:** sesuaikan `allowedDevOrigins` di `next.config.ts` dengan hostname/IP yang dipakai, tanpa protokol atau port, lalu restart server development. Konfigurasi saat ini memuat alamat jaringan lokal pengembangan.
- **File ditolak:** periksa ekstensi, batas ukuran, delimiter koma, header, dan jumlah field. Pesan kesalahan muncul tanpa mengganti dataset aktif.
- **Tidak ada baris hasil:** ubah pilihan pada **Cleaning recipe** dan periksa aturan label.
- **Data hilang setelah refresh:** perilaku ini disengaja; unduh hasil sebelum menutup atau memuat ulang halaman.

## Pengembangan berikutnya

Fitur berikut masih berupa rencana, bukan kemampuan yang sudah tersedia:

- Pemrosesan melalui Web Worker untuk mengurangi beban thread UI.
- Aturan kolom wajib, tipe numerik, rentang nilai, dan ID unik.
- Deteksi kebocoran antar-split dataset.
- Ekspor laporan audit JSON.
- Penyuntingan sel dan strategi pengisian nilai kosong.

---

Dibuat oleh [Filbert Hainsly](https://github.com/FilbertHainsly).
