# SFR Ramadan v3.2.1 — Pengurusan Program Ramadan
Surau Flora Rosa · Presint 11, Putrajaya. React + TypeScript + Vite, PWA offline dengan data dan gambar dalam browser. Sistem beroperasi secara lokal; tiada backend, login admin berasingan atau penyelarasan antara peranti. 

## Pemasangan dan naik taraf
Node.js 22.18+ disarankan.
```bash
npm ci
npm run dev
npm test
npm run build
npm run preview
```
1. **Eksport JSON backup versi sebelumnya terlebih dahulu.**
2. Gantikan isi folder root repositori sedia ada dengan source ini (termasuk folder .github). Kekalkan URL/origin yang sama untuk mengekalkan localStorage. Key storan asal `sfr-kuliah-v1` dikekalkan. Backup V1–V4 boleh dibaca; nama fail backup baharu bertarikh (format deduplikasi serasi). Gambar dan data kuliah bulanan lama kekal diarkibkan.
3. Jika GitHub Pages: push ke main; Settings > Pages > Source GitHub Actions. Workflow disediakan. Jangan commit data asal, backup atau gambar sulit.
4. iPhone/iPad: buka production dalam Safari > Share > Add to Home Screen. PWA boleh beroperasi offline selepas service worker cache aset. Reka bentuk gelap responsif, kalendar penuh kekal menggunakan hijau/kuning/putih seperti versi lama.
5. Jika URL/peranti berubah, guna Backup > Restore. Data tidak diselaraskan antara peranti.

## Menu
- Jadual Ramadan: kalendar dan editor jadual harian; program khas/manual seperti Khatam Al-Quran, catatan tazkirah, tugasan berulang. Klik Poster hari ini atau Eksport poster jadual A4.
- Petugas: nama, gambar, carian, peranan berbilang, edit profil.
- Saguhati: dashboard mengikut peranan dengan kadar individu, jumlah sesi daripada jadual dan status.
- Poster: penjana poster harian dan jadual A4.
- Tetapan: mula Ramadan, 29/30 hari, kadar lalai, muat naik/buang logo rasmi untuk poster.
- Backup: eksport/pulih JSON dan backup Google Drive melalui OAuth (perlu konfigurasi sendiri).

## Saguhati
Empat subseksyen utama: Imam Terawih, Bilal Terawih, Imam Qiamullail, Penceramah Kuliah Subuh. Tazkirah Terawih dan Kuliah Lain turut dikekalkan sebagai subseksyen tambahan. 
- Setiap individu mempunyai kadar bagi setiap peranan. Isi kadar setiap sesi kemudian keluar daripada medan (blur) untuk simpan. Sesi dikira daripada tugasan aktif, bukan input manual. Contoh: kadar RM150 × 2 sesi = RM300.
- Tanda selesai (hijau) untuk semua sesi dalam peranan itu selepas bayaran sebenar. Tanda belum (merah) menetapkan semula jumlah bayaran rekod aktif kembali RM0 selepas pengesahan. Petugas tanpa sesi mempunyai status neutral Tiada tugasan. Kadar kosong bukan RM0. Kadar RM0 bermaksud tiada bayaran diperlukan dan dikira selesai.
- Kadar berbeza daripada versi lama ditunjukkan sebagai bercampur; isi kadar yang seragam untuk semua sesi. Sistem menyekat kadar yang lebih rendah daripada jumlah yang telah direkodkan untuk mana-mana sesi. Bayaran separa lama dipelihara dan statusnya Belum sehingga diselesaikan.
- Tugasan baharu menggunakan kadar individu bagi role yang sama, atau kadar lalai jika tiada kadar individu / sesi lama. Tambahan tugasan dengan kadar positif menetapkan status kumpulan kepada Belum.
- Tarikh bayaran terakhir dan rujukan tidak dipaparkan atau dieksport di dashboard; medan sejarah kekal dalam backup demi keserasian. CSV ringkasan memaparkan nama, peranan, kadar, bilangan, jumlah dan status.
- Tiada transaksi wang automatik. Dashboard merupakan rekod dalaman, bukan pembayaran sebenar.

## Import jadual: GANTIKAN (bukan merge)
Pada Jadual Ramadan > Import jadual, pilih .xlsx/.csv/.tsv (had 10 MB), Google Sheets (pautan tab yang boleh dibaca), atau tampal data. Fail Excel dengan lembaran Jadual Ramadan diutamakan.
- Jika data sah dan tiada konflik, jadual **terus diganti** tanpa klik tambahan. Semua hari, tugasan, catatan kosong menggantikan data lama; profil, gambar, kadar individu dan bayaran bagi tugasan yang sama (nama, peranan, hari) dikekalkan.
- Jika ada hari hilang, tarikh tak sepadan, lajur peranan/catatan yang berisi sebelum ini tetapi tiada dalam fail, pendua, lembaran ambigu, atau tugasan berbayar akan dikeluarkan, sistem memaparkan semakan. Admin lokal mesti tandakan kelulusan dan klik Lulus & ganti jadual. Baris tidak sah dilangkau, pendua sama disatukan; beberapa individu berlainan bagi peranan/hari sama dibenarkan. Tiada nama/tarikh sah langsung = disekat sepenuhnya.
- Setiap import berjaya menyimpan satu snapshot keadaan sebelum import, termasuk saguhati lama yang dikeluarkan; gunakan Pulihkan jadual sebelum import untuk undo. Undo turut mengembalikan rekod lain kepada keadaan snapshot, jadi backup sebelum undo jika perlu. Snapshot sebelumnya ditindih apabila import baharu berjaya.
- Fail .xls lama perlu disimpan semula sebagai .xlsx. Jika Google Sheets dihalang akses/CORS, muat turun Excel/CSV atau salin-tampal; jangan ubah privasi sheet.
- Lajur disokong: Bil. Ramadan | Tarikh Hijrah | Tarikh Masihi | Hari | Imam | Program Tazkirah & Kuliah | Bilal | Qiamullail | Kuliah Subuh | Tazkirah Terawih | Kuliah Lain | Catatan Tazkirah Terawih. Lajur Program Tazkirah & Kuliah ialah teks program/catatan, bukan nama penceramah automatik. Asingkan beberapa nama dengan /, ; atau baris baru. Tiada import transaksi saguhati dari lembaran lain.

## Poster A4 landscape
Poster harian menggunakan template Ihya Ramadan biru malam/emas, tajuk besar, foto petugas, lencana 1448H/2027M serta tarikh / hari. Pilihan hijau klasik juga tersedia, dan digunakan secara automatik jika melebihi enam petugas. Poster jadual menggunakan gaya kalendar putih, hijau zamrud dan emas seperti rujukan SFR, dengan tajuk besar, gambar bulat, hari Ahad–Sabtu, angka Ramadan serta tarikh Masihi. Muat naik logo rasmi di Tetapan. Gunakan foto PNG/WebP berlatar telus jika mahu gaya cutout; aplikasi tidak membuang latar secara automatik.
- **Poster harian:** pilih hari dan semak program (Solat Terawih, Kuliah Subuh, Qiamullail, Tazkirah, Kuliah Lain, Program Khas). Imam / bilal / penceramah diambil daripada jadual dan gambar direktori. Program khas manual diambil daripada catatan. Nama hari terawih berdasarkan konvensyen hari yang dipilih pada jadual sedia ada — semak khususnya Pra-Ramadan/malam pertama sebelum edaran.
- **Poster jadual:** seluruh bulan termasuk Pra-Ramadan dengan penjajaran hari sebenar Ahad–Sabtu, atau kelompok sehingga 7 hari dengan gambar lebih besar. Penanda hijau/kuning/putih untuk status imam dan bilal, merah untuk tazkirah dan jalur ungu 21 hingga akhir Ramadan. Semua tugasan dipaparkan setakat boleh dimuatkan. Eksport disekat jika ada nama/catatan terpotong; pilih julat 7 hari atau program harian. 
- Klik Jana pratonton poster dahulu, kemudian Muat turun PNG (2970 × 2100 px) atau PDF (297 × 210 mm A4). Tiada data saguhati pada poster. Inisial menggantikan gambar yang tiada, dan peranan belum ditugaskan ditandakan jelas.
- Logo sebenar perlu dimuat naik oleh admin jika belum tersimpan; tiada logo rasmi direka.

## Tarikh
Tarikh lalai rujukan asal `Jadual_Ramadan_2027_1448H.xlsx`: 1 Ramadan 8 Feb 2027, 30 Ramadan 9 Mac, Pra-Ramadan 7 Feb; Nuzul Al-Quran 24 Feb (17 Ramadan). Tertakluk pengisytiharan rasmi. Slot malam mengikut tarikh dalam jadual sedia ada, tidak dianjak automatik.

## Status pengesahan
- 15 ujian unit lulus (termasuk ujian Drive dengan respons API tiruan) (tarikh, keserasian backup, dashboard saguhati/rate per peranan, status, penggantian import dan konflik, program poster).
- Build TypeScript, Vite dan PWA lulus.
- Fail Excel rujukan sebenar dan fixture berisi nama rekaan diuji dengan adapter XML Node; browser produksi menggunakan DOMParser asal.
- Poster harian, seluruh Ramadan dan 7 hari diuji melalui renderer Canvas Node dengan data/gambar ujian, 2970 × 2100 px. 
- Ujian browser end-to-end, pemasangan iPhone/iPad dan import terus URL Google Sheets belum disahkan kerana browser lokal tidak tersedia. Tiada deployment production dilakukan.

## Backup Google Drive
Backup adalah salinan manual, bukan pangkalan data bersama / sync masa nyata. Gunakan akaun rasmi Gmail surau yang mempunyai akses kepada fail: semua rekod petugas, gambar, jadual, saguhati, logo dan arkib lama termasuk dalam salinan. Jangan kongsi fail secara umum. Simpan eksport JSON lokal sebagai salinan tambahan.

### Konfigurasi sekali sahaja
1. Dengan akaun Google rasmi surau, buka [Google Cloud Console](https://console.cloud.google.com/), buat/pilih projek Google Cloud dan aktifkan [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com).
2. Google Auth Platform: sediakan Branding, Audience dan Data Access untuk aplikasi. Jika menggunakan Gmail biasa, pilih External; semasa status Testing, masukkan Gmail surau sebagai Test user. Untuk Google Workspace, Internal hanya sesuai jika semua pengguna berada dalam organisasi tersebut. Tambah scope `https://www.googleapis.com/auth/drive.file` (akses fail yang dibuat oleh aplikasi), serta openid dan email untuk pengesahan alamat akaun.
3. Clients > Create client > Web application. Pada Authorized JavaScript origins, masukkan origin website sebenar, misalnya `https://surauflorarosa.github.io` (tanpa path repositori). Untuk pembangunan, masukkan origin tepat yang digunakan, misalnya `http://localhost:5173` atau `http://localhost:4173`. Tiada redirect URI diperlukan untuk model token popup. Jangan masukkan atau commit client secret, refresh token atau kata laluan.
4. Salin **OAuth Client ID** yang berakhir dengan `.apps.googleusercontent.com`. Buka SFR Ramadan > Backup > Konfigurasi Google OAuth, alamat Gmail rasmi `surauflorarosa@gmail.com` telah diisi secara lalai; masukkan Client ID tersebut dan simpan. Jika telah ada konfigurasi tempatan, pastikan e-mel tersebut betul. ID ini bukan secret; konfigurasi disimpan secara lokal, ulang konfigurasi yang sama pada peranti lain. Gunakan OAuth project dan client ID yang sama untuk akses fail backup terdahulu.
5. Tekan Hubungkan Gmail surau, pilih akaun rasmi, beri kebenaran yang diminta. Jika popup gagal pada PWA iPhone, buka URL biasa dalam Safari/Chrome (bukan browser dalam aplikasi lain).
6. Klik Simpan backup ke Drive dan sahkan. Setiap klik menghasilkan fail JSON bertarikh baharu (tiada timpa fail lama). Pilih Pulihkan pada fail dikehendaki, sahkan penggantian data lokal. Sebelum pulih, eksport backup keadaan semasa. Boleh buka Google Drive biasa untuk melihat fail JSON.
7. Token akses hanya dalam memori sesi tab; sambung semula selepas token tamat atau aplikasi ditutup. Putuskan sesi hanya membuang sesi dalam aplikasi, bukan membatalkan akses Google; jika perlu, batalkan menerusi tetapan keselamatan akaun Google. Tiada token, kata laluan atau Client ID dimasukkan dalam fail backup data. Tiada auto-upload dan tiada login admin berasingan.

Rujukan rasmi:
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developers.google.com/workspace/drive/api/guides/manage-uploads

**Status ujian:** Ujian unit mensimulasikan Drive API (semakan e-mel, akses, senarai, upload kecil/besar dan pemulihan). Sambungan live ke akaun rasmi belum diuji, kerana Client ID dan persetujuan akaun sebenar belum diberikan. Operasi backup Drive memerlukan Internet.

## Perubahan v3.2.0
- Poster jadual A4 dikemas kini kepada gaya kalendar yang dirujuk, menggunakan foto sebenar daripada direktori petugas dan logo daripada Tetapan. Maklumat bank/QR daripada gambar contoh tidak disalin.
- Akaun Gmail rasmi surau telah dipraisi. OAuth Client ID, persetujuan Google dan ujian sambungan sebenar masih diperlukan.

## Hotfix macOS v3.2.1
- Komponen UI `DriveBackupView.tsx` mempunyai nama berbeza daripada helper `driveBackup.ts`; import tidak lagi bertembung pada filesystem case-insensitive.
- Vite mengimbas `index.html` sahaja untuk dependency optimization.
- Jika Finder mencipta salinan seperti `index 2.html`, alihkan salinan itu ke folder backup di luar projek. Apabila upgrade, ekstrak ZIP ke folder kosong dahulu, jangan pilih Keep Both untuk fail source. Kekalkan folder .git bagi workflow repositori asal.
- Gunakan origin/port yang sama (contoh http://localhost:5173) untuk akses localStorage sedia ada. Hentikan dev server lama menggunakan Ctrl+C sebelum menjalankan yang baharu.

## v3.3.0 — Gambar petugas: buang latar secara automatik

- Petugas → pilih profil → muat naik gambar. Model mengesan individu utama, mengasingkan latar, mengekalkan tubuh/wajah, dan merapatkan ruang kosong dengan margin putih. Semak pratonton Asal / Latar putih, kemudian klik **Simpan gambar**. Gambar sebelumnya kekal selagi tidak disahkan.
- Gambar lama boleh diproses melalui **Buang latar gambar sedia ada**. Semua poster dan jadual menggunakan gambar tersimpan; foto/logo lain tidak diubah. Pilih gambar seorang individu yang jelas. Model boleh tersalah mengesan bahagian kompleks, maka semak hasilnya dan cuba gambar lain jika perlu.
- MediaPipe Tasks Vision 0.10.14 berjalan dalam browser. Model Selfie Segmenter disediakan dari aset laman ini, bukan API upload foto pihak ketiga. WASM pertama kali perlu dimuat turun (~9 MB); selepas cache tersedia ia boleh diproses offline. Tiada API key diperlukan. Model: https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite (SHA-256: 191ac9529ae506ee0beefa6b2c945a172dab9d07d1e802a290a4e4038226658b). MediaPipe: https://github.com/google-ai-edge/mediapipe (Apache-2.0).
- `npm ci && npm run build` untuk update manual, atau GitHub Actions deploy seperti biasa. Storan dan format backup tidak diubah.

## v3.3.1 — Auto buang latar gambar lama semasa menjana poster

- Klik **Jana pratonton poster** seperti biasa. Gambar petugas yang telah ada dalam profil sebelum v3.3.0, termasuk gambar daripada backup lama, diproses secara automatik untuk poster harian dan jadual. Hanya gambar petugas yang termasuk dalam poster diproses. Gambar asal tidak diubah; hasil sementara dicache sepanjang sesi untuk mengelakkan pemprosesan berulang.
- Gambar baharu yang disahkan melalui editor ditandakan telah diproses. Jika model tidak dapat memproses sesuatu gambar, poster memaparkan inisial dan amaran nama petugas, bukan memaparkan gambar asal tanpa pemotongan.
- Kad foto template biru menggunakan latar putih penuh, memusatkan potret dan mengekalkan bahagian tubuh yang tersedia. Data jadual, profil dan saguhati dikekalkan.

## v3.4.0 — Direktori, tugasan berulang, tarikh dan ikon profil
- Direktori: no. telefon dan no. plat kereta (pilihan). Maklumat ini hanya dalam storan admin dan backup; tidak dicetak pada poster atau eksport jadual.
- Kalendar memasukkan 30 Syaaban / Malam 1 Ramadan pada tarikh sebelumnya (7 Februari mengikut perancangan asal). Nombor malam ialah malam selepas Maghrib: 1 Ramadan = Malam 2. Tarikh Masihi dan ID tugasan yang telah direkodkan tidak berubah. Hari Ramadan terakhir kekal tersedia untuk program siang dan semakan pengisytiharan Syawal. 10 malam terakhir ditandakan berdasarkan bilangan 29/30 malam.
- Semak nama petugas yang bertugas pada dua atau lebih tarikh, pilih tarikh untuk terus ke butiran, atau tambah tugasan pada beberapa tarikh tidak berturutan. Duplikasi peranan/petugas/tarikh disekat.
- Tarikh semasa mengikut zon Asia/Kuala_Lumpur: takwim rasmi [JAKIM e-Solat](https://www.e-solat.gov.my/) WLY01 Putrajaya, melalui `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=month&zone=WLY01`. Tarikh sah yang sudah diperoleh disimpan untuk kegunaan luar talian; jika tiada tarikh semasa, sistem nyatakan belum disahkan. Takwim ini tidak menukar tarikh perancangan Ramadan secara automatik.
- Gambar: potret bersih berlatar putih dikekalkan untuk poster harian; ikon profil 320×320 dengan fokus muka/bahu dipaparkan bulat dalam direktori, jadual, saguhati dan poster jadual. Model pengesanan muka MediaPipe BlazeFace (Apache-2.0, sumber rasmi [model](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite), SHA256 b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f) diproses dalam browser; jika muka tidak dikesan, potret atas digunakan dan admin boleh semak pratonton. Profil lama diproses ketika diperlukan, atau simpan ikon melalui Proses semula gambar / ikon profil.
- Tiada migrasi pangkalan data. Storan browser + backup JSON/Google Drive sesuai untuk seorang admin; jika beberapa AJK perlu mengurus data yang sama pada peranti berlainan, gunakan database berpusat, autentikasi, polisi akses dan storan gambar berasingan. Backup bukan penyegerakan langsung. Simpan fail backup secara peribadi.

## v3.4.1 — Jadual Ramadan dengan gambar dan nama
- Paparan kalendar bulanan memaparkan nama, ikon profil dan peranan setiap petugas dalam kotak hari, termasuk 30 Syaaban.
- Paparan Senarai menjadi lalai pada telefon; Kalendar masih boleh dipilih dengan tatal mendatar. Semua nama dipaparkan tanpa dipotong, dan inisial digunakan jika gambar belum tersedia.
- Status imam/bilal, tazkirah, program khas dan penanda 10 malam terakhir dikekalkan. Klik hari untuk terus ke butiran tugasan.
- Tiada perubahan format data, storan, saguhati, backup atau database.

## Database Supabase (v3.5.0)

Project SFR Ramadan: `yxdwqktvortwxpjprhjo` (Singapore), berasingan daripada database Kelas Mengaji. Migration SQL telah diterapkan pada projek ini dan disimpan bersama arkib konfigurasi peribadi; jangan jalankan sekali lagi pada database yang sama.

### Setup pertama (admin sahaja)

1. Pada Mac yang mempunyai semua petugas/jadual sebenar, buka SFR Ramadan dan eksport JSON dari tab **Backup**. Simpan salinan Google Drive juga sebelum kemas kini.
2. Dalam [Supabase Authentication → Users](https://supabase.com/dashboard/project/yxdwqktvortwxpjprhjo/auth/users), ciptakan akaun admin yang telah dibenarkan dalam senarai akses private Supabase dengan kata laluan aplikasi yang kukuh dan unik, dan sahkan pemilikan e-mel. Jangan guna kata laluan Gmail. Jangan kongsikan kata laluan dalam repo, chat atau frontend. Kekalkan pengesahan e-mel di Auth; RLS memerlukan akaun rasmi yang disahkan.
3. Selepas v3.5.0 dideploy ke URL GitHub Pages yang sama, pada Mac buka **Backup → Database Supabase**. Log masuk dengan akaun tadi.
4. Jika status cloud menyatakan *Belum ada data*, tekan **Muat naik data asal** dan semak bilangan petugas/tugasan sebelum mengesahkan. Jangan mulakan dari telefon kosong.
5. Pada telefon, buka website yang sama → Backup → Database Supabase → Log masuk → **Muat turun cloud**. Eksport data lokal sebelum menggantikannya jika peranti sudah ada data.
6. Selepas mengubah jadual/petugas/saguhati, pilih **Simpan perubahan ke cloud**. Pada peranti lain, pilih **Muat turun cloud** sebelum mengedit versi baharu. Operasi ini manual; tiada penyelarasan automatik background.

Data disimpan sebagai snapshot ber-versi untuk mengekalkan format backup sedia ada, gambar yang dideduplicate, tetapan, arkib jadual, kadar dan status bayaran. Konflik revision (peranti lain telah menyimpan versi baharu) tidak akan menimpa cloud. Eksport JSON lokal dan semak perubahan sebelum muat turun versi terbaru. View SQL `sfr_petugas`, `sfr_jadual` dan `sfr_saguhati` hanya untuk bacaan admin. Bucket `sfr-petugas` adalah private dan tersedia untuk peralihan imej berasingan pada masa hadapan; versi ini menyimpan gambar sebagai sebahagian snapshot. Hanya publishable key boleh berada dalam frontend; service-role key tidak digunakan. Sesi login disimpan dalam memori (log masuk semula selepas reload). Log keluar tidak memadam data lokal. Gunakan peranti admin sendiri sahaja; jangan publish fail JSON yang mengandungi telefon, no plat atau bayaran.

Jika akaun GitHub dipindah, kekalkan Supabase project URL dan publishable key. Tidak perlu migrasi database semata-mata kerana URL website berubah; eksport JSON daripada URL lama dahulu kerana browser menyimpan data lokal berasingan mengikut origin.


Ujian: `npm run test` dan `npm run build`. Ujian browser tambahan `tests/cloud-sync.browser.cjs` menggunakan respons Supabase palsu sepenuhnya (tidak menulis ke cloud sebenar); jalankan dengan Playwright/Chromium dan preview lokal pada port 4218, atau tetapkan `SFR_TEST_ORIGIN` dan `CHROMIUM_EXECUTABLE`.
