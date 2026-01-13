# TFK Home — Cloudflare Status

Aplikasi Node.js + Express untuk menampilkan status Cloudflare (lokasi Indonesia) dan jadwal maintenance. Bisa dijalankan secara lokal atau di Docker.

## Prasyarat
- Node.js v18+ (direkomendasikan v22)
- npm
- Docker & docker-compose (opsional untuk container)

## Instalasi (lokal)
1. Clone repo atau salin folder ke mesin:
   ```bash
   git clone <repo-url> cfstatus
   cd cfstatus
   ```
2. Pasang dependensi:
   ```bash
   npm install
   ```
3. Copy file `.env` dan isi variablenya.

4. Jalankan:
   ```bash
   node app.js
   # atau untuk development:
   npx nodemon app.js
   ```
5. Buka di browser: http://localhost:3000

## Docker

Jalankan container:
```bash
docker run --env-file .env -p 3000:3000 --rm harleydica/cfstatus:latest
```

Dengan docker-compose (file `docker-compose.yml` sudah tersedia):
```bash
docker compose up -d
```

## Endpoints API
- GET /api/status      — daftar komponen / lokasi status Cloudflare
- GET /api/maintenance — daftar scheduled maintenance (dipetakan untuk client)

Contoh test:
```bash
curl http://localhost:3000/api/maintenance | jq
```

## Catatan penting / Troubleshooting
- Jika deskripsi maintenance kosong, server sudah mencoba fallback ke `incident_updates[0].body` (lihat mapping di `routes/maintenance.route.js`).
- Jika server crash karena modul tidak ditemukan, periksa path `require()` (mis. `../email/template` vs `../email/templates`). App menangani error loading cron daily agar tidak crash (lihat `app.js`).
- Cek log server untuk pesan error: `node app.js` akan menampilkan error stack.

## Kontribusi
- Perbaiki bug, tambahkan fitur, atau ajukan pull request.
- Pastikan `.env` tidak ikut ter-commit.
