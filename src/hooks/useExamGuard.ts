import { useEffect, useRef } from "react";

/** Brauzer fullscreen API'ni qo'llaydimi? (iPhone Safari'da yo'q) */
export const fullscreenSupported = () =>
  typeof document !== "undefined" && !!document.documentElement.requestFullscreen;

interface Options {
  /** Nazorat faqat shu true bo'lganda ishlaydi */
  active: boolean;
  /** Nechta qoidabuzarlikka ruxsat (0 = birinchisidayoq yakunlanadi) */
  maxWarnings?: number;
  /** Ogohlantirish berilganda (warningsLeft = yana nechta ogohlantirish qoldi) */
  onWarning?: (reason: string, warningsLeft: number) => void;
  /** Test yakunlanishi kerak bo'lganda */
  onViolation: (reason: string) => void;
}

export function useExamGuard({ active, maxWarnings = 0, onWarning, onViolation }: Options) {
  // Eng so'nggi callback'larni ref'da saqlaymiz, shunda listener'lar qayta ulanmaydi
  const cb = useRef({ onWarning, onViolation, maxWarnings });
  cb.current = { onWarning, onViolation, maxWarnings };

  const count = useRef(0);
  const lastAt = useRef(0);
  const ended = useRef(false);

  useEffect(() => {
    if (!active) return;

    const report = (reason: string) => {
      if (ended.current) return;
      // Bitta harakat bir nechta event chiqarishi mumkin (blur + visibilitychange + fullscreenchange)
      const now = Date.now();
      if (now - lastAt.current < 1000) return;
      lastAt.current = now;

      count.current += 1;
      const { maxWarnings, onWarning, onViolation } = cb.current;
      if (count.current > maxWarnings) {
        ended.current = true;
        onViolation(reason);
      } else {
        onWarning?.(reason, maxWarnings - count.current);
      }
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) report("to'liq ekran rejimidan chiqdingiz");
    };
    const onVisibility = () => {
      if (document.hidden) report("boshqa tab yoki oynaga o'tdingiz");
    };
    const onBlur = () => report("test oynasidan chiqdingiz");
    const block = (e: Event) => e.preventDefault();

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("contextmenu", block);
    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("paste", block);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("paste", block);
    };
  }, [active]);
}
