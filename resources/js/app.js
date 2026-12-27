import Lenis from 'lenis';
import { initLaptop3D } from './laptop3d';

document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lenis = null;
    if (!prefersReducedMotion) {
        lenis = new Lenis({
            lerp: 0.075,
            smoothWheel: true,
            wheelMultiplier: 0.9,
            touchMultiplier: 1.15,
        });

        function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);

        // Smooth anchor navigation via Lenis
        document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener('click', (e) => {
                const targetId = anchor.getAttribute('href');
                if (!targetId || targetId === '#') return;
                const el = document.querySelector(targetId);
                if (!el) return;
                e.preventDefault();
                lenis.scrollTo(el, { duration: 1.25 });
            });
        });
    }

    initLaptop3D(lenis);
});
