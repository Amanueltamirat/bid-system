import { useEffect, useRef } from 'react';


export function useHorizontalScroll() {
  const elRef = useRef(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const onWheel = (e) => {
      // If it's a trackpad horizontal swipe, let it pass through
      if (Math.abs(e.deltaX) > 0) return;

      // Shift + wheel = horizontal scroll
      if (e.shiftKey && e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return elRef;
}