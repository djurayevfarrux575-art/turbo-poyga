# Turbo Poyga 3D

Brauzerda ishlaydigan 3D poyga o'yini. Node.js 18+ kerak. Login yoki o'yin tokeni kerak emas.

## Kompyuterda ishga tushirish

1. ZIP arxivni bitta papkaga chiqaring.
2. Shu papkada terminal/CMD oching.
3. `npm start` yoki `node server.js` yozing.
4. Brauzerda `http://localhost:3000` ni oching.
5. Telefon bilan bir Wi-Fi tarmog'ida sinash uchun server ko'rsatgan LAN manzilini oching.

## Do'st bilan internet orqali o'ynash

Internet orqali o'ynash uchun serverni internetga joylash kerak. Masalan, Node.js web-service hostingida:
1. Loyihani GitHub repository'ga yuklang.
2. Hosting xizmatida yangi Web Service yarating va repository'ni ulang.
3. Build command: `npm install` (qo'shimcha paket yo'q).
4. Start command: `npm start`.
5. Hosting bergan HTTPS manzilni oching. Ikkala o'yinchi ham shu bitta manzilga kiradi.
6. Birinchi o'yinchi Online bo'limida xona yaratadi va poyga oynasidagi **Do'stga havola** tugmasini bosadi.
7. Havolani do'stiga yuboradi. Do'sti havolani ochsa, xona kodiga avtomatik qo'shiladi.

Eslatma: server ishlayotgan bo'lishi kerak. Xonalar hozircha server xotirasida saqlanadi; server qayta ishga tushsa ochiq xonalar yopiladi. Hosting xizmatining bepul rejasi, uxlab qolish va foydalanish cheklovlari bo'lishi mumkin. Uchuvchi loyiha uchun akkaunt/token shart emas, ammo hosting akkaunti kerak bo'lishi mumkin.

## Yangilangan imkoniyatlar

- Three.js yordamida 3D poyga maydoni, kamera va mashina modellari.
- Mashina turlariga qarab kuzov ko'rinishi farqlanadi.
- Tuning: dvigatel, turbo va boshqaruvni 5 darajagacha oshirish.
- Xona havolasi orqali do'stni avtomatik qo'shish.
- Avvalgi garaj, tangalar, xaritalar, botlar va klaviatura/telefon boshqaruvi saqlangan.

## Boshqaruv

- Gaz: `W` yoki yuqoriga
- Tormoz: `S` yoki pastga
- Burilish: `A` / `D` yoki chap/o'ng
- Telefonda ekrandagi boshqaruv tugmalari.

3D modul Three.js kutubxonasini jsDelivr CDN orqali yuklaydi, shuning uchun birinchi yuklashda internet kerak.
