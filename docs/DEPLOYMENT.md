# Deployment and Operations

This runbook covers a first production deployment and the recurring work needed to operate an OpenMonastery site. Follow the English instructions or their Indonesian translation. Keep project credentials in the hosting provider's secret manager; never commit them.

## 1. Create Supabase project and apply migrations

### English

1. Create a Supabase project for this monastery, choose the intended region, and save the database password in an approved password manager.
2. In **Authentication > Settings**, disable public signups. Staff access is invite-only.
3. Install and authenticate the Supabase CLI, then link this repository to the project:

   ```sh
   supabase login
   supabase link --project-ref <project-ref>
   ```

4. Review the pending migrations and apply them in the tracked order:

   ```sh
   supabase migration list
   supabase db push
   ```

   Do not use `--include-all` to bypass a migration-history mismatch. Investigate the remote migration history first. For a new project, `db push` applies the repository migrations in order.

5. If using the Supabase SQL Editor instead, apply each complete migration file one at a time in this exact filename order:

   1. `20261214000100_phase2_schema.sql`
   2. `20261214000200_phase2_authorization.sql`
   3. `20261214000300_phase2_triggers.sql`
   4. `20261214000400_phase2_storage.sql`
   5. `20261214000500_phase5_content_admin.sql`
   6. `20261215000100_phase6_media_gallery.sql`
   7. `20261215000200_phase7_owner_panel.sql`

   Wait for each migration to finish successfully before running the next. Do not run `supabase/seed.sql` against production; it contains fixture creator IDs and pilot content.

6. The migrations create or update both Storage buckets. In **Storage > Buckets**, verify:
   - `public-images` is public, limited to 10 MiB per object, and accepts only `image/jpeg`, `image/png`, and `image/webp`.
   - `private-donations` is private, limited to 10 MiB per object, and accepts only the same three image types.
   - Storage policies are still enabled. Never make `private-donations` public or weaken its policies.

### Bahasa Indonesia

1. Buat proyek Supabase untuk vihara ini, pilih region yang sesuai, lalu simpan kata sandi database di pengelola kata sandi yang disetujui.
2. Di **Authentication > Settings**, nonaktifkan pendaftaran publik. Akses staf hanya melalui undangan.
3. Pasang dan autentikasi Supabase CLI, lalu hubungkan repositori ini ke proyek:

   ```sh
   supabase login
   supabase link --project-ref <project-ref>
   ```

4. Periksa migrasi yang akan dijalankan dan terapkan sesuai urutan repositori:

   ```sh
   supabase migration list
   supabase db push
   ```

   Jangan gunakan `--include-all` untuk melewati perbedaan riwayat migrasi. Periksa riwayat migrasi remote terlebih dahulu. Pada proyek baru, `db push` menerapkan migrasi repositori secara berurutan.

5. Jika menggunakan SQL Editor Supabase, jalankan setiap file migrasi secara lengkap, satu per satu, sesuai urutan nama berikut:

   1. `20261214000100_phase2_schema.sql`
   2. `20261214000200_phase2_authorization.sql`
   3. `20261214000300_phase2_triggers.sql`
   4. `20261214000400_phase2_storage.sql`
   5. `20261214000500_phase5_content_admin.sql`
   6. `20261215000100_phase6_media_gallery.sql`
   7. `20261215000200_phase7_owner_panel.sql`

   Pastikan satu migrasi berhasil sebelum menjalankan migrasi berikutnya. Jangan jalankan `supabase/seed.sql` di produksi karena file itu berisi ID pembuat fixture dan konten pilot.

6. Migrasi membuat atau memperbarui kedua bucket Storage. Di **Storage > Buckets**, pastikan:
   - `public-images` bersifat publik, batas ukuran objek 10 MiB, dan hanya menerima `image/jpeg`, `image/png`, serta `image/webp`.
   - `private-donations` bersifat privat, batas ukuran objek 10 MiB, dan hanya menerima tiga tipe gambar yang sama.
   - Kebijakan Storage tetap aktif. Jangan jadikan `private-donations` publik dan jangan melonggarkan kebijakannya.

## 2. Safely create the first owner

### English

1. Keep public signup disabled. In **Authentication > Users**, create or invite the first staff Auth user using an individually controlled email address. Use the dashboard's invite flow or a one-time generated password; do not send a shared password in chat or commit it.
2. Copy the new Auth user's UUID. In the Supabase SQL Editor, run this once, replacing both placeholders:

   ```sql
   INSERT INTO public.profiles (id, role, display_name, is_active)
   VALUES ('<AUTH_USER_UUID>'::uuid, 'owner', '<OWNER_DISPLAY_NAME>', true);
   ```

   The database permits this bootstrap only for the first active owner when run by the trusted Supabase database administrator. Do not use this SQL to add later staff; invite them from **Admin > Users** after the owner has enrolled MFA.

3. Deploy the application and configure its Supabase environment variables (section 3). Open `/admin/mfa`, sign in as the new owner, enroll a TOTP authenticator, and complete verification. The owner should reach `/admin` only after MFA reports an `aal2` session.
4. Once access is verified, use **Admin > Users** to invite a second trusted owner as an operational recovery contact. Require that account to enroll its own TOTP factor. Keep Supabase project-owner access protected separately with MFA.

### Bahasa Indonesia

1. Biarkan pendaftaran publik tetap nonaktif. Di **Authentication > Users**, buat atau undang pengguna Auth staf pertama dengan alamat email yang dikelola secara individual. Gunakan alur undangan dashboard atau kata sandi sementara yang dibuat sekali; jangan kirim kata sandi bersama melalui chat atau memasukkannya ke repositori.
2. Salin UUID pengguna Auth yang baru dibuat. Di SQL Editor Supabase, jalankan perintah ini satu kali dan ganti kedua placeholder:

   ```sql
   INSERT INTO public.profiles (id, role, display_name, is_active)
   VALUES ('<AUTH_USER_UUID>'::uuid, 'owner', '<OWNER_DISPLAY_NAME>', true);
   ```

   Database hanya mengizinkan bootstrap ini untuk owner aktif pertama saat dijalankan oleh administrator database Supabase tepercaya. Jangan gunakan SQL ini untuk menambahkan staf berikutnya; undang mereka melalui **Admin > Users** setelah owner menyelesaikan MFA.

3. Deploy aplikasi dan isi variabel lingkungan Supabase pada bagian 3. Buka `/admin/mfa`, masuk sebagai owner baru, daftarkan aplikasi autentikator TOTP, lalu selesaikan verifikasi. Owner baru hanya dapat membuka `/admin` setelah sesi MFA menunjukkan tingkat `aal2`.
4. Setelah akses diverifikasi, gunakan **Admin > Users** untuk mengundang owner tepercaya kedua sebagai kontak pemulihan operasional. Wajibkan akun tersebut mendaftarkan TOTP sendiri. Lindungi akses pemilik proyek Supabase secara terpisah dengan MFA.

## 3. Environment variables and hosting

The application reads exactly these Supabase variables:

| Variable                          | Visibility         | Source and use                                                                                                                                           |
| --------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_SUPABASE_URL`             | Public             | Project URL from Supabase project settings.                                                                                                              |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public             | Current `sb_publishable_...` key from Supabase. Safe for the browser; RLS remains authoritative.                                                         |
| `SUPABASE_SECRET_KEY`             | Server-only secret | Current `sb_secret_...` key. Required for trusted Auth administration such as staff invitations and TOTP factor resets. Never expose it to browser code. |

Use the current publishable and secret key formats only. Do not use legacy `anon` or `service_role` keys. The application requires Node.js `>=22.17.0` for its current build.

### Vercel

- Add the two public variables under **Project Settings > Environment Variables**.
- Add `SUPABASE_SECRET_KEY` as an encrypted server environment variable. Limit it to the environments that need trusted Auth administration; protect Preview deployments and their access.
- Redeploy after changing variables. Verify the deployment uses the repository's Vercel adapter and that the secret is not present in client assets.

### Cloudflare

- Set `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` as runtime variables.
- Store the secret with Wrangler, not in source control:

  ```sh
  wrangler secret put SUPABASE_SECRET_KEY
  ```

- This repository currently builds with the Vercel adapter. A Cloudflare deployment must first use a compatible SvelteKit Cloudflare adapter and validate its runtime bindings; setting variables alone does not make a Vercel build deployable on Cloudflare.

### Node.js hosting

- Set all three variables in the process manager or hosting secret manager before starting the server.
- Keep `.env` files out of source control and restrict file permissions if a host requires a file-based environment.
- Build and run the app with Node.js `>=22.17.0`; make sure only trusted server processes can read `SUPABASE_SECRET_KEY`.

### Bahasa Indonesia

Aplikasi menggunakan tepat tiga variabel Supabase berikut:

| Variabel                          | Visibilitas    | Sumber dan penggunaan                                                                                                                                                 |
| --------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_SUPABASE_URL`             | Publik         | URL proyek dari pengaturan proyek Supabase.                                                                                                                           |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publik         | Kunci `sb_publishable_...` terbaru dari Supabase. Aman untuk browser; RLS tetap menjadi kontrol utama.                                                                |
| `SUPABASE_SECRET_KEY`             | Rahasia server | Kunci `sb_secret_...` terbaru. Diperlukan untuk administrasi Auth tepercaya seperti undangan staf dan reset faktor TOTP. Jangan pernah mengeksposnya ke kode browser. |

Gunakan hanya format kunci publishable dan secret terbaru. Jangan gunakan kunci lama `anon` atau `service_role`. Build aplikasi saat ini memerlukan Node.js `>=22.17.0`.

### Vercel

- Tambahkan dua variabel publik di **Project Settings > Environment Variables**.
- Tambahkan `SUPABASE_SECRET_KEY` sebagai variabel server terenkripsi. Batasi pada environment yang memerlukan administrasi Auth tepercaya; lindungi akses ke deployment Preview.
- Deploy ulang setelah mengubah variabel. Pastikan deployment menggunakan adapter Vercel repositori dan secret tidak ada di aset browser.

### Cloudflare

- Atur `PUBLIC_SUPABASE_URL` dan `PUBLIC_SUPABASE_PUBLISHABLE_KEY` sebagai variabel runtime.
- Simpan secret dengan Wrangler, bukan di repositori:

  ```sh
  wrangler secret put SUPABASE_SECRET_KEY
  ```

- Repositori ini saat ini menggunakan adapter Vercel. Deployment Cloudflare harus terlebih dahulu memakai adapter SvelteKit Cloudflare yang kompatibel dan memvalidasi binding runtime; mengatur variabel saja tidak membuat build Vercel dapat dijalankan di Cloudflare.

### Hosting Node.js

- Atur ketiga variabel melalui pengelola proses atau secret manager hosting sebelum server dijalankan.
- Jangan masukkan file `.env` ke repositori dan batasi izin file jika hosting mewajibkan environment berbasis file.
- Build dan jalankan aplikasi dengan Node.js `>=22.17.0`; pastikan hanya proses server tepercaya yang dapat membaca `SUPABASE_SECRET_KEY`.

## 4. Backups, storage, and recovery

### Weekly database backup

Run a weekly encrypted custom-format database backup. Get a direct or session-pooler connection string from Supabase **Project Settings > Database** and provide it through a protected environment variable, not a checked-in file:

```sh
pg_dump --format=custom --no-owner --no-acl \
  --file="open-monastery-$(date -u +%Y-%m-%d).dump" \
  "$DATABASE_URL"
```

Store backups encrypted outside the application repository and Supabase project. Keep at least four weekly and twelve monthly copies, subject to the site's retention and privacy requirements. Once a month, restore a recent backup into an empty disposable project and verify the migration/schema and a few representative records. Do not test restoration over production.

`pg_dump` does not include Storage object bytes. Back up `public-images` and `private-donations` separately using a restricted, encrypted object-copy process, preserve bucket privacy, and verify that private donation objects remain private after restoration.

### Storage and routine checks

- Review Supabase Storage usage at least monthly. Treat **1 GB** as the free-tier planning ceiling requested for this deployment; check the current Supabase plan dashboard because quotas can change. Alert the operator near 70% and 90%.
- Before removing an image, confirm it is not referenced by content, revisions, or donation records. The application prevents deletion of referenced media; do not bypass that guard.
- Monthly, review Auth users and owner/editor activity, confirm public signup remains disabled, check application and Supabase error logs, and verify that no admin response is publicly cached.
- After migrations or platform changes, run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build`, then test login, TOTP MFA, public pages, Storage access, and admin no-store behavior in a non-production project.

### Break-glass MFA recovery

1. Keep two individually controlled active owners so one owner can recover another owner's TOTP factor through **Admin > Users**. The account being recovered must complete TOTP enrollment again at `/admin/mfa`.
2. Protect the Supabase project-owner account with its own MFA and store access in the organization's approved password manager. If no application owner can sign in, use that separately protected Supabase project-owner access to verify the staff identity and recover the Auth factor through Supabase's supported Auth administration interface.
3. Do not disable RLS, turn on public signup, directly edit MFA internals, share recovery secrets, or weaken MFA to regain access. Record the incident, rotate any exposed credentials, restore two-owner coverage, and verify an `aal2` session afterward.

### Bahasa Indonesia

#### Cadangan database mingguan

Jalankan pencadangan database mingguan dalam format custom yang terenkripsi. Ambil connection string direct atau session-pooler dari **Project Settings > Database** Supabase dan berikan melalui environment variable yang terlindungi, bukan file yang di-commit:

```sh
pg_dump --format=custom --no-owner --no-acl \
  --file="open-monastery-$(date -u +%Y-%m-%d).dump" \
  "$DATABASE_URL"
```

Simpan cadangan terenkripsi di luar repositori aplikasi dan proyek Supabase. Pertahankan sedikitnya empat cadangan mingguan dan dua belas bulanan, sesuai aturan retensi dan privasi vihara. Setiap bulan, pulihkan cadangan terbaru ke proyek disposable yang kosong dan periksa skema/migrasi serta beberapa data contoh. Jangan pernah menguji pemulihan dengan menimpa produksi.

`pg_dump` tidak menyertakan byte objek Storage. Cadangkan objek `public-images` dan `private-donations` secara terpisah melalui proses penyalinan objek terenkripsi dengan akses terbatas, pertahankan privasi bucket, dan pastikan objek donasi tetap privat setelah pemulihan.

#### Storage dan pemeriksaan rutin

- Periksa penggunaan Storage Supabase setidaknya setiap bulan. Gunakan **1 GB** sebagai batas perencanaan free tier untuk deployment ini; periksa dashboard paket Supabase karena kuota dapat berubah. Beri peringatan kepada operator saat mendekati 70% dan 90%.
- Sebelum menghapus gambar, pastikan gambar tidak dirujuk oleh konten, revisi, atau data donasi. Aplikasi mencegah penghapusan media yang masih dirujuk; jangan lewati perlindungan tersebut.
- Setiap bulan, tinjau pengguna Auth serta aktivitas owner/editor, pastikan pendaftaran publik tetap nonaktif, periksa log error aplikasi dan Supabase, serta pastikan respons admin tidak menggunakan cache publik.
- Setelah perubahan migrasi atau platform, jalankan `npm run lint`, `npm run typecheck`, `npm run test`, dan `npm run build`, lalu uji login, MFA TOTP, halaman publik, akses Storage, dan perilaku no-store admin di proyek nonproduksi.

#### Pemulihan MFA darurat

1. Pertahankan dua owner aktif yang dikelola secara individual agar satu owner dapat memulihkan faktor TOTP owner lain melalui **Admin > Users**. Akun yang dipulihkan harus mendaftarkan ulang TOTP di `/admin/mfa`.
2. Lindungi akun pemilik proyek Supabase dengan MFA tersendiri dan simpan aksesnya di pengelola kata sandi resmi organisasi. Jika tidak ada owner aplikasi yang dapat masuk, gunakan akses pemilik proyek Supabase yang terlindungi tersebut untuk memverifikasi identitas staf dan memulihkan faktor Auth melalui antarmuka administrasi Auth resmi Supabase.
3. Jangan menonaktifkan RLS, mengaktifkan pendaftaran publik, mengubah data internal MFA secara langsung, membagikan secret pemulihan, atau melonggarkan MFA untuk memperoleh akses. Catat insiden, rotasi kredensial yang terpapar, pulihkan dua owner aktif, lalu verifikasi sesi `aal2`.
