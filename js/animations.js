/**
 * Motion choreography built on GSAP + ScrollTrigger.
 * Animates only transform, opacity, and clip-path.
 * Content remains visible if GSAP fails to load or if reduced motion is preferred.
 */
export function initAnimations() {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion) {
    document.documentElement.classList.remove("js-gsap");
    return;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) {
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("js-gsap");

  const ctx = gsap.context(() => {
    // 01 Hero Entrance
    const heroLines = gsap.utils.toArray(".hero__line-inner");
    const heroImg = document.querySelector(".hero__img");
    const scrollLine = document.querySelector(".hero__scroll-line");

    if (heroImg) {
      gsap.fromTo(
        heroImg,
        { scale: 1.05 },
        { scale: 1.0, duration: 1.0, ease: "power3.out" }
      );
    }

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from("[data-hero-eyebrow]", { y: 12, opacity: 0, duration: 0.45 })
      .from(
        heroLines,
        { yPercent: 105, duration: 0.65, stagger: 0.08 },
        "-=0.3"
      )
      .from("[data-hero-sub]", { y: 12, opacity: 0, duration: 0.5 }, "-=0.4")
      .from("[data-hero-actions]", { y: 12, opacity: 0, duration: 0.5 }, "-=0.4");

    if (scrollLine) {
      gsap.fromTo(
        scrollLine,
        { scaleX: 0.25, opacity: 0.5 },
        {
          scaleX: 1,
          opacity: 1,
          duration: 1.4,
          repeat: -1,
          yoyo: true,
          ease: "power2.inOut",
        }
      );
    }

    // Gentle Hero Parallax (max ~9% travel)
    const parallaxEl = document.querySelector("[data-parallax]");
    if (parallaxEl) {
      gsap.to(parallaxEl, {
        yPercent: 9,
        ease: "none",
        scrollTrigger: {
          trigger: "#home",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }

    // Section Text & Block Reveals
    gsap.utils.toArray("[data-reveal]").forEach((el) => {
      gsap.fromTo(
        el,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        }
      );
    });

    // Clip-path Image Reveals
    gsap.utils.toArray("[data-clip-reveal]").forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: "inset(10% 0% 0% 0%)", opacity: 0.2 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          opacity: 1,
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        }
      );
    });
  });

  // Refresh ScrollTrigger after images finish loading and on resize
  window.addEventListener(
    "load",
    () => {
      ScrollTrigger.refresh();
    },
    { once: true }
  );

  let resizeTimer;
  window.addEventListener(
    "resize",
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
    },
    { passive: true }
  );

  return ctx;
}
