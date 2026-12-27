import { useEffect, useState } from 'react';

export function Loader() {
  const [exiting, setExiting] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    let exited = false;
    let unmountTimer: number | undefined;

    const triggerExit = () => {
      if (exited) return;
      exited = true;
      setExiting(true);
      unmountTimer = window.setTimeout(() => {
        setMounted(false);
      }, 750);
    };

    if (document.readyState === 'complete') {
      const readyTimer = window.setTimeout(triggerExit, 200);
      return () => {
        window.clearTimeout(readyTimer);
        if (unmountTimer !== undefined) window.clearTimeout(unmountTimer);
      };
    }

    const fallbackTimer = window.setTimeout(triggerExit, 2500);
    window.addEventListener('load', triggerExit, { once: true });

    return () => {
      window.clearTimeout(fallbackTimer);
      if (unmountTimer !== undefined) window.clearTimeout(unmountTimer);
      window.removeEventListener('load', triggerExit);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div id="loader" className={exiting ? 'loader-exit' : undefined} aria-hidden={exiting}>
      <span className="color">MUKESH</span>
    </div>
  );
}
