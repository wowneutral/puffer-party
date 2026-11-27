// Smooth scroll: Lenis driven by GSAP's ticker, so the WebGL scene and the page read the same position on the same frame.
import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { clamp, still } from './utils';

gsap.ticker.lagSmoothing(0);

/** Read from inside useFrame or a ticker. Never triggers a React render. */
export const scroll = { y: 0, p: 0, max: 1 };

let lenis: Lenis | null = null;

export function scrollToId(id: string) {
  const el = id ? document.getElementById(id) : null;
  const y = el ? el.getBoundingClientRect().top + window.scrollY : 0;
  if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo(0, y);
  if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
}

export function useSmoothScroll() {
  useEffect(() => {
    window.scrollTo(0, 0);
    let raf: ((t: number) => void) | null = null;
    if (!still) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
      raf = (t: number) => lenis?.raf(t * 1000);
      gsap.ticker.add(raf);
    }
    const read = () => {
      scroll.max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scroll.y = window.scrollY;
      scroll.p = clamp(scroll.y / scroll.max);
    };
    gsap.ticker.add(read);
    read();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!link) return;
      e.preventDefault();
      scrollToId(link.getAttribute('href')!.slice(1));
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      gsap.ticker.remove(read);
      if (raf) gsap.ticker.remove(raf);
      lenis?.destroy(); lenis = null;
    };
  }, []);
}

export { gsap };
