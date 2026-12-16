import { useEffect, useRef, useState } from "react";

// Listing photos for the product cards (made 16 Dec 2026). Files live in public/gallery/<id>/.
const CAPTIONS = [
  "Pouch, aage se",
  "Seth ji ke famous",
  "Pouch aur mithai",
  "Pouch, peeche se",
  "Saaf-suthra promise",
  "LADDU.CO ka vaada",
  "Order aur storage",
  "Nutrition aur ingredients",
];

export const GALLERY_IDS = ["laddu", "mathri"] as const;
export type GalleryId = (typeof GALLERY_IDS)[number];

export function hasGallery(id: string): id is GalleryId {
  return (GALLERY_IDS as readonly string[]).includes(id);
}

const pad = (n: number) => String(n + 1).padStart(2, "0");

export function ProductGallery({ id, name, start, onClose }: { id: GalleryId; name: string; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = CAPTIONS.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  const touchX = useRef<number | null>(null);

  return (
    <div className="gal" role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={onClose}>
      <div className="gal-box" onClick={(e) => e.stopPropagation()}>
        <div className="gal-top">
          <span>
            {name} · {i + 1}/{n} · {CAPTIONS[i]}
          </span>
          <button type="button" className="gal-close" onClick={onClose} aria-label="Band karein">
            ×
          </button>
        </div>
        <div
          className="gal-main"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <img src={`/gallery/${id}/${pad(i)}.webp`} alt={`${name}: ${CAPTIONS[i]}`} width={1600} height={1600} />
          <button type="button" className="gal-nav prev" onClick={() => go(-1)} aria-label="Pichhli photo">
            ‹
          </button>
          <button type="button" className="gal-nav next" onClick={() => go(1)} aria-label="Agli photo">
            ›
          </button>
        </div>
        <div className="gal-thumbs">
          {CAPTIONS.map((c, k) => (
            <button type="button" key={c} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={c}>
              <img src={`/gallery/${id}/t${pad(k)}.webp`} alt="" width={240} height={240} loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GalleryStrip({ id, onOpen }: { id: GalleryId; onOpen: (k: number) => void }) {
  return (
    <div className="gal-strip">
      {[0, 1, 2, 3].map((k) => (
        <button type="button" key={k} onClick={() => onOpen(k)} aria-label={CAPTIONS[k]}>
          <img src={`/gallery/${id}/t${pad(k)}.webp`} alt="" width={240} height={240} loading="lazy" />
        </button>
      ))}
      <button type="button" className="gal-more" onClick={() => onOpen(4)}>
        +{CAPTIONS.length - 4}
        <small>photos</small>
      </button>
    </div>
  );
}
