# Bottleneck Finder

Bottleneck Finder adalah aplikasi web full-stack sederhana untuk membantu mengidentifikasi tugas yang paling menghambat proyek. Pengguna memberi nilai dampak hambatan dan tingkat friksi, lalu aplikasi menyimpan hasil analisis ke file JSON lokal.

## Fitur

- Menganalisis 2–8 tugas dalam satu pengajuan.
- Menampilkan satu Titik Macet Utama beserta alasan otomatis.
- Mengelompokkan tugas lain sebagai Quick Wins atau Terjadwal.
- Menampilkan urutan eksekusi yang disarankan.
- Menyimpan, melihat, dan menghapus riwayat analisis.
- Antarmuka responsif berbahasa Indonesia.

## Cara kerja logika bottleneck

Setiap tugas memiliki dua nilai dari 1 sampai 3:

- **Dampak hambatan**: 1 (Rendah), 2 (Sedang), atau 3 (Tinggi).
- **Tingkat friksi**: 1 (Rendah), 2 (Sedang), atau 3 (Tinggi).

Skor dihitung dengan rumus:

```text
skor = (dampak hambatan × 2) + tingkat friksi
```

Tugas dengan skor tertinggi menjadi **Titik Macet Utama**. Jika ada skor tertinggi yang sama, item yang lebih dulu dimasukkan dipilih secara konsisten. Dari item yang tersisa, skor 4 atau kurang menjadi **Quick Wins**; skor di atas 4 masuk **Terjadwal**. Urutan eksekusi menampilkan titik macet utama, Quick Wins (skor tertinggi lebih dulu), lalu tugas Terjadwal (skor tertinggi lebih dulu).

## Struktur folder

```text
bottleneck-finder/
├── backend/
│   ├── server.js
│   ├── routes/
│   │   └── analyze.js
│   ├── logic/
│   │   └── bottleneckEngine.js
│   └── data/
│       └── history.json
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
├── package.json
├── .gitignore
└── README.md
```

## Persiapan

- Node.js 18 atau lebih baru.
- Git.
- Akun GitHub.

## Menjalankan aplikasi secara lokal

Buka terminal di folder `bottleneck-finder`, lalu jalankan:

```powershell
npm install
npm start
```

Buka `http://localhost:3000` di browser. Server membuat `backend/data/history.json` berisi array kosong jika file tersebut belum ada. Riwayat disimpan secara lokal pada file itu; jangan edit file ketika server sedang menulis data.

## Endpoint API

Semua endpoint tersedia pada server Express yang sama dengan frontend.

### `POST /api/analyze`

Menganalisis dan menyimpan satu hasil.

Contoh body:

```json
{
  "tasks": [
    { "name": "Menunggu persetujuan", "blockingImpact": 3, "frictionLevel": 2 },
    { "name": "Merapikan dokumentasi", "blockingImpact": 1, "frictionLevel": 1 }
  ]
}
```

Nilai `blockingImpact` dan `frictionLevel` harus bilangan bulat 1–3. Jumlah tugas harus 2–8. Respons sukses menggunakan status `201` dan berisi objek `analysis` termasuk ID, waktu, kelompok tugas, serta urutan eksekusi. Input tidak valid menghasilkan status `400`.

### `GET /api/history`

Mengambil seluruh riwayat analisis, terbaru lebih dahulu.

### `DELETE /api/history/:id`

Menghapus satu riwayat menggunakan ID yang didapat dari respons analisis atau endpoint riwayat. Menghasilkan status `404` jika ID tidak ditemukan.

## Membuat repositori GitHub dan push

1. Masuk ke GitHub dan pilih **New repository**.
2. Isi nama repo `bottleneck-finder`, pilih visibilitas, lalu pilih **Create repository**.
3. Jangan centang opsi **Add a README file** (README sudah tersedia di proyek ini).
4. Di PowerShell, pindah ke folder proyek. Ganti `<PATH_KE_PROYEK>` dengan lokasi folder lokal dan `<USERNAME_KAMU>` dengan username GitHub:

```powershell
cd "<PATH_KE_PROYEK>\bottleneck-finder"
npm install
git init
git status
```

Pastikan keluaran `git status` **tidak** menampilkan `node_modules/`. Jika tampil, periksa bahwa `.gitignore` ada di folder proyek dan berisi `node_modules/`.

Kemudian jalankan:

```powershell
git add .
git status
git commit -m "feat: initial commit of Bottleneck Finder"
git branch -M main
git remote add origin https://github.com/<USERNAME_KAMU>/bottleneck-finder.git
git push -u origin main
```

Periksa daftar staged pada `git status` sebelum commit. File `backend/data/history.json` adalah data contoh/awal yang dilacak Git; hindari memasukkan data pribadi ke dalamnya.

## Troubleshooting Git

- **Autentikasi HTTPS gagal:** GitHub tidak menerima password akun sebagai password Git. Selesaikan login pada prompt browser Git Credential Manager, atau gunakan SSH setelah menambahkan public key SSH ke akun GitHub. Jangan menaruh token atau private key di kode maupun membagikannya.
- **`remote origin already exists`:** periksa `git remote -v`. Jika URL-nya keliru, ubah dengan `git remote set-url origin https://github.com/<USERNAME_KAMU>/bottleneck-finder.git`, lalu ulangi `git push -u origin main`.
- **Remote sudah berisi commit yang tidak ada di lokal:** bila repo dibuat dengan README, sinkronkan dulu dengan `git pull --rebase origin main`, selesaikan konflik jika ada, lalu push. Untuk alur pemula di atas, membuat repo tanpa README mencegah kondisi ini.
- **`node_modules` sudah telanjur di-stage:** hapus dari staging dengan `git rm -r --cached node_modules`, pastikan `.gitignore` benar, lalu jalankan `git add .` lagi sebelum commit. Perintah ini menghapus dari indeks Git, bukan dari folder lokal.

## Deployment

Mengunggah source code ke GitHub **bukan** berarti backend sudah di-host. GitHub menyimpan dan menampilkan kode; server Express perlu dijalankan pada layanan hosting seperti Render atau Railway. Hubungkan layanan tersebut ke repo, pilih Node.js, dan atur perintah build `npm install` serta perintah start `npm start`.

File JSON lokal pada sebagian layanan hosting bersifat sementara dan dapat hilang saat redeploy/restart. Untuk mempertahankan riwayat, gunakan persistent disk/volume yang disediakan platform (pastikan lokasi file data diarahkan ke volume tersebut) atau migrasikan penyimpanan ke database. Jangan mengandalkan filesystem sementara untuk data produksi.

GitHub Pages hanya meng-host file statis seperti HTML, CSS, dan JavaScript; Pages tidak menjalankan Node.js/Express. Frontend dapat di-host di Pages, tetapi API harus berjalan pada layanan backend terpisah. Untuk mode tersebut, sebelum `app.js` dimuat, set `window.BOTTLENECK_API_URL` di `index.html` ke URL publik backend (tanpa garis miring di akhir), dan konfigurasi CORS backend hanya untuk origin frontend yang diizinkan. Aplikasi saat ini menggunakan URL relatif sehingga dapat langsung berjalan saat frontend dan backend disajikan oleh server Express yang sama.
