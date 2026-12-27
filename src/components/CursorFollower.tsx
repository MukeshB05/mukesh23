import { useEffect, useRef } from 'react';

export function CursorFollower() {
  const cursorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    if (!finePointer.matches) return;

    const el = cursorRef.current;
    if (!el) return;

    let x = -100;
    let y = -100;
    let hovering = false;

    const applyTransform = () => {
      const scale = hovering ? 1.4 : 1;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      el.classList.toggle('cursor-hover', hovering);
    };

    const handleMove = (event: MouseEvent) => {
      x = event.clientX;
      y = event.clientY;
      applyTransform();
    };

    const isInteractive = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return target.closest('a, button, .menubar, .navigation-close') !== null;
    };

    const handleOver = (event: MouseEvent) => {
      if (isInteractive(event.target)) {
        hovering = true;
        applyTransform();
      }
    };

    const handleOut = (event: MouseEvent) => {
      if (isInteractive(event.target) && !isInteractive(event.relatedTarget)) {
        hovering = false;
        applyTransform();
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseover', handleOver, { passive: true });
    document.addEventListener('mouseout', handleOut, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseover', handleOver);
      document.removeEventListener('mouseout', handleOut);
    };
  }, []);

  return <div ref={cursorRef} className="cursor" aria-hidden="true" />;
}
