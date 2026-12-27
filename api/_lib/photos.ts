import { sanitizeText } from './itinerary.js';

export interface DestinationPhotoResponse {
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

const photoCache = new Map<string, { data: DestinationPhotoResponse | null; expiresAt: number }>();
const PHOTO_CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24h for verified hits
const PHOTO_MISS_TTL_MS = 1000 * 30; // 30s only for misses so transient errors self-heal

// Reject AI-generated imagery, maps, flags, logos, collages/montages, drawings, and satellite shots.
const AI_OR_NON_PHOTO_TITLE_DESC_RE =
  /\b(ai[\s_-]?generated|artificial\s+intelligence|midjourney|dall[\s_-]?e|stable\s*diffusion|flux\.?\d*|imagen|firefly|leonardo\.ai|bing\s+image\s+creator|synthetic\s+image|cgi|3d\s*render|digital\s*art|concept\s*art|illustration|painting|drawing|sketch|cartoon|watercolor|engraving|lithograph|woodcut|locator\s+map|\bmap\b|\bflag\b|coat\s+of\s+arms|seal\s+of|emblem|\blogo\b|\bicon\b|\bsymbol\b|\bbadge\b|diagram|chart|graph|stamp|poster|plaque|banner|postcard|collage|montage|screenshot|vector|svg|satellite|view\s+of\s+earth|landsat|sentinel-\d|remote\s+sensing|earth\s+observation|nasa\s+johnson|topograph|relief\s+map|iss\d+)\b/i;

// For Wikimedia categories, only match explicit non-photo/AI categories (avoids false hits like "Images with location maps").
const AI_OR_NON_PHOTO_CATEGORY_RE =
  /\b(ai[\s_-]?generated|midjourney|dall[\s_-]?e|stable\s*diffusion|maps\s+of|flags\s+of|logos\s+of|coats\s+of\s+arms|montages\s+of|collages\s+of|paintings\s+of|drawings\s+of|illustrations\s+of|satellite\s+pictures|iss\s+expedition)\b/i;

const COMMONS_HEADERS: Record<string, string> = {
  'User-Agent': 'NomadoTripPlanner/1.0 (https://nomado.app; hello@nomado.app)',
  Accept: 'application/json',
};

// Friendly aliases for well-known Indian destinations where exact Wikipedia title differs
const DESTINATION_ARTICLE_ALIASES: Record<string, string> = {
  coorg: 'Kodagu district',
  alleppey: 'Alappuzha',
  mysuru: 'Mysore',
  benares: 'Varanasi',
  kashi: 'Varanasi',
  vizag: 'Visakhapatnam',
  pondicherry: 'Puducherry',
  pondy: 'Puducherry',
  alibaug: 'Alibag',
  spiti: 'Spiti Valley',
  leh: 'Leh',
  'leh ladakh': 'Leh',
  mahabalipuram: 'Mamallapuram',
  ooty: 'Ooty',
  kodai: 'Kodaikanal',
  trivandrum: 'Thiruvananthapuram',
  cochin: 'Kochi',
  calicut: 'Kozhikode',
  baroda: 'Vadodara',
  'rann of kutch': 'Rann of Kutch',
  'jim corbett': 'Jim Corbett National Park',
  corbett: 'Jim Corbett National Park',
  'mount abu': 'Mount Abu',
  'valley of flowers': 'Valley of Flowers National Park',
  'sundarbans': 'Sundarbans',
  andaman: 'Andaman and Nicobar Islands',
  'andaman islands': 'Andaman and Nicobar Islands',
  'lakshadweep': 'Lakshadweep',
  goa: 'Goa',
  'south goa': 'Palolem Beach',
  'north goa': 'Calangute',
};

function stripHtml(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeWikimediaImageUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    if (u.hostname === 'thumb.wikimedia.org') {
      u.hostname = 'upload.wikimedia.org';
    }
    u.search = '';
    return u.toString();
  } catch {
    return rawUrl.replace(/^https:\/\/thumb\.wikimedia\.org\//i, 'https://upload.wikimedia.org/').split('?')[0];
  }
}

function isCleanPhoto(titleText: string, descText: string, objName: string, categoriesText: string): boolean {
  const mainCheck = `${titleText} ${descText} ${objName}`;
  if (AI_OR_NON_PHOTO_TITLE_DESC_RE.test(mainCheck)) return false;
  if (categoriesText && AI_OR_NON_PHOTO_CATEGORY_RE.test(categoriesText)) return false;
  return true;
}

interface CommonsPageInfo {
  title?: string;
  imageinfo?: Array<{
    mime?: string;
    width?: number;
    height?: number;
    thumburl?: string;
    url?: string;
    descriptionurl?: string;
    extmetadata?: {
      Artist?: { value?: string };
      Credit?: { value?: string };
      LicenseShortName?: { value?: string };
      LicenseUrl?: { value?: string };
      ImageDescription?: { value?: string };
      Categories?: { value?: string };
      ObjectName?: { value?: string };
    };
  }>;
}

function buildPhotoFromCommonsPage(
  page: CommonsPageInfo,
  displayPlace: string
): DestinationPhotoResponse | null {
  const info = page.imageinfo?.[0];
  if (!info) return null;

  const mime = info.mime || '';
  if (!/^image\/(jpeg|webp|png)$/i.test(mime)) return null;

  const width = info.width || 0;
  const height = info.height || 0;
  if (width < 450 || height < 280) return null;

  const ratio = width / Math.max(1, height);
  // Skip tall portrait montages/posters and ultra-wide strips
  if (ratio < 0.75 || ratio > 2.6) return null;

  const meta = info.extmetadata || {};
  const titleText = page.title || '';
  const descText = stripHtml(meta.ImageDescription?.value);
  const categoriesText = stripHtml(meta.Categories?.value);
  const objName = stripHtml(meta.ObjectName?.value);
  const rawArtist = stripHtml(meta.Artist?.value);

  if (!isCleanPhoto(titleText, descText, objName, categoriesText)) return null;

  const license = stripHtml(meta.LicenseShortName?.value);
  if (!license) return null;

  const photographer =
    rawArtist && rawArtist.length <= 72
      ? rawArtist.replace(/^by\s+/i, '').trim()
      : 'Wikimedia contributor';

  const rawPrimary = info.thumburl || info.url;
  if (!rawPrimary) return null;

  const url = normalizeWikimediaImageUrl(rawPrimary);
  const fallbackRaw = info.url ? normalizeWikimediaImageUrl(info.url) : undefined;
  const fallbackUrl =
    fallbackRaw && fallbackRaw !== url && width <= 2400 && height <= 2000
      ? fallbackRaw
      : undefined;

  const creditUrl =
    info.descriptionurl ||
    `https://commons.wikimedia.org/wiki/${encodeURIComponent(titleText.replace(/ /g, '_'))}`;
  const licenseUrl = meta.LicenseUrl?.value?.startsWith('http')
    ? meta.LicenseUrl.value
    : creditUrl;

  return {
    url,
    fallbackUrl,
    alt: `${displayPlace}, India`,
    photographer,
    license,
    licenseUrl,
    creditLabel: `${photographer} · ${license}`,
    creditUrl,
    source: 'wikimedia',
  };
}

async function fetchCommonsMetadataForFiles(
  fileTitles: string[],
  displayPlace: string
): Promise<DestinationPhotoResponse | null> {
  if (!fileTitles.length) return null;
  const normalizedTitles = fileTitles
    .slice(0, 6)
    .map((t) => (t.startsWith('File:') ? t : `File:${t}`));

  const commonsUrl =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
    `&titles=${encodeURIComponent(normalizedTitles.join('|'))}` +
    `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960`;

  const resp = await fetch(commonsUrl, {
    headers: COMMONS_HEADERS,
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) return null;
  const json = (await resp.json()) as { query?: { pages?: Record<string, CommonsPageInfo> } };
  const pages = Object.values(json.query?.pages || {});

  for (const title of normalizedTitles) {
    const match = pages.find(
      (p) => p.title?.replace(/_/g, ' ').toLowerCase() === title.replace(/_/g, ' ').toLowerCase()
    );
    if (match) {
      const built = buildPhotoFromCommonsPage(match, displayPlace);
      if (built) return built;
    }
  }
  for (const p of pages) {
    const built = buildPhotoFromCommonsPage(p, displayPlace);
    if (built) return built;
  }
  return null;
}

async function fetchExactWikipediaArticlePhoto(
  articleTitle: string,
  displayPlace: string
): Promise<{ photo: DestinationPhotoResponse | null; resolvedTitle: string }> {
  const wpUrl =
    `https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1` +
    `&titles=${encodeURIComponent(articleTitle)}` +
    `&prop=pageimages|images&piprop=name&imlimit=12`;

  try {
    const wpResp = await fetch(wpUrl, {
      headers: COMMONS_HEADERS,
      signal: AbortSignal.timeout(6500),
    });
    if (!wpResp.ok) return { photo: null, resolvedTitle: articleTitle };

    const wpJson = (await wpResp.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            missing?: string;
            title?: string;
            pageimage?: string;
            images?: Array<{ title?: string }>;
          }
        >;
      };
    };

    const pages = Object.values(wpJson.query?.pages || {});
    const page = pages[0];
    if (!page || page.missing !== undefined) {
      return { photo: null, resolvedTitle: articleTitle };
    }

    const resolvedTitle = page.title || articleTitle;
    const candidateFiles: string[] = [];

    if (page.pageimage && !AI_OR_NON_PHOTO_TITLE_DESC_RE.test(page.pageimage)) {
      candidateFiles.push(page.pageimage);
    }

    // Also include other photographic files from the same exact article (helpful when pageimage is a montage or satellite shot!)
    const articleLower = resolvedTitle.toLowerCase();
    const extraFiles: string[] = [];
    for (const img of page.images || []) {
      const t = img.title || '';
      if (!/\.(jpe?g|webp)$/i.test(t)) continue;
      if (AI_OR_NON_PHOTO_TITLE_DESC_RE.test(t)) continue;
      if (candidateFiles.includes(t) || candidateFiles.includes(t.replace(/^File:/i, ''))) continue;
      extraFiles.push(t);
    }
    // Prefer photos whose filename starts with the destination name (e.g. "Pangong Tso in..." before wildlife close-ups)
    extraFiles.sort((a, b) => {
      const aClean = a.replace(/^File:/i, '').replace(/_/g, ' ').toLowerCase();
      const bClean = b.replace(/^File:/i, '').replace(/_/g, ' ').toLowerCase();
      const aStarts = aClean.startsWith(articleLower) ? 0 : 1;
      const bStarts = bClean.startsWith(articleLower) ? 0 : 1;
      return aStarts - bStarts;
    });
    for (const f of extraFiles) {
      candidateFiles.push(f);
      if (candidateFiles.length >= 6) break;
    }

    if (candidateFiles.length > 0) {
      const photo = await fetchCommonsMetadataForFiles(candidateFiles, displayPlace);
      if (photo) return { photo, resolvedTitle };
    }

    return { photo: null, resolvedTitle };
  } catch {
    return { photo: null, resolvedTitle: articleTitle };
  }
}

async function fetchWikipediaSearchPhoto(
  query: string,
  displayPlace: string
): Promise<DestinationPhotoResponse | null> {
  const wpUrl =
    `https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1` +
    `&generator=search&gsrnamespace=0&gsrlimit=5&gsrsearch=${encodeURIComponent(`${query} India`)}` +
    `&prop=pageimages&piprop=name`;

  try {
    const wpResp = await fetch(wpUrl, {
      headers: COMMONS_HEADERS,
      signal: AbortSignal.timeout(6500),
    });
    if (!wpResp.ok) return null;
    const wpJson = (await wpResp.json()) as {
      query?: {
        pages?: Record<string, { index?: number; title?: string; pageimage?: string }>;
      };
    };

    const candidates = Object.values(wpJson.query?.pages || {})
      .sort((a, b) => (a.index || 99) - (b.index || 99))
      .filter((p) => p.pageimage && !AI_OR_NON_PHOTO_TITLE_DESC_RE.test(p.pageimage))
      .map((p) => p.pageimage as string);

    if (candidates.length > 0) {
      return await fetchCommonsMetadataForFiles(candidates, displayPlace);
    }
  } catch {
    // Fall through to direct Commons search
  }

  return null;
}

async function fetchCommonsSearchPhoto(
  searchTerm: string,
  displayPlace: string
): Promise<DestinationPhotoResponse | null> {
  const commonsSearchUrl =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
    `&generator=search&gsrnamespace=6&gsrlimit=10` +
    `&gsrsearch=${encodeURIComponent(`filetype:bitmap ${searchTerm} -map -logo -flag -ai -painting -drawing -satellite -iss -montage -collage`)}` +
    `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960`;

  try {
    const searchResp = await fetch(commonsSearchUrl, {
      headers: COMMONS_HEADERS,
      signal: AbortSignal.timeout(7000),
    });
    if (!searchResp.ok) return null;
    const searchJson = (await searchResp.json()) as {
      query?: { pages?: Record<string, CommonsPageInfo & { index?: number }> };
    };
    const pages = Object.values(searchJson.query?.pages || {}).sort(
      (a, b) => (a.index || 99) - (b.index || 99)
    );
    for (const page of pages) {
      const built = buildPhotoFromCommonsPage(page, displayPlace);
      if (built) return built;
    }
  } catch {
    // Return null so Unsplash backup can run
  }
  return null;
}

async function fetchWikimediaPhoto(query: string): Promise<DestinationPhotoResponse | null> {
  const lowerKey = query.toLowerCase().trim();
  const aliasedTitle = DESTINATION_ARTICLE_ALIASES[lowerKey] || query;

  // Step 1: Exact Wikipedia destination article (follows redirects automatically, e.g. Alibaug -> Alibag, Coorg -> Kodagu district)
  const exact = await fetchExactWikipediaArticlePhoto(aliasedTitle, query);
  if (exact.photo) return exact.photo;

  // Step 2: Direct Wikimedia Commons photo search using resolved article title (e.g. Mysore after Mysuru montage was skipped)
  const commonsResolved = await fetchCommonsSearchPhoto(
    `${exact.resolvedTitle} India`,
    query
  );
  if (commonsResolved) return commonsResolved;

  // Step 3: Wikipedia search fallback (for descriptive multi-word queries like "Alleppey backwaters")
  const searchWp = await fetchWikipediaSearchPhoto(query, query);
  if (searchWp) return searchWp;

  // Step 4: Last-resort raw Commons search without appending "India"
  if (exact.resolvedTitle.toLowerCase() !== query.toLowerCase()) {
    return await fetchCommonsSearchPhoto(query, query);
  }
  return null;
}

async function fetchUnsplashBackupPhoto(
  query: string,
  apiKey: string
): Promise<DestinationPhotoResponse | null> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(`${query} India`)}&orientation=landscape&per_page=5&content_filter=high`;
  const resp = await fetch(url, {
    headers: { Authorization: `Client-ID ${apiKey}`, 'Accept-Version': 'v1' },
    signal: AbortSignal.timeout(6500),
  });
  if (!resp.ok) return null;
  const json = (await resp.json()) as {
    results?: Array<{
      alt_description?: string;
      description?: string;
      urls?: { regular?: string; small?: string };
      user?: { name?: string; links?: { html?: string } };
      links?: { html?: string };
    }>;
  };
  for (const item of json.results || []) {
    const combined = `${item.alt_description || ''} ${item.description || ''}`;
    if (AI_OR_NON_PHOTO_TITLE_DESC_RE.test(combined)) continue;
    const imgUrl = item.urls?.regular || item.urls?.small;
    if (!imgUrl) continue;
    const photographer = item.user?.name?.trim() || 'Unsplash contributor';
    return {
      url: imgUrl,
      fallbackUrl: item.urls?.small && item.urls.small !== imgUrl ? item.urls.small : undefined,
      alt: item.alt_description?.trim() || `${query}, India`,
      photographer,
      license: 'Unsplash License',
      licenseUrl: 'https://unsplash.com/license',
      creditLabel: `${photographer} · Unsplash License`,
      creditUrl:
        item.links?.html || item.user?.links?.html
          ? `${item.links?.html || item.user?.links?.html}?utm_source=nomado&utm_medium=referral`
          : 'https://unsplash.com',
      source: 'unsplash',
    };
  }
  return null;
}

export async function lookupDestinationPhoto(
  rawQuery: string
): Promise<
  | { ok: true; photo: DestinationPhotoResponse | null; found: boolean }
  | { ok: false; status: number; error: string }
> {
  const cleanQuery = sanitizeText(rawQuery, 80);
  if (!cleanQuery) {
    return { ok: false, status: 400, error: 'Missing destination query.' };
  }

  const cacheKey = `v4:${cleanQuery.toLowerCase()}`;
  const cached = photoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, photo: cached.data, found: Boolean(cached.data) };
  }

  try {
    // Primary: Wikipedia / Wikimedia Commons (no API key required)
    let photo: DestinationPhotoResponse | null = await fetchWikimediaPhoto(cleanQuery);

    // Backup: Unsplash API (server-side only, when UNSPLASH_ACCESS_KEY is configured)
    if (!photo && process.env.UNSPLASH_ACCESS_KEY) {
      photo = await fetchUnsplashBackupPhoto(cleanQuery, process.env.UNSPLASH_ACCESS_KEY);
    }

    photoCache.set(cacheKey, {
      data: photo,
      expiresAt: Date.now() + (photo ? PHOTO_CACHE_TTL_MS : PHOTO_MISS_TTL_MS),
    });
    return { ok: true, photo, found: Boolean(photo) };
  } catch (err) {
    console.warn(
      `Photo lookup failed for "${cleanQuery}":`,
      err instanceof Error ? err.message : err
    );
    photoCache.set(cacheKey, { data: null, expiresAt: Date.now() + PHOTO_MISS_TTL_MS });
    return { ok: true, photo: null, found: false };
  }
}

const ALLOWED_IMAGE_HOSTS = new Set(['upload.wikimedia.org', 'thumb.wikimedia.org']);
const MAX_PROXY_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (under Vercel's 4.5 MB limit)

export function validateWikimediaImageUrl(rawUrl: string): string | null {
  if (!rawUrl || rawUrl.length > 1000) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
  if (!parsed.pathname.startsWith('/wikipedia/commons/')) return null;
  if (parsed.pathname.includes('..') || parsed.pathname.includes('\\')) return null;
  parsed.hostname = 'upload.wikimedia.org';
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}

export async function fetchProxiedWikimediaImage(
  rawUrl: string
): Promise<
  | { ok: true; contentType: string; data: Buffer }
  | { ok: false; status: number; error: string }
> {
  const safeUrl = validateWikimediaImageUrl(rawUrl);
  if (!safeUrl) {
    return { ok: false, status: 400, error: 'Invalid or disallowed image URL.' };
  }

  try {
    const resp = await fetch(safeUrl, {
      headers: {
        'User-Agent': COMMONS_HEADERS['User-Agent'],
        Accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(9000),
    });

    if (!resp.ok) {
      return { ok: false, status: resp.status === 404 ? 404 : 502, error: 'Could not load image.' };
    }

    const contentType = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('image/')) {
      return { ok: false, status: 502, error: 'Upstream response is not an image.' };
    }

    const contentLength = Number(resp.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_PROXY_IMAGE_BYTES) {
      return { ok: false, status: 413, error: 'Image exceeds size limit.' };
    }

    const arrayBuf = await resp.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_PROXY_IMAGE_BYTES) {
      return { ok: false, status: 502, error: 'Invalid image payload size.' };
    }

    return { ok: true, contentType, data: Buffer.from(arrayBuf) };
  } catch {
    return { ok: false, status: 502, error: 'Image fetch timed out.' };
  }
}
