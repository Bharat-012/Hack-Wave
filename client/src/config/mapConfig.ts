/**
 * Production Map Configuration for PatchMyCity
 *
 * Replaces the volunteer-run OpenStreetMap tile server (which enforces strict
 * 403 access blocking on cloud deployments) with reliable, CDN-backed production
 * tile providers.
 *
 * Supported providers:
 * - 'carto' (default): CARTO Voyager raster tiles. No API key required out-of-the-box,
 *   CDN-backed, high contrast, clean styling for civic infrastructure.
 * - 'maptiler': MapTiler Streets v2. Requires VITE_MAPTILER_API_KEY.
 * - 'stadia': Stadia Maps Alidade Smooth. Requires VITE_STADIA_API_KEY.
 * - 'custom': Custom tile server URL from VITE_MAP_TILE_URL.
 */

export interface MapTileConfig {
  provider: 'carto' | 'maptiler' | 'stadia' | 'custom';
  providerName: string;
  tileUrl: string;
  subdomains: string[];
  maxZoom: number;
  attribution: string;
  hasRequiredKey: boolean;
  errorMessage?: string;
}

export function getMapTileConfig(): MapTileConfig {
  const env = import.meta.env;
  const rawProvider = (env.VITE_MAP_PROVIDER || 'carto').toLowerCase().trim();

  // Validate custom provider
  if (rawProvider === 'custom') {
    const customUrl = env.VITE_MAP_TILE_URL?.trim();
    const customAttribution =
      env.VITE_MAP_ATTRIBUTION?.trim() ||
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

    if (!customUrl) {
      return {
        provider: 'custom',
        providerName: 'Custom Tile Provider',
        tileUrl: '',
        subdomains: ['a', 'b', 'c', 'd'],
        maxZoom: 19,
        attribution: customAttribution,
        hasRequiredKey: false,
        errorMessage:
          'Custom map provider selected but VITE_MAP_TILE_URL is not set. Please provide a valid tile URL in your environment.',
      };
    }

    // Guard against using volunteer-run OSM server
    if (customUrl.includes('tile.openstreetmap.org')) {
      return {
        provider: 'custom',
        providerName: 'OpenStreetMap (Blocked)',
        tileUrl: '',
        subdomains: ['a', 'b', 'c'],
        maxZoom: 19,
        attribution: customAttribution,
        hasRequiredKey: false,
        errorMessage:
          'Direct usage of tile.openstreetmap.org is blocked by OSM tile usage policy on cloud deployments. Please use CARTO, MapTiler, or another CDN-backed tile provider.',
      };
    }

    return {
      provider: 'custom',
      providerName: 'Custom Tile Provider',
      tileUrl: customUrl,
      subdomains: ['a', 'b', 'c', 'd'],
      maxZoom: 19,
      attribution: customAttribution,
      hasRequiredKey: true,
    };
  }

  // MapTiler provider
  if (rawProvider === 'maptiler') {
    const key = env.VITE_MAPTILER_API_KEY?.trim();
    if (!key) {
      return {
        provider: 'maptiler',
        providerName: 'MapTiler Streets',
        tileUrl: '',
        subdomains: [],
        maxZoom: 20,
        attribution:
          '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        hasRequiredKey: false,
        errorMessage:
          'MapTiler selected but VITE_MAPTILER_API_KEY is not configured. Set VITE_MAPTILER_API_KEY in your Render dashboard or .env, or switch to VITE_MAP_PROVIDER=carto.',
      };
    }

    return {
      provider: 'maptiler',
      providerName: 'MapTiler Streets',
      tileUrl: `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`,
      subdomains: [],
      maxZoom: 20,
      attribution:
        '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
      hasRequiredKey: true,
    };
  }

  // Stadia Maps provider
  if (rawProvider === 'stadia') {
    const key = env.VITE_STADIA_API_KEY?.trim();
    if (!key) {
      return {
        provider: 'stadia',
        providerName: 'Stadia Maps',
        tileUrl: '',
        subdomains: [],
        maxZoom: 20,
        attribution:
          '&copy; <a href="https://stadiamaps.com/" target="_blank" rel="noopener">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        hasRequiredKey: false,
        errorMessage:
          'Stadia Maps selected but VITE_STADIA_API_KEY is not configured. Set VITE_STADIA_API_KEY in your Render dashboard or .env, or switch to VITE_MAP_PROVIDER=carto.',
      };
    }

    return {
      provider: 'stadia',
      providerName: 'Stadia Maps',
      tileUrl: `https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(key)}`,
      subdomains: [],
      maxZoom: 20,
      attribution:
        '&copy; <a href="https://stadiamaps.com/" target="_blank" rel="noopener">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
      hasRequiredKey: true,
    };
  }

  // Default: CARTO Voyager (Clean, CDN-backed, open for web application maps)
  return {
    provider: 'carto',
    providerName: 'CARTO Voyager',
    tileUrl: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 20,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
    hasRequiredKey: true,
  };
}
