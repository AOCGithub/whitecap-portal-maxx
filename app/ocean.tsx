import { useEffect, useRef } from "react";

export function Ocean({ moving }: { moving: boolean }) {
  const refresh = useRef<() => void>(() => {});
  const enabled = useRef(moving);
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = backdrop.current!,
      el = canvas.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = 0,
      time = Math.random() * 12,
      width = 0,
      height = 0;
    let visible = true;
    function drift(light: Element) {
      const duration = 14000 + Math.random() * 11000;
      const stops = Array.from({ length: 4 }, () => ({
        transform:
          "translate(" +
          (Math.random() * 90 - 45) +
          "%, " +
          (Math.random() * 80 - 40) +
          "%) scale(" +
          (1 + Math.random() * 0.5) +
          ")",
      }));
      const animation = light.animate(stops, {
        duration,
        easing: "ease-in-out",
        direction: "alternate",
        iterations: Infinity,
      });
      return animation;
    }
    const lights = Array.from(layer.children, drift);
    function paint(c: CanvasRenderingContext2D) {
      c.clearRect(0, 0, width, height);
      const ink = c.createLinearGradient(0, 0, width, 0);
      ink.addColorStop(0, "#00aaff00");
      ink.addColorStop(0.36, "#0bccfe");
      ink.addColorStop(0.74, "#65ffff");
      ink.addColorStop(1, "#03dfff");
      c.strokeStyle = ink;
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 40; i++) {
        const f = i / 39;
        c.beginPath();
        for (let x = 0; x <= width + 4; x += 4) {
          const u = x / width;
          const wave = Math.sin(
            7 * u - 1.6 + f * 2.3 + 0.52 * Math.sin(time * 0.71 + f),
          );
          const ripple = Math.sin(11 * u + time * 0.64 + f * 3);
          const y =
            0.81 -
            0.28 * u +
            u * (0.36 * wave + 0.095 * ripple + 0.22 * (f - 0.5)) +
            0.045 * Math.cos(time + u * 4);
          c.lineTo(x, y * height);
        }
        c.globalAlpha = 0.28 + 0.5 * Math.pow(Math.cos(f * 5 + time * 0.42), 6);
        c.lineWidth = 0.8;
        c.stroke();
        if (i % 3 === 0) {
          c.globalAlpha = 0.045;
          c.lineWidth = 10;
          c.stroke();
        }
      }
    }
    function tick(now: number) {
      if (now - last >= 32) {
        time += Math.min(64, now - last) / 1000;
        last = now;
        paint(ctx!);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      const play =
        enabled.current && !reduced.matches && !document.hidden && visible;
      for (const a of lights) play ? a.play() : a.pause();
      if (play) frame = requestAnimationFrame(tick);
    }
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = width * ratio;
      el.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(ctx);
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    resize.observe(el);
    refresh.current = sync;
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      lights.forEach((a) => a.cancel());
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    enabled.current = moving;
    refresh.current();
  }, [moving]);
  return (
    <>
      <div className="lights" ref={backdrop} aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <canvas ref={canvas} aria-hidden />
    </>
  );
}
