<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>VizzioCraft | Interactive 3D Experience</title>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Syne:wght@700;800&display=swap" rel="stylesheet">

    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-[#fafafa] text-zinc-900 antialiased overflow-x-hidden">

    <!-- STAGE 1 + HERO: Pinned together behind the 3D laptop green-screen -->
    <div
        id="scroll-stage"
        class="relative h-[280svh] w-full"
        aria-label="Animasi scroll membuka laptop VizzioCraft"
    >
        <!-- Real Website Screen (White & Grey Navbar + Boot Loader + Hero) tracked 1:1 to 3D laptop display -->
        <section
            id="hero"
            class="sticky top-0 z-10 h-[100svh] w-full bg-[#fafafa] overflow-hidden"
        >
            <div
                id="hero-scale-target"
                class="relative h-[100svh] w-full flex flex-col origin-center will-change-transform bg-[#fafafa]"
            >
                <!-- Subtle light grey architectural wash -->
                <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(228,228,231,0.65)_0%,rgba(250,250,250,0)_55%)]"></div>

                <!-- Navbar inside the laptop screen (White & Grey, tracks 1:1 with Hero) -->
                <header id="site-navbar" class="relative z-20 border-b border-zinc-200 bg-white/90 backdrop-blur-md">
                    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <a href="#hero" class="text-lg font-extrabold tracking-tight text-zinc-950" style="font-family: 'Syne', sans-serif;">
                            VizzioCraft
                        </a>
                        <nav aria-label="Navigasi utama" class="hidden sm:flex items-center gap-7 text-sm font-medium text-zinc-600">
                            <a href="#hero-anchor" class="hover:text-zinc-950 transition-colors">Beranda</a>
                            <a href="#kapabilitas" class="hover:text-zinc-950 transition-colors">Kapabilitas</a>
                            <a href="#alur" class="hover:text-zinc-950 transition-colors">Pipeline 3D</a>
                        </nav>
                        <button
                            id="btn-return-laptop"
                            type="button"
                            class="min-h-[38px] rounded-lg border border-zinc-300 bg-zinc-100 px-3.5 text-xs sm:text-sm font-semibold text-zinc-900 hover:bg-zinc-200 transition-all cursor-pointer opacity-0 pointer-events-none"
                        >
                            Kembali ke Laptop 3D
                        </button>
                    </div>
                </header>

                <!-- Hero Content (White & Grey Editorial Split) -->
                <div class="relative z-10 flex-1 flex items-center">
                    <div class="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
                        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                            <div class="lg:col-span-7">
                                <p class="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                                    VizzioCraft Studio
                                </p>
                                <h1
                                    class="mt-4 text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.05] tracking-tight text-zinc-950"
                                    style="font-family: 'Syne', sans-serif;"
                                >
                                    Antarmuka Web 3D yang Bersih &amp; Terasa Nyata.
                                </h1>
                                <p class="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-zinc-600">
                                    Dari model Blender hingga pengalaman WebGL real-time di browser. Dirancang presisi agar ringan, interaktif, dan menyatu dengan produk Anda.
                                </p>
                                <div class="mt-8 flex flex-wrap items-center gap-3">
                                    <a
                                        href="#kapabilitas"
                                        class="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-zinc-900 px-6 text-sm font-semibold text-white hover:bg-zinc-800 transition-colors"
                                    >
                                        Lihat Kapabilitas
                                    </a>
                                    <a
                                        href="#alur"
                                        class="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-300 bg-white px-6 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors"
                                    >
                                        Cara Kerja Pipeline
                                    </a>
                                </div>
                            </div>

                            <!-- Right Architectural Spec Panel (Light Grey & White) -->
                            <div class="hidden lg:block lg:col-span-5">
                                <div class="rounded-2xl border border-zinc-200 bg-zinc-100/80 p-6 space-y-3">
                                    <div class="rounded-xl border border-zinc-200 bg-white p-4">
                                        <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">01 / Asset Pipeline</span>
                                        <p class="mt-1 text-sm font-semibold text-zinc-900">Blender 5.3 ke glTF PBR</p>
                                        <p class="mt-0.5 text-xs text-zinc-500">Geometri rapi, material matte fisik, dan tekstur 2K ringan.</p>
                                    </div>
                                    <div class="rounded-xl border border-zinc-200 bg-white p-4">
                                        <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">02 / Rendering</span>
                                        <p class="mt-1 text-sm font-semibold text-zinc-900">Three.js ACES Filmic</p>
                                        <p class="mt-0.5 text-xs text-zinc-500">HDRI ruang kerja, soft shadow, dan pantulan alami.</p>
                                    </div>
                                    <div class="rounded-xl border border-zinc-200 bg-white p-4">
                                        <span class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">03 / Interaksi</span>
                                        <p class="mt-1 text-sm font-semibold text-zinc-900">Scroll &amp; Screen Tracking</p>
                                        <p class="mt-0.5 text-xs text-zinc-500">Transisi mulus dari objek 3D langsung ke antarmuka web.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </section>

        <!-- 3D Laptop Green-Screen Layer sitting directly on top of #hero -->
        <section
            id="laptop-gate"
            class="sticky top-0 z-20 -mt-[100svh] h-[100svh] w-full overflow-hidden pointer-events-auto will-change-[opacity]"
        >
            <div
                id="laptop-3d-canvas"
                class="h-full w-full"
                role="img"
                aria-label="Laptop 3D Lenovo LOQ yang terbuka, menyala, dan masuk ke website saat di-scroll"
            ></div>

            <!-- Error State -->
            <div
                id="laptop-3d-error"
                class="hidden absolute inset-0 z-30 flex flex-col items-center justify-center bg-zinc-950 p-6 text-center"
            >
                <p class="text-lg font-semibold text-white">Model 3D gagal dimuat</p>
                <p class="mt-1 text-sm text-zinc-400">Pastikan WebGL aktif di browser Anda.</p>
                <button
                    id="laptop-3d-retry"
                    type="button"
                    class="mt-4 min-h-[44px] rounded-md bg-white px-5 text-sm font-semibold text-zinc-950 cursor-pointer"
                >
                    Coba Lagi
                </button>
            </div>

            <!-- Bottom Scroll Indicator (high-contrast pill) -->
            <div class="pointer-events-none absolute bottom-6 inset-x-0 z-20 flex justify-center px-4">
                <div class="flex flex-col items-center gap-2 rounded-full border border-white/15 bg-zinc-950/85 px-5 py-2.5 backdrop-blur-md shadow-lg">
                    <p id="scroll-hint-text" class="text-xs sm:text-sm font-semibold text-white">
                        Scroll ke bawah untuk membuka laptop
                    </p>
                    <div class="h-1 w-40 overflow-hidden rounded-full bg-white/20">
                        <div id="scroll-progress-bar" class="h-full w-0 bg-zinc-200"></div>
                    </div>
                </div>
            </div>
        </section>
    </div>

    <div id="hero-anchor" class="h-0"></div>

    <!-- STAGE 2: Website Content Below Hero (White & Grey Theme) -->
    <main id="main-website" class="relative z-10 bg-white text-zinc-900">
        <!-- Kapabilitas Section -->
        <section id="kapabilitas" class="border-t border-zinc-200 py-16 sm:py-24">
            <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <h2 class="text-2xl sm:text-3xl font-extrabold text-zinc-950" style="font-family: 'Syne', sans-serif;">
                    Dibangun untuk Pengalaman Spatial Web
                </h2>
                <div class="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div class="rounded-xl border border-zinc-200 bg-zinc-50 p-6">
                        <h3 class="text-lg font-bold text-zinc-950">Real-Time Three.js</h3>
                        <p class="mt-2 text-sm leading-relaxed text-zinc-600">
                            Render PBR, refleksi environment ruangan, dan animasi kamera mulus langsung di browser tanpa plugin tambahan.
                        </p>
                    </div>
                    <div class="rounded-xl border border-zinc-200 bg-zinc-50 p-6">
                        <h3 class="text-lg font-bold text-zinc-950">Integrasi Layar 3D</h3>
                        <p class="mt-2 text-sm leading-relaxed text-zinc-600">
                            Antarmuka HTML asli yang terproyeksi presisi 1:1 pada panel layar laptop 3D sehingga transisi scroll terasa menyatu.
                        </p>
                    </div>
                    <div class="rounded-xl border border-zinc-200 bg-zinc-50 p-6">
                        <h3 class="text-lg font-bold text-zinc-950">Material Fotorealistis</h3>
                        <p class="mt-2 text-sm leading-relaxed text-zinc-600">
                            Tekstur kayu walnut 2K, plester limewash, deskmat kain berjahit, serta bodi aluminium matte yang optimal di desktop dan HP.
                        </p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Pipeline Section -->
        <section id="alur" class="border-t border-zinc-200 bg-zinc-50 py-16 sm:py-24">
            <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                <div class="max-w-xl">
                    <h2 class="text-2xl sm:text-3xl font-extrabold text-zinc-950" style="font-family: 'Syne', sans-serif;">
                        Blender ke Web dalam Satu Alur Kerja
                    </h2>
                    <p class="mt-3 text-sm sm:text-base leading-relaxed text-zinc-600">
                        Aset `.blend` diekspor presisi ke format `.glb` ringan, lalu dihubungkan dengan koreografi scroll, pencahayaan PBR, dan halaman web responsif.
                    </p>
                </div>
                <a
                    href="#kapabilitas"
                    class="inline-flex min-h-[44px] self-start items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition-colors"
                >
                    Lihat Kapabilitas
                </a>
            </div>
        </section>

        <footer class="border-t border-zinc-200 bg-white py-8">
            <div class="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8 text-xs sm:text-sm text-zinc-500">
                <span>VizzioCraft</span>
                <span>Interactive 3D Web Experience</span>
            </div>
        </footer>
    </main>

</body>
</html>
