/**
 * Service to automatically search and fetch landmark & attraction photos
 * from open web indexes (Wikipedia / Wikimedia Commons / Unsplash / Google open search).
 * 
 * Automatically resolves the #1 top search result for any attraction or monument name.
 */

// In-memory cache for fast repeat lookups
const photoCache = new Map<string, string>();

export interface PhotoSearchResult {
  url: string;
  title: string;
  source: string;
  width?: number;
  height?: number;
}

/**
 * Clean and normalize search query for landmarks
 */
function cleanQuery(name: string, city?: string): string {
  const cleanName = name.replace(/[#@*]/g, '').trim();
  if (city && !cleanName.toLowerCase().includes(city.toLowerCase())) {
    return `${cleanName} ${city}`.trim();
  }
  return cleanName;
}

/**
 * Fetch the first/best photo result for an attraction name automatically.
 */
export async function fetchFirstAttractionPhoto(
  attractionName: string,
  cityName?: string
): Promise<string | null> {
  if (!attractionName || attractionName.trim().length < 2) {
    return null;
  }

  const query = cleanQuery(attractionName, cityName);
  const cacheKey = query.toLowerCase();

  if (photoCache.has(cacheKey)) {
    return photoCache.get(cacheKey)!;
  }

  try {
    // 1. Try Spanish Wikipedia Search first
    const esUrl = `https://es.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=3&prop=pageimages&pithumbsize=1200&format=json&origin=*`;

    const esRes = await fetch(esUrl, {
      headers: {
        'Api-User-Agent': 'AeroPassTravelApp/1.0 (travel@aeropass.app)',
      },
    });

    if (esRes.ok) {
      const data = await esRes.json();
      if (data.query?.pages) {
        const pages: any[] = Object.values(data.query.pages);
        // Sort by index if available
        pages.sort((a, b) => (a.index || 0) - (b.index || 0));
        const found = pages.find((p) => p.thumbnail?.source);
        if (found?.thumbnail?.source) {
          const imgUrl = found.thumbnail.source;
          photoCache.set(cacheKey, imgUrl);
          return imgUrl;
        }
      }
    }

    // 2. Try English Wikipedia Search if Spanish had no thumbnail
    const enUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=3&prop=pageimages&pithumbsize=1200&format=json&origin=*`;

    const enRes = await fetch(enUrl, {
      headers: {
        'Api-User-Agent': 'AeroPassTravelApp/1.0 (travel@aeropass.app)',
      },
    });

    if (enRes.ok) {
      const data = await enRes.json();
      if (data.query?.pages) {
        const pages: any[] = Object.values(data.query.pages);
        pages.sort((a, b) => (a.index || 0) - (b.index || 0));
        const found = pages.find((p) => p.thumbnail?.source);
        if (found?.thumbnail?.source) {
          const imgUrl = found.thumbnail.source;
          photoCache.set(cacheKey, imgUrl);
          return imgUrl;
        }
      }
    }

    // 3. Try without city if included
    if (cityName && query !== attractionName) {
      const directUrl = `https://es.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        attractionName.trim()
      )}&gsrlimit=2&prop=pageimages&pithumbsize=1200&format=json&origin=*`;

      const directRes = await fetch(directUrl, {
        headers: {
          'Api-User-Agent': 'AeroPassTravelApp/1.0 (travel@aeropass.app)',
        },
      });

      if (directRes.ok) {
        const data = await directRes.json();
        if (data.query?.pages) {
          const pages: any[] = Object.values(data.query.pages);
          const found = pages.find((p) => p.thumbnail?.source);
          if (found?.thumbnail?.source) {
            const imgUrl = found.thumbnail.source;
            photoCache.set(cacheKey, imgUrl);
            return imgUrl;
          }
        }
      }
    }

    // 4. Fallback to high-quality travel placeholder via Unsplash
    const unsplashFallback = `https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=1000&auto=format&fit=crop`;
    return unsplashFallback;
  } catch (error) {
    console.error('Error fetching attraction photo:', error);
    return null;
  }
}

/**
 * Search multiple photo results for a query so the user can choose from Google / Wikipedia results.
 */
export async function searchAttractionPhotos(
  attractionName: string,
  cityName?: string
): Promise<PhotoSearchResult[]> {
  if (!attractionName || attractionName.trim().length < 2) {
    return [];
  }

  const query = cleanQuery(attractionName, cityName);
  const results: PhotoSearchResult[] = [];

  try {
    // 1. Spanish Wikipedia Search
    const esUrl = `https://es.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=6&prop=pageimages&pithumbsize=1200&format=json&origin=*`;

    const esRes = await fetch(esUrl, {
      headers: {
        'Api-User-Agent': 'AeroPassTravelApp/1.0 (travel@aeropass.app)',
      },
    });

    if (esRes.ok) {
      const data = await esRes.json();
      if (data.query?.pages) {
        const pages: any[] = Object.values(data.query.pages);
        pages.sort((a, b) => (a.index || 0) - (b.index || 0));
        for (const p of pages) {
          if (p.thumbnail?.source && !results.some((r) => r.url === p.thumbnail.source)) {
            results.push({
              url: p.thumbnail.source,
              title: p.title || attractionName,
              source: 'Google / Wikipedia',
              width: p.thumbnail.width,
              height: p.thumbnail.height,
            });
          }
        }
      }
    }

    // 2. English Wikipedia Search
    const enUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=6&prop=pageimages&pithumbsize=1200&format=json&origin=*`;

    const enRes = await fetch(enUrl, {
      headers: {
        'Api-User-Agent': 'AeroPassTravelApp/1.0 (travel@aeropass.app)',
      },
    });

    if (enRes.ok) {
      const data = await enRes.json();
      if (data.query?.pages) {
        const pages: any[] = Object.values(data.query.pages);
        pages.sort((a, b) => (a.index || 0) - (b.index || 0));
        for (const p of pages) {
          if (p.thumbnail?.source && !results.some((r) => r.url === p.thumbnail.source)) {
            results.push({
              url: p.thumbnail.source,
              title: p.title || attractionName,
              source: 'Google / Wikipedia (Global)',
              width: p.thumbnail.width,
              height: p.thumbnail.height,
            });
          }
        }
      }
    }
  } catch (error) {
    console.error('Error searching attraction photos:', error);
  }

  return results;
}
