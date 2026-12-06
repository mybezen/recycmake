# RE:MAKE AI — Revised Plan (Solo, 3 Hari)

**Tagline:** Don’t Throw It Away. Give It a New Purpose.
**Platform:** Responsive web app (tanpa login)
**Model pengerjaan:** Solo
**Timeline:** 3 hari
**Dasar:** `REMAKE_AI_Project_Concept_and_Development_Plan.md`. Alur inti tidak berubah: material → analisis → ide → blueprint → proyek.

---

## 1. Keputusan Revisi

| Area | Dokumen asli | Revisi |
|---|---|---|
| Frontend | React + Vite | **Next.js (App Router) + TypeScript** |
| Backend | Cloudflare Workers + Hono | **Next.js Route Handlers** |
| Database | Supabase PostgreSQL | **Neon Postgres** (Vercel Marketplace) |
| Storage | Supabase Storage | **Vercel Blob** |
| Auth | Supabase Auth + RLS | **Tanpa login.** Anonymous session via cookie |
| Rate limit | Disebut, belum ditentukan | **Redis** (Upstash via Vercel Marketplace) |
| UI | Tailwind, shadcn/ui, Motion | Sama, ditambah **dnd kit** |
| Font | Tidak ditentukan | **Montserrat** |
| Tema | Hijau, hindari gradient | Palet dokumen, **tanpa gradient** |
| Bahasa | Tidak ditentukan | **Indonesia dan Inggris**, bisa diganti pengguna |
| Hosting | Cloudflare + Supabase | **Vercel** |

Tidak berubah: Gemini API, Zod, React Hook Form, prompt versioning, validasi output AI.

**Dibuang dari dokumen asli:** login, Supabase Auth, RLS, dashboard, foto progres, like, bookmark, profil kreator, Remake Challenge, moderasi komunitas.
**Ditunda setelah versi awal:** Budget Optimizer, Product Value Estimator, AI Design Variations.

## 2. Flow Final

1. **Landing page**: hero, contoh hasil upcycling, fitur utama, tombol mulai. Tombol mulai membuka AI Workspace dan membuat session anonim.
2. **Upload foto** lewat kamera atau galeri, maksimal 3 foto per sesi. Validasi format dan ukuran, kompres di client, simpan ke Vercel Blob.
3. **AI menganalisis** semua foto dalam satu panggilan Gemini. Output divalidasi Zod, retry terbatas jika tidak valid.
4. **Pengguna mengoreksi** daftar item gabungan. Tiap item punya tingkat keyakinan.
5. **Preferensi**: budget, tujuan produk, tingkat kesulitan, pengalaman pengguna.
6. **AI membuat 3 sampai 5 ide**, termasuk kombinasi beberapa material (Material Combination).
7. **Pengguna memilih satu ide.**
8. **Blueprint dibuat**: bahan, alat, ukuran, langkah, estimasi waktu dan biaya, catatan keselamatan, Eco Impact. Bisa diedit. Urutan langkah serta material dan alat bisa diseret (dnd kit). Bahasa blueprint mengikuti bahasa saat dibuat.
9. **Simpan sebagai proyek** di Proyek Saya.
10. **Tracker**: centang langkah, catatan pribadi, tandai selesai.
11. **Export PDF** dibuat di server Next.js.
12. **Bagikan ke komunitas**, hanya dari proyek yang sudah selesai. Posting berisi foto hasil akhir, caption, dan nama tampilan.

## 3. Scope Fitur

**Masuk:**
- Material Scanner (maks. 3 foto, koreksi hasil, tingkat keyakinan)
- Product Ideation (3 sampai 5 ide, Material Combination)
- Blueprint Generator + editor (dnd kit)
- Eco Impact Estimator: jumlah item dipakai ulang dan estimasi emisi karbon yang dihindari. Hanya per blueprint, tanpa akumulasi.
- Project Tracker (centang langkah, catatan, tandai selesai)
- Export PDF
- Komunitas: daftar posting, pencarian teks, filter kategori produk, filter tingkat kesulitan, hapus posting milik sendiri
- Dua bahasa

**Tidak masuk:** semua item di bagian “Dibuang” dan “Ditunda” pada bagian 1.

## 4. Halaman dan Navigasi

| Halaman | Isi |
|---|---|
| Landing | Hero, contoh hasil upcycling, fitur utama, tombol mulai |
| AI Workspace | Stepper 4 tahap: Unggah, Hasil, Preferensi, Ide |
| Blueprint | Detail, editor, Eco Impact, simpan, ekspor PDF |
| Proyek Saya | Daftar proyek, tracker, tandai selesai, bagikan |
| Komunitas | Grid posting, pencarian, filter |

- **Desktop:** landing page, lalu sidebar saat masuk app (AI Workspace, Proyek Saya, Komunitas).
- **Mobile:** floating bottom navigation dengan tiga menu yang sama.
- Tidak ada horizontal scroll pada konten utama. Target uji mulai 360px.

## 5. Design Tokens

| Token | Nilai | Pemakaian |
|---|---|---|
| Forest Green | `#152B25` | Teks utama, permukaan gelap |
| Green | `#386B50` | Primary (tombol, aksen) |
| Mint | `#B7E4C7` | Permukaan lembut, state terpilih |
| Cream | `#F4F1E8` | Background halaman |
| White | `#FFFFFF` | Kartu dan input |

**Aturan visual:**
- Font **Montserrat** lewat `next/font/google` (variable font, `display: swap`). Daftarkan font yang sama ke PDF.
- **Tanpa gradient**, termasuk `bg-gradient-*`, `from-*`, `to-*`. Flat color saja.
- Teks putih hanya di atas Green atau Forest. Di atas Mint pakai Forest.
- Radius konsisten (12px kartu, 10px tombol). Border 1px tipis, tanpa bayangan berat.
- Motion seperlunya: transisi stepper, buka/tutup panel, konfirmasi aksi. Hormati `prefers-reduced-motion`.
- Mapping ke variabel CSS shadcn: `--background` = Cream, `--card` = White, `--primary` = Green, `--accent` = Mint, `--foreground` = Forest.
- Target kontras minimal WCAG AA, fokus keyboard terlihat.

## 6. Arsitektur

```mermaid
flowchart TD
    U["Browser: Desktop / Mobile"] --> NX["Next.js App Router"]
    NX --> API["Route Handlers /api/v1"]
    API --> RL["Redis: rate limit"]
    API --> DB[("Neon Postgres")]
    API --> BLOB["Vercel Blob"]
    API --> AI["Gemini API"]
    AI --> API
    API --> PDF["PDF di server"]
```

**Session anonim:**
- Cookie `rm_session`: ID acak, `httpOnly`, `secure`, `sameSite=lax`.
- Setiap query data pengguna wajib difilter `session_id`. Jangan percaya ID dari frontend.
- Peringatan di UI: menghapus cookie atau ganti perangkat berarti proyek tidak bisa diakses lagi.

**Alur AI:**
1. Client mengompres foto dan mengirim ke API.
2. Server memvalidasi session, MIME type, ukuran, dan rate limit.
3. Foto disimpan ke Vercel Blob.
4. Server memanggil Gemini (semua gambar dalam satu request) dengan `output_language` sesuai pilihan pengguna.
5. Output divalidasi Zod. Jika gagal, retry maksimal 2 kali, lalu kembalikan error yang jelas.
6. Hasil valid disimpan ke Neon dan dikirim ke client.

**PDF:** pakai library JavaScript murni (`@react-pdf/renderer` atau `pdf-lib`). Hindari headless Chromium di serverless.

## 7. Kontrak Output AI

```json
{
  "product_name": "Vertical Mini Planter",
  "description": "Planter vertikal sederhana dari botol plastik bekas.",
  "language": "id",
  "difficulty": "easy",
  "estimated_time_minutes": 45,
  "estimated_cost": { "amount": 15000, "currency": "IDR", "is_estimate": true, "assumptions": "Harga rata-rata, bisa berbeda" },
  "materials": [{ "name": "Botol plastik", "quantity": 5, "unit": "buah" }],
  "tools": ["Gunting", "Spidol"],
  "steps": [{ "order": 1, "title": "Siapkan botol", "description": "Bersihkan dan keringkan botol." }],
  "safety_notes": ["Gunakan pelindung saat memotong."],
  "eco_impact": { "items_reused": 5, "co2e_avoided_kg": 0.4, "is_estimate": true, "assumptions": "Faktor emisi umum per material" }
}
```

Angka di atas ilustratif. Biaya dan karbon selalu ditandai perkiraan, menyebut asumsi, dan bisa diedit pengguna. Jangan mengklaim produk aman hanya dari foto.

## 8. Database (Neon)

| Tabel | Fungsi |
|---|---|
| `sessions` | Session anonim (`id`, `created_at`, `last_seen_at`) |
| `materials` | Satu sesi scan (1 sampai 3 foto) |
| `material_images` | Foto per scan (path Blob) |
| `material_items` | Item hasil identifikasi, sudah dikoreksi |
| `ai_generations` | Riwayat proses AI (`pending`, `processing`, `completed`, `failed`), versi prompt dan model |
| `product_ideas` | Ide produk |
| `blueprints` | Detail blueprint, bahasa, Eco Impact |
| `blueprint_steps` | Langkah (dengan `position`) |
| `blueprint_materials` | Material dan alat (dengan `position`) |
| `projects` | Proyek (`status`, `notes`, `completed_at`) |
| `project_step_progress` | Status centang per langkah |
| `community_posts` | Posting (`display_name`, `caption`, `image_url`, `category`, `difficulty`, `session_id`) |

Aturan: UUID sebagai primary key, `created_at` dan `updated_at` di tabel yang relevan, index pada foreign key dan kolom filter komunitas (`category`, `difficulty`), simpan file di Blob dan hanya path-nya di database.

## 9. API (`/api/v1`)

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/materials` | Upload 1 sampai 3 foto |
| GET | `/materials/:id` | Detail scan |
| PATCH | `/materials/:id` | Koreksi item |
| DELETE | `/materials/:id` | Hapus scan dan foto |
| POST | `/generations/analyze` | Analisis material |
| POST | `/generations/ideas` | Buat ide produk |
| GET | `/generations/:id` | Status dan hasil |
| POST | `/blueprints` | Buat blueprint dari ide |
| GET | `/blueprints/:id` | Detail |
| PATCH | `/blueprints/:id` | Edit (termasuk urutan) |
| POST | `/blueprints/:id/export` | Buat PDF |
| GET, POST | `/projects` | Daftar dan buat proyek |
| PATCH | `/projects/:id` | Catatan, status, centang langkah |
| DELETE | `/projects/:id` | Hapus proyek |
| GET, POST | `/community/posts` | Daftar (search, filter, pagination) dan buat posting |
| DELETE | `/community/posts/:id` | Hapus posting milik sendiri |

Format response:

```json
{ "success": true, "data": {}, "message": "Request completed successfully" }
```

Error: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }` dengan HTTP status yang sesuai.

## 10. Keamanan dan Keselamatan

- Gemini API key dan connection string Neon hanya di environment variable server. Tidak ada secret di bundle client.
- Validasi MIME type dan ukuran di server (default: JPG, PNG, WebP, maksimal 5 MB per foto, maksimal 3 foto).
- Rate limit endpoint AI per session dan per IP (default awal: 10 request AI per jam per session, bisa disesuaikan).
- Otorisasi di setiap Route Handler lewat `session_id`.
- Pesan error produksi tidak membocorkan detail internal.
- Foto tidak dipublikasikan otomatis. Foto komunitas hanya yang diunggah sendiri sebagai hasil akhir.
- Sediakan penghapusan material, proyek, dan posting sendiri.
- Komunitas tanpa moderasi: anggap sebagai batasan demo. Rate limit tetap berlaku pada endpoint posting.
- Blueprint wajib menampilkan peringatan bahwa isinya panduan awal. Hindari instruksi berbahaya (melelehkan plastik tanpa fasilitas, instalasi listrik dari komponen non-standar).
- Cek batas free tier Vercel Hobby (durasi fungsi, ketentuan penggunaan), Neon, Upstash, dan Gemini sebelum deploy.

## 11. Timeline 3 Hari (Solo)

Tiga hari untuk seluruh scope ini sangat padat untuk satu orang. Kerjakan sesuai urutan, dan gunakan daftar potong di bawah jika waktu habis.

**Hari 1 — Fondasi dan scanner**
- Setup Next.js, TypeScript strict, Tailwind, shadcn/ui, Montserrat, design tokens
- Layout: landing, sidebar desktop, floating bottom nav mobile
- Neon schema, session cookie, env validation
- Upload (maks. 3 foto) ke Vercel Blob, kompres di client
- Integrasi Gemini: analisis material, validasi Zod
- Dua bahasa (i18n) dari awal

**Hari 2 — Ide, blueprint, proyek**
- Koreksi item, form preferensi
- Generate ide (Material Combination)
- Generate blueprint dan editor dnd kit
- Simpan proyek, Project Tracker
- Rate limit Redis pada endpoint AI

**Hari 3 — Output, komunitas, rilis**
- Export PDF
- Komunitas: posting, daftar, pencarian, filter, hapus milik sendiri
- Eco Impact
- Pengujian skenario penting, perbaikan bug, deploy Vercel

**Urutan potong jika terlambat (dari yang pertama dipotong):**
1. Filter kategori dan kesulitan di komunitas (sisakan pencarian teks)
2. Eco Impact
3. dnd kit diganti tombol naik dan turun
4. Bahasa kedua (tetap siapkan struktur i18n)

**Tidak boleh dipotong:** alur material → analisis → ide → blueprint → simpan proyek, validasi Zod, rate limit, peringatan keselamatan.

## 12. Standar Kode

**Umum**
- TypeScript `strict: true`. Dilarang `any`. Gunakan `unknown` lalu persempit tipe.
- ESLint (`next/core-web-vitals`, `@typescript-eslint`) dan Prettier. Kode harus lulus `lint`, `typecheck`, dan `build` sebelum commit.
- Tambahkan aturan lint atau pengecekan CI yang menolak class `bg-gradient-*`.
- Commit memakai Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
- Commit kecil dan sering, satu perubahan logis per commit.

**Penamaan**
- File dan folder: `kebab-case`. Komponen React dan tipe: `PascalCase`. Variabel dan fungsi: `camelCase`. Konstanta: `UPPER_SNAKE_CASE`.
- Tabel dan kolom database: `snake_case`. Endpoint: `kebab-case`, jamak (`/projects`).

**Struktur folder**

```text
src/
  app/                 # route, layout, route handlers (app/api/v1/...)
  components/
    ui/                # shadcn/ui
    features/          # komponen per fitur (workspace, blueprint, projects, community)
  lib/
    ai/                # client Gemini, prompts/v1, parser
    db/                # koneksi Neon, schema, query
    schemas/           # skema Zod bersama (request, response, output AI)
    session.ts         # baca dan buat session cookie
    rate-limit.ts
    env.ts             # validasi env dengan Zod
  messages/            # id.json, en.json
  styles/
```

**React dan Next.js**
- Server Component secara default. Gunakan `'use client'` hanya jika butuh state, event, atau API browser.
- Modul yang memakai secret ditandai `import 'server-only'`.
- Form memakai React Hook Form + Zod resolver. Skema yang sama dipakai di client dan server.
- Tidak ada string UI yang di-hardcode. Semua lewat file pesan i18n.
- Data fetching client memakai satu pola konsisten (misalnya TanStack Query atau fetch + SWR, pilih satu).
- Gambar memakai `next/image`. Lazy load halaman dan komponen berat (editor, PDF preview).

**Styling**
- Hanya warna dari token. Dilarang hex literal di komponen.
- Komponen shadcn dikustomisasi lewat variabel tema, bukan ditimpa per halaman.
- Mobile first. Uji mulai 360px.
- Aksesibilitas: label pada input, `alt` pada gambar, urutan fokus logis, kontras AA, `aria-live` untuk status AI, alternatif keyboard untuk drag and drop.

**Route Handler**
Urutan wajib: **parse dan validasi (Zod) → ambil session → cek rate limit (endpoint AI dan posting) → cek kepemilikan data → service → response standar**. Logika bisnis ada di `lib/`, bukan di handler.

**AI**
- Prompt disimpan di `lib/ai/prompts/v1/` dan versinya dicatat di `ai_generations`.
- Selalu minta output JSON terstruktur, validasi Zod sebelum disimpan, retry terbatas, error yang jelas.
- Sertakan `output_language` pada setiap prompt. Biaya dan karbon wajib menyertakan `is_estimate` dan `assumptions`.
- Jangan mengirim data pribadi ke AI selain foto dan preferensi yang dibutuhkan.

**Database**
- Query terparameter lewat ORM atau query builder (rekomendasi: Drizzle). Dilarang menyusun SQL dengan string concatenation.
- Migrasi tersimpan di repository. Tidak ada perubahan skema manual.
- Semua query data pengguna menyertakan `session_id`.

**Error handling**
- Gunakan kode error konsisten (`VALIDATION_ERROR`, `RATE_LIMITED`, `NOT_FOUND`, `AI_FAILED`, `UPLOAD_INVALID`).
- UI wajib punya state loading, empty, success, dan error.
- Jangan menelan error secara diam-diam. Log di server, pesan aman ke client.

**Testing**
- Vitest untuk skema Zod (termasuk output AI yang tidak valid), util validasi upload, dan logika urutan blueprint.
- Uji manual 10 skenario di bagian 13 sebelum deploy.

## 13. Pengujian dan Definisi Selesai

**Skenario uji**
1. Upload foto valid (1, 2, dan 3 foto)
2. Upload format tidak didukung
3. Upload file terlalu besar atau lebih dari 3 foto
4. AI gagal merespons
5. AI mengembalikan JSON tidak valid
6. Pengguna mengoreksi hasil identifikasi
7. Simpan dan buka kembali blueprint dan proyek
8. Akses proyek dengan session lain ditolak
9. Penggunaan di layar 360px
10. Koneksi putus saat upload atau generate
11. Ganti bahasa: UI berganti, blueprint tersimpan tetap bahasa asalnya
12. Rate limit terpicu dengan pesan yang jelas

**Target kualitas:** Lighthouse Performance dan Accessibility target 90 ke atas pada halaman utama (target pengujian, bukan klaim). Browser modern Chrome, Firefox, Safari, Edge.

**Definisi selesai:** pengguna dapat mengunggah hingga 3 foto, mengoreksi hasil identifikasi, mengisi preferensi, menerima beberapa ide, membuka blueprint yang bisa diedit, menyimpan sebagai proyek, mencentang langkah, mengekspor PDF, dan membagikan hasil akhir ke komunitas.

## 14. Identitas Produk

**Nama:** RE:MAKE AI
**Deskripsi singkat:** AI-powered upcycling platform
**Copywriting:** *Waste less. Create more.* / *Upload what you have. Discover what you can create.*
