import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';

export interface PhotoMeta {
  url: string;
  fallbackUrl?: string;
  alt: string;
  photographer: string;
  license: string;
  licenseUrl?: string;
  creditLabel: string;
  creditUrl: string;
  source: 'wikimedia' | 'unsplash';
}

// Bumped to v3 to discard any stale null entries cached previously
const SESSION_CACHE_PREFIX = 'nomado_real_photo_v3:';
const memoryCache = new Map<string, PhotoMeta>();
const inflightRequests = new Map<string, Promise<PhotoMeta | null>>();

let activeCount = 0;
const queue: Array<() => void> = [];
const MAX_CONCURRENT = 3;

function runQueued<T>(task: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const exec = () => {
      activeCount++;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeCount--;
          const next = queue.shift();
          if (next) next();
        });
    };
    if (activeCount < MAX_CONCURRENT) exec();
    else queue.push(exec);
  });
}

function readCachedPhoto(key: string): PhotoMeta | undefined {
  const mem = memoryCache.get(key);
  if (mem?.url) return mem;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_PREFIX + key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as PhotoMeta | null;
    if (parsed?.url) {
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage issues
  }
  return undefined;
}

function writeCachedPhoto(key: string, value: PhotoMeta) {
  memoryCache.set(key, value);
  try {
    window.sessionStorage.setItem(SESSION_CACHE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota
  }
}

async function fetchRealDestinationPhoto(query: string): Promise<PhotoMeta | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;

  const cached = readCachedPhoto(key);
  if (cached) return cached;

  const existing = inflightRequests.get(key);
  if (existing) return existing;

  const promise = runQueued(async () => {
    try {
      const resp = await fetch(`/api/photos/destination?q=${encodeURIComponent(query.trim())}`);
      if (!resp.ok) return null;
      const data = (await resp.json()) as { photo?: PhotoMeta | null };
      if (data.photo?.url) {
        writeCachedPhoto(key, data.photo);
        return data.photo;
      }
    } catch {
      // Do NOT cache transient failures so the next visit retries cleanly
    }
    return null;
  }).finally(() => {
    inflightRequests.delete(key);
  });

  inflightRequests.set(key, promise);
  return promise;
}

const PLACEHOLDER_SWATCHES = [
  'bg-[#A8B89A]/35 text-[#4A5F46]',
  'bg-[#E2D4B8] text-[#5A1E24]',
  'bg-[#EFE0DC] text-[#5A1E24]',
  'bg-[#F3EAD4] text-[#8F6309]',
];

function pickPlaceholderSwatch(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) | 0;
  }
  return PLACEHOLDER_SWATCHES[Math.abs(hash) % PLACEHOLDER_SWATCHES.length];
}

interface DestinationPhotoProps {
  destination: string;
  query?: string;
  aspectClass?: string;
  className?: string;
  eager?: boolean;
  hideCredit?: boolean;
  onPhotoLoaded?: (meta: PhotoMeta | null) => void;
}

export function DestinationPhoto({
  destination,
  query,
  aspectClass = 'aspect-[16/10]',
  className = '',
  eager = false,
  hideCredit = false,
  onPhotoLoaded,
}: DestinationPhotoProps) {
  const lookup = (query || destination).trim();
  const lookupKey = lookup.toLowerCase();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(eager);
  const [photo, setPhoto] = useState<PhotoMeta | null>(() => readCachedPhoto(lookupKey) ?? null);
  const [loading, setLoading] = useState(() => !readCachedPhoto(lookupKey));
  const [useFallback, setUseFallback] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (eager) {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!inView) return;
    let active = true;
    setUseFallback(false);
    setImgFailed(false);

    const cached = readCachedPhoto(lookupKey);
    if (cached) {
      setPhoto(cached);
      setLoading(false);
      onPhotoLoaded?.(cached);
      return;
    }

    setLoading(true);
    fetchRealDestinationPhoto(lookup).then((res) => {
      if (!active) return;
      setPhoto(res);
      setLoading(false);
      onPhotoLoaded?.(res);
    });

    return () => {
      active = false;
    };
  }, [inView, lookup, lookupKey, onPhotoLoaded]);

  const toDisplayUrl = (rawUrl: string, source: PhotoMeta['source']) => {
    if (source === 'wikimedia' && /^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//i.test(rawUrl)) {
      return `/api/photos/image?url=${encodeURIComponent(rawUrl)}`;
    }
    return rawUrl;
  };

  const swatchClass = pickPlaceholderSwatch(destination);
  const rawActiveSrc = photo
    ? useFallback && photo.fallbackUrl
      ? photo.fallbackUrl
      : photo.url
    : null;
  const activeSrc = photo && rawActiveSrc ? toDisplayUrl(rawActiveSrc, photo.source) : null;
  const displayPhoto = !imgFailed && activeSrc ? photo : null;

  const handleImageError = () => {
    if (photo?.fallbackUrl && !useFallback) {
      setUseFallback(true);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${aspectClass} overflow-hidden ${swatchClass} ${className}`}
    >
      {displayPhoto && activeSrc ? (
        <>
          <img
            src={activeSrc}
            alt={displayPhoto.alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className="w-full h-full object-cover"
          />
          {!hideCredit && displayPhoto.creditLabel && (
            <div className="absolute bottom-1.5 right-1.5 max-w-[92%] z-10">
              <a
                href={displayPhoto.creditUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={`Photo by ${displayPhoto.photographer} (${displayPhoto.license})`}
                className="block truncate rounded-md bg-[#121815]/80 hover:bg-[#121815] text-[#EFE4CF] px-2 py-0.5 text-[10px] font-medium transition-colors"
              >
                {displayPhoto.creditLabel}
              </a>
            </div>
          )}
        </>
      ) : loading ? (
        <div className={`w-full h-full ${swatchClass} animate-pulse`} aria-hidden="true" />
      ) : (
        <div className={`w-full h-full flex flex-col items-center justify-center gap-1.5 px-4 text-center ${swatchClass}`}>
          <MapPin className="w-5 h-5 opacity-60" />
          <span className="font-display text-sm font-bold">{destination}</span>
          <span className="text-[11px] opacity-70">No licensed photo found</span>
        </div>
      )}
    </div>
  );
}
