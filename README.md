# VizzioCraft — Interactive 3D Laptop Web Experience

Pengalaman web interaktif berbasis **Laravel**, **Three.js**, **Lenis**, dan **Blender 5.3** yang menggabungkan scene meja kerja 3D fotorealistis dengan transisi scroll langsung masuk ke dalam layar laptop menuju Hero Section website.

![VizzioCraft 3D Laptop Preview](docs/preview.png)

## Fitur Utama

- **Scroll-Driven 3D Entrance:** Saat halaman di-scroll, tutup laptop Lenovo LOQ terbuka halus pada sumbu engsel belakang, lalu kamera meluncur masuk langsung ke layar laptop.
- **Green-Screen Portal & 3D Screen Tracking:** Panel layar laptop (`Screen_Display_Replaceable`) bertindak sebagai cutout transparan WebGL yang menampakkan **Navbar & Hero Section HTML asli** di belakangnya, lengkap dengan proyeksi 3D-to-2D (`perspective` + `rotateX` + rasio skala presisi).
- **Lenis Smooth Scroll:** Pergerakan scroll mengalir mulus dengan damping eksponensial berbasis `dt` dari scene 3D hingga seluruh isi website.
- **Pencahayaan & Material Fotorealistis:**
  - `ACESFilmicToneMapping`, `exposure: 0.85`, output `sRGB`, dan `PCFSoftShadowMap` (`2048×2048` desktop / `1024×1024` mobile).
  - HDRI interior ruang kerja (CC0 Poly Haven), lampu meja hangat 3200K sebagai key light utama dengan `decay: 2`, fill light netral, rim light dingin lembut, dan Contact AO di bawah semua objek.
  - Meja kayu walnut 2K PBR, dinding plester limewash `#9C7A58` dengan normal map 2K, deskmat kain berjahit, serta properti meja 3D (lampu meja, mug keramik dengan uap halus, sukulen dalam pot, mouse matte, buku catatan + pena, dan rak dinding).
- **Responsif Desktop & Mobile:** Penyesuaian FOV otomatis untuk layar potret HP agar bodi laptop tetap utuh di dalam frame.

## Tech Stack

- **Backend:** Laravel 13 (PHP 8.3+)
- **3D & Animasi:** Three.js (`GLTFLoader`, `RGBELoader`, `RoomEnvironment`), Lenis Smooth Scroll
- **Styling & Build:** Tailwind CSS v4, Vite 8
- **3D Modeling & Assets:** Blender 5.3 (`.glb`), Poly Haven CC0 (HDRI & 2K PBR Textures)

## Struktur Proyek Utama

```text
├── docs/
│   └── preview.png               # Render preview 3D scene
├── public/
│   ├── hdri/studio_office_1k.hdr # Environment HDRI interior (CC0)
│   ├── models/
│   │   ├── laptop.glb            # Model 3D Laptop Lenovo LOQ
│   │   └── office_props.glb      # Properti meja kantor (lampu, mug, sukulen, mouse, buku, rak)
│   └── textures/
│       ├── oak/                  # Tekstur PBR 2K kayu meja (diffuse, normal, roughness)
│       └── wall/                 # Tekstur PBR 2K plester dinding (diffuse, normal)
├── resources/
│   ├── css/app.css
│   ├── js/
│   │   ├── app.js                # Inisialisasi Lenis & scene 3D
│   │   └── laptop3d.js           # Engine Three.js, lighting, PBR, scroll & screen tracking
│   └── views/welcome.blade.php   # Stage 3D + Hero Section (White & Grey)
└── routes/web.php
```

## Cara Menjalankan Secara Lokal

```bash
# 1. Clone repository
git clone https://github.com/Adiwijaya11/3dlaptop-blender.git
cd 3dlaptop-blender

# 2. Install dependensi PHP & JavaScript
composer install
npm install

# 3. Siapkan environment Laravel
cp .env.example .env
php artisan key:generate

# 4. Build aset frontend & jalankan server
npm run build
php artisan serve
```

Buka `http://127.0.0.1:8000` di browser dan scroll ke bawah untuk mencoba animasi membuka laptop dan masuk ke website.
