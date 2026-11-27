import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getMapTileConfig } from './mapConfig.js';

describe('getMapTileConfig', () => {
  const originalEnv = { ...import.meta.env };

  beforeEach(() => {
    // Reset env object properties
    (import.meta.env as any).VITE_MAP_PROVIDER = undefined;
    (import.meta.env as any).VITE_MAPTILER_API_KEY = undefined;
    (import.meta.env as any).VITE_STADIA_API_KEY = undefined;
    (import.meta.env as any).VITE_MAP_TILE_URL = undefined;
    (import.meta.env as any).VITE_MAP_ATTRIBUTION = undefined;
  });

  afterEach(() => {
    Object.assign(import.meta.env, originalEnv);
  });

  it('defaults to CARTO Voyager basemap when no env vars are set', () => {
    const config = getMapTileConfig();
    expect(config.provider).toBe('carto');
    expect(config.providerName).toBe('CARTO Voyager');
    expect(config.tileUrl).toContain('basemaps.cartocdn.com/rastertiles/voyager');
    expect(config.hasRequiredKey).toBe(true);
    expect(config.maxZoom).toBe(20);
    expect(config.subdomains).toEqual(['a', 'b', 'c', 'd']);
  });

  it('configures MapTiler when API key is provided', () => {
    (import.meta.env as any).VITE_MAP_PROVIDER = 'maptiler';
    (import.meta.env as any).VITE_MAPTILER_API_KEY = 'test-maptiler-key-123';

    const config = getMapTileConfig();
    expect(config.provider).toBe('maptiler');
    expect(config.hasRequiredKey).toBe(true);
    expect(config.tileUrl).toContain('api.maptiler.com/maps/streets-v2');
    expect(config.tileUrl).toContain('key=test-maptiler-key-123');
  });

  it('returns explicit error when MapTiler is selected but key is missing', () => {
    (import.meta.env as any).VITE_MAP_PROVIDER = 'maptiler';
    (import.meta.env as any).VITE_MAPTILER_API_KEY = '';

    const config = getMapTileConfig();
    expect(config.provider).toBe('maptiler');
    expect(config.hasRequiredKey).toBe(false);
    expect(config.tileUrl).toBe('');
    expect(config.errorMessage).toContain('VITE_MAPTILER_API_KEY is not configured');
  });

  it('configures Stadia Maps when API key is provided', () => {
    (import.meta.env as any).VITE_MAP_PROVIDER = 'stadia';
    (import.meta.env as any).VITE_STADIA_API_KEY = 'test-stadia-key-456';

    const config = getMapTileConfig();
    expect(config.provider).toBe('stadia');
    expect(config.hasRequiredKey).toBe(true);
    expect(config.tileUrl).toContain('tiles.stadiamaps.com/tiles/alidade_smooth');
    expect(config.tileUrl).toContain('api_key=test-stadia-key-456');
  });

  it('returns explicit error when Stadia is selected but key is missing', () => {
    (import.meta.env as any).VITE_MAP_PROVIDER = 'stadia';
    (import.meta.env as any).VITE_STADIA_API_KEY = '';

    const config = getMapTileConfig();
    expect(config.provider).toBe('stadia');
    expect(config.hasRequiredKey).toBe(false);
    expect(config.tileUrl).toBe('');
    expect(config.errorMessage).toContain('VITE_STADIA_API_KEY is not configured');
  });

  it('supports custom tile server with valid non-OSM URL', () => {
    (import.meta.env as any).VITE_MAP_PROVIDER = 'custom';
    (import.meta.env as any).VITE_MAP_TILE_URL = 'https://tiles.example.com/{z}/{x}/{y}.png';
    (import.meta.env as any).VITE_MAP_ATTRIBUTION = 'Example Maps';

    const config = getMapTileConfig();
    expect(config.provider).toBe('custom');
    expect(config.hasRequiredKey).toBe(true);
    expect(config.tileUrl).toBe('https://tiles.example.com/{z}/{x}/{y}.png');
    expect(config.attribution).toBe('Example Maps');
  });

  it('explicitly blocks direct volunteer-run OSM server in custom provider', () => {
    (import.meta.env as any).VITE_MAP_PROVIDER = 'custom';
    (import.meta.env as any).VITE_MAP_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    const config = getMapTileConfig();
    expect(config.hasRequiredKey).toBe(false);
    expect(config.errorMessage).toContain('tile.openstreetmap.org is blocked');
  });
});
