import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type {
  ExplorationCountry,
  WorldMapBundle,
  WorldMapCategory,
  WorldMapConfig,
  WorldMapCoords,
  WorldMapMarker,
} from '../src/types/game.ts';

interface MapSeedSpec {
  id: string;
  name: string;
  group: string;
  route: string;
  dataKey: string;
  defaultTileUrl: string;
  defaultCenter: [number, number];
  defaultZoom: number;
  defaultMinZoom: number;
  defaultMaxZoom: number;
  defaultCoords: WorldMapCoords;
}

const MAP_SPECS: MapSeedSpec[] = [
  {
    id: 'huanglong',
    name: 'Huanglong & Mt. Firmament',
    group: 'Huanglong',
    route: '/map',
    dataKey: 'map-marks',
    defaultTileUrl: 'https://wuthering.gg/tiles/{z}/{x}/{y}.png',
    defaultCenter: [-105, 128],
    defaultZoom: 2,
    defaultMinZoom: 2,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 5950, mapStartX: 1700, mapStartY: 1700 },
  },
  {
    id: 'tethys-deep',
    name: 'Black Shores — Tethys’ Deep',
    group: 'Black Shores',
    route: '/map/tethys-deep',
    dataKey: 'map-tethys',
    defaultTileUrl: 'https://wuthering.gg/tethys-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 2550, mapStartX: 1700, mapStartY: 850 },
  },
  {
    id: 'rinascita',
    name: 'Rinascita',
    group: 'Rinascita',
    route: '/map/rinascita',
    dataKey: 'map-rinscita',
    defaultTileUrl: 'https://wuthering.gg/rinascita-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: {
      xOffset: 66431263,
      yOffset: 38600000,
      mapSize: 5100,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'vault-underground',
    name: 'Vault Underground',
    group: 'Rinascita',
    route: '/map/vault-underground',
    dataKey: 'map-vault',
    defaultTileUrl: 'https://wuthering.gg/vault-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 2550, mapStartX: -850, mapStartY: 850 },
  },
  {
    id: 'beohr-waters',
    name: 'Beohr Waters',
    group: 'Rinascita',
    route: '/map/beohr-waters',
    dataKey: 'map-beohr',
    defaultTileUrl: 'https://wuthering.gg/beohr-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: {
      xOffset: 86031263,
      yOffset: 72900000,
      mapSize: 3750,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'avinoleum',
    name: 'Avinoleum',
    group: 'Rinascita',
    route: '/map/avinoleum',
    dataKey: 'map-avinoleum',
    defaultTileUrl: 'https://wuthering.gg/avinoleum-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 3400, mapStartX: 1700, mapStartY: 1700 },
  },
  {
    id: 'riccioli-island',
    name: 'Riccioli Islands',
    group: 'Rinascita',
    route: '/map/riccioli-island',
    dataKey: 'map-riccioli',
    defaultTileUrl: 'https://wuthering.gg/riccioli-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: {
      xOffset: 66551263,
      yOffset: 26850000,
      mapSize: 2550,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'septimont',
    name: 'Septimont',
    group: 'Rinascita',
    route: '/map/septimont',
    dataKey: 'map-septimont',
    defaultTileUrl: 'https://wuthering.gg/septimont-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 5,
    defaultCoords: {
      xOffset: 108990000,
      yOffset: 98129000,
      mapSize: 4250,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'fabricatorium',
    name: 'Fabricatorium of the Deep',
    group: 'Rinascita',
    route: '/map/fabricatorium',
    dataKey: 'map-fabricatorium',
    defaultTileUrl: 'https://wuthering.gg/fabricatorium-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-57, 128],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 13600, mapStartX: 5940, mapStartY: 1700 },
  },
  {
    id: 'sanguis',
    name: 'Sanguis Plateaus',
    group: 'Rinascita',
    route: '/map/sanguis',
    dataKey: 'map-sanguis',
    defaultTileUrl: 'https://wuthering.gg/sanguis-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-65, 128],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 5,
    defaultCoords: {
      xOffset: 108880000,
      yOffset: 129000000,
      mapSize: 3400,
      mapStartX: 695,
      mapStartY: 460,
    },
  },
  {
    id: 'chronorift-metropolis',
    name: 'Chronorift Metropolis',
    group: 'Rinascita',
    route: '/map/chronorift-metropolis',
    dataKey: 'map-chronorift-metropolis',
    defaultTileUrl: 'https://wuthering.gg/chronorift-metropolis-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 1700, mapStartX: 850, mapStartY: 850 },
  },
  {
    id: 'lahai-roi',
    name: 'Lahai-Roi',
    group: 'Lahai-Roi',
    route: '/map/lahai-roi',
    dataKey: 'map-lahai-roi',
    defaultTileUrl: 'https://wuthering.gg/lahai-roi-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-100, 150],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 9350, mapStartX: 5950, mapStartY: 11050 },
  },
  {
    id: 'roya-frostlands',
    name: 'Roya Frostlands',
    group: 'Lahai-Roi',
    route: '/map/roya-frostlands',
    dataKey: 'map-roya-frostlands',
    defaultTileUrl: 'https://wuthering.gg/roya-frostlands-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-80, 72],
    defaultZoom: 3,
    defaultMinZoom: 2,
    defaultMaxZoom: 5,
    defaultCoords: { mapSize: 13600, mapStartX: 5100, mapStartY: 11900 },
  },
  {
    id: 'dimmr-plains',
    name: 'Dimmr Plains',
    group: 'Lahai-Roi',
    route: '/map/dimmr-plains',
    dataKey: 'map-dimmr-plains',
    defaultTileUrl: 'https://wuthering.gg/dimmr-plains-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-70, 80],
    defaultZoom: 3,
    defaultMinZoom: 2,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 6800, mapStartX: 1700, mapStartY: 1700 },
  },
  {
    id: 'mengzhou',
    name: 'Mengzhou: Land of Xuanfang',
    group: 'Mengzhou',
    route: '/map/mengzhou',
    dataKey: 'map-mengzhou',
    defaultTileUrl: 'https://wuthering.gg/mengzhou-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-60, 80],
    defaultZoom: 3,
    defaultMinZoom: 2,
    defaultMaxZoom: 6,
    defaultCoords: { mapSize: 13700, mapStartX: 11080, mapStartY: 3420 },
  },
  {
    id: 'simulacrum-nexus',
    name: 'Simulacrum Nexus of Mengzhou',
    group: 'Mengzhou',
    route: '/map/simulacrum-nexus',
    dataKey: 'map-simulacrum-nexus',
    defaultTileUrl: 'https://wuthering.gg/simulacrum-nexus-tiles/{z}/{x}/{y}.png',
    defaultCenter: [-128, 128],
    defaultZoom: 2,
    defaultMinZoom: 1,
    defaultMaxZoom: 4,
    defaultCoords: { mapSize: 3400, mapStartX: 1700, mapStartY: 1700 },
  },
];

function rawToLeafletLatLng(
  rawX: number,
  rawY: number,
  coords: WorldMapCoords
): [number, number] {
  const sx = (rawX - (coords.xOffset ?? 0)) / 1e4;
  const sy = (rawY - (coords.yOffset ?? 0)) / 1e4;
  const lng = ((coords.mapStartX + sx) / coords.mapSize) * 256;
  const lat = ((coords.mapStartY + sy) / coords.mapSize) * -256;
  return [Math.round(lat * 1000) / 1000, Math.round(lng * 1000) / 1000];
}

function sanitizeRemoteUrl(raw: unknown, allowedHosts?: readonly string[]): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (allowedHosts && !allowedHosts.includes(parsed.hostname)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function resolveMarkerIconUrl(unlockPic: unknown, isMain: boolean): string {
  const pic = typeof unlockPic === 'string' ? unlockPic.trim() : '';
  if (!pic) return 'https://wuthering.gg/images/mapicons/SP_IconMap_CS_02_UI.png';
  if (pic.startsWith('http://') || pic.startsWith('https://')) {
    return (
      sanitizeRemoteUrl(pic, ['wuthering.gg']) ||
      'https://wuthering.gg/images/mapicons/SP_IconMap_CS_02_UI.png'
    );
  }
  const cleanRel = pic.replace(/^\/+/, '');
  if (cleanRel.includes('..') || cleanRel.includes('\\')) {
    return 'https://wuthering.gg/images/mapicons/SP_IconMap_CS_02_UI.png';
  }
  if (
    isMain ||
    cleanRel.includes('SP_IconMonster') ||
    cleanRel.includes('SP_IconRedMonster') ||
    cleanRel.includes('SP_IconMap')
  ) {
    return `https://wuthering.gg/images/mapicons/${cleanRel}`;
  }
  return `https://wuthering.gg/images/items/${cleanRel}`;
}

function inferCategoryGroup(
  title: string,
  isMonster: boolean,
  typeNum: number,
  typeIdStr: string,
  iconUrl: string,
  cost?: number
): string {
  const lower = title.toLowerCase();
  const iconLower = iconUrl.toLowerCase();

  if (
    typeNum === 1 ||
    typeNum === 2 ||
    typeNum === 31 ||
    lower.includes('nexus') ||
    lower.includes('beacon') ||
    lower.includes('flight point') ||
    lower.includes('gondola platform')
  ) {
    return 'Teleporters';
  }

  if (
    typeNum === 4 ||
    typeNum === 5 ||
    typeNum === 6 ||
    typeNum === 7 ||
    typeNum === 23 ||
    typeNum === 33 ||
    typeNum === 37 ||
    lower.includes('forgery challenge') ||
    lower.includes('tacet field') ||
    lower.includes('tactical hologram') ||
    lower.includes('simulation training') ||
    lower.includes('anomaly zone') ||
    lower.includes('void storm zone')
  ) {
    return 'Domains';
  }

  if (
    typeNum === 99 ||
    typeNum === 9 ||
    cost === 4 ||
    iconLower.includes('sp_iconredmonster') ||
    (isMonster && lower.includes('nightmare'))
  ) {
    return 'Bosses';
  }

  if (
    isMonster ||
    iconLower.includes('sp_iconmonsterhead') ||
    typeIdStr.startsWith('6200') ||
    typeIdStr.startsWith('6400')
  ) {
    return 'Enemies';
  }

  if (
    typeIdStr.startsWith('846') ||
    typeIdStr.startsWith('848') ||
    typeIdStr.startsWith('850') ||
    typeIdStr.startsWith('852') ||
    iconLower.includes('t_iconc_') ||
    iconLower.includes('t_iconrup_')
  ) {
    return 'Local Materials';
  }

  if (
    typeIdStr.startsWith('19999') ||
    typeIdStr.startsWith('8008') ||
    typeNum === 10 ||
    typeNum === 11 ||
    typeNum === 13 ||
    typeNum === 16 ||
    typeNum === 20 ||
    typeNum === 26 ||
    typeNum === 27 ||
    lower.includes('chest') ||
    lower.includes('tidal heritage') ||
    lower.includes('casket') ||
    lower.includes('windchime') ||
    lower.includes('mutterfly') ||
    lower.includes('musicfly') ||
    lower.includes('viewpoint') ||
    lower.includes('treasure') ||
    lower.includes('soliskin')
  ) {
    return 'Treasures & Collectibles';
  }

  return 'General';
}

const MAX_NUXT_CHUNK_BYTES = 5 * 1024 * 1024;
const MAX_PARSE_DEPTH = 64;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Pure non-executing parser for Nuxt/Vite JSON data chunks (replaces vm.runInNewContext).
 */
function parseNuxtDataModule(jsSource: string): {
  main?: Record<string, unknown>[];
  more?: Record<string, unknown>[];
} | null {
  if (jsSource.length > MAX_NUXT_CHUNK_BYTES) {
    throw new Error('Nuxt chunk exceeded maximum safe byte limit.');
  }
  const exportMatch = jsSource.match(/export\s*\{\s*([a-zA-Z0-9_$]+)\s+as\s+default(?:\s*,\s*[^}]*)?\}\s*;?\s*$/);
  if (!exportMatch) return null;

  const exportName = exportMatch[1];
  const src = jsSource.slice(0, exportMatch.index);
  let pos = 0;
  const len = src.length;
  const env = new Map<string, unknown>();

  const skipWs = () => {
    while (pos < len) {
      const ch = src.charCodeAt(pos);
      if (ch === 32 || ch === 9 || ch === 10 || ch === 13) {
        pos++;
        continue;
      }
      if (ch === 47 && pos + 1 < len) {
        const next = src.charCodeAt(pos + 1);
        if (next === 47) {
          pos += 2;
          while (pos < len && src.charCodeAt(pos) !== 10) pos++;
          continue;
        }
        if (next === 42) {
          pos += 2;
          while (pos + 1 < len && !(src.charCodeAt(pos) === 42 && src.charCodeAt(pos + 1) === 47)) {
            pos++;
          }
          pos = Math.min(len, pos + 2);
          continue;
        }
      }
      break;
    }
  };

  const readIdent = (): string => {
    const start = pos;
    while (pos < len && /[A-Za-z0-9_$]/.test(src[pos])) pos++;
    return src.slice(start, pos);
  };

  const readString = (quote: string): string => {
    pos++; // consume opening quote
    let out = '';
    while (pos < len) {
      const ch = src[pos];
      if (ch === quote) {
        pos++;
        return out;
      }
      if (ch === '\\') {
        pos++;
        if (pos >= len) break;
        const esc = src[pos++];
        if (esc === 'n') out += '\n';
        else if (esc === 'r') out += '\r';
        else if (esc === 't') out += '\t';
        else if (esc === 'b') out += '\b';
        else if (esc === 'f') out += '\f';
        else if (esc === 'u' && pos + 4 <= len) {
          const hex = src.slice(pos, pos + 4);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(Number.parseInt(hex, 16));
            pos += 4;
          }
        } else if (esc === 'x' && pos + 2 <= len) {
          const hex = src.slice(pos, pos + 2);
          if (/^[0-9a-fA-F]{2}$/.test(hex)) {
            out += String.fromCharCode(Number.parseInt(hex, 16));
            pos += 2;
          }
        } else {
          out += esc;
        }
      } else {
        out += ch;
        pos++;
      }
    }
    throw new Error('Unterminated string in Nuxt data chunk.');
  };

  const readNumber = (): number => {
    const start = pos;
    if (src[pos] === '-' || src[pos] === '+') pos++;
    while (pos < len && /[0-9.eE+-]/.test(src[pos])) pos++;
    const num = Number(src.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('Invalid number literal.');
    return num;
  };

  const parseValue = (depth: number): unknown => {
    if (depth > MAX_PARSE_DEPTH) {
      throw new Error('Max nesting depth exceeded in Nuxt data chunk.');
    }
    skipWs();
    if (pos >= len) throw new Error('Unexpected end of Nuxt data chunk.');

    const ch = src[pos];
    if (ch === '{') {
      pos++;
      const obj: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
      skipWs();
      while (pos < len && src[pos] !== '}') {
        let key: string;
        if (src[pos] === '"' || src[pos] === "'" || src[pos] === '`') {
          key = readString(src[pos]);
        } else if (/[0-9.]/.test(src[pos])) {
          key = String(readNumber());
        } else {
          key = readIdent();
        }
        if (!key && src[pos] !== ':') {
          throw new Error('Expected object key in Nuxt data chunk.');
        }
        skipWs();
        if (src[pos] !== ':') throw new Error('Expected ":" after key.');
        pos++;
        const val = parseValue(depth + 1);
        if (!FORBIDDEN_KEYS.has(key)) {
          obj[key] = val;
        }
        skipWs();
        if (src[pos] === ',') {
          pos++;
          skipWs();
        } else {
          break;
        }
      }
      if (src[pos] !== '}') throw new Error('Expected "}" closing object.');
      pos++;
      return obj;
    }

    if (ch === '[') {
      pos++;
      const arr: unknown[] = [];
      skipWs();
      while (pos < len && src[pos] !== ']') {
        if (src[pos] === ',') {
          arr.push(undefined);
          pos++;
          skipWs();
          continue;
        }
        arr.push(parseValue(depth + 1));
        skipWs();
        if (src[pos] === ',') {
          pos++;
          skipWs();
        } else {
          break;
        }
      }
      if (src[pos] !== ']') throw new Error('Expected "]" closing array.');
      pos++;
      return arr;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      return readString(ch);
    }

    if (ch === '!') {
      pos++;
      return !parseValue(depth + 1);
    }

    if (ch === '-' || ch === '+' || ch === '.' || (ch >= '0' && ch <= '9')) {
      return readNumber();
    }

    if (ch === '(') {
      pos++;
      const inner = parseValue(depth + 1);
      skipWs();
      if (src[pos] === ')') pos++;
      return inner;
    }

    const ident = readIdent();
    if (ident === 'true') return true;
    if (ident === 'false') return false;
    if (ident === 'null') return null;
    if (ident === 'undefined') return undefined;
    if (ident === 'void') {
      parseValue(depth + 1);
      return undefined;
    }
    if (ident === 'JSON') {
      skipWs();
      if (src[pos] !== '.') {
        throw new Error('Expected "." after JSON in Nuxt data chunk.');
      }
      pos++;
      skipWs();
      const method = readIdent();
      if (method !== 'parse') {
        throw new Error(`Unsupported JSON.${method} call in Nuxt data chunk.`);
      }
      skipWs();
      if (src[pos] !== '(') {
        throw new Error('Expected "(" after JSON.parse in Nuxt data chunk.');
      }
      pos++;
      const jsonArg = parseValue(depth + 1);
      skipWs();
      if (src[pos] !== ')') {
        throw new Error('Expected ")" closing JSON.parse in Nuxt data chunk.');
      }
      pos++;
      if (typeof jsonArg !== 'string') {
        throw new Error(
          'Expected string argument to JSON.parse in Nuxt data chunk.'
        );
      }
      return JSON.parse(jsonArg, (key, value: unknown) =>
        FORBIDDEN_KEYS.has(key) ? undefined : value
      );
    }
    if (ident && env.has(ident)) return env.get(ident);
    throw new Error(`Unsupported token "${ident || ch}" in Nuxt data chunk.`);
  };

  while (pos < len) {
    skipWs();
    if (pos >= len) break;
    if (src[pos] === ';') {
      pos++;
      continue;
    }
    const kw = readIdent();
    if (kw === 'const' || kw === 'let' || kw === 'var') {
      while (pos < len) {
        skipWs();
        const varName = readIdent();
        if (!varName) break;
        skipWs();
        if (src[pos] === '=') {
          pos++;
          const val = parseValue(0);
          env.set(varName, val);
        }
        skipWs();
        if (src[pos] === ',') {
          pos++;
          continue;
        }
        if (src[pos] === ';') pos++;
        break;
      }
    } else {
      throw new Error(`Unsupported top-level statement "${kw}" in Nuxt chunk.`);
    }
  }

  const exported = env.get(exportName);
  if (typeof exported !== 'object' || exported === null || Array.isArray(exported)) {
    return null;
  }
  return exported as { main?: Record<string, unknown>[]; more?: Record<string, unknown>[] };
}

interface AppsampleMapEntry {
  mid: number;
  key: string;
  name: string;
  url: string;
  minZoom: number;
  maxZoom: number;
  zoom: number;
}

const APPSAMPLE_ALLOWED_HOSTS = ['game-cdn.appsample.com', 'wuthering.gg'] as const;
const APPSAMPLE_FALLBACK_CODES: Record<number, number[]> = {
  1: [4463, 127, 3, 3, 2, 31],
  2: [2, 3, 3, 3, 7, 11, 67, 773],
  3: [3, 3, 3, 7, 11, 67, 773],
};
const APPSAMPLE_FALLBACK_MAPS: readonly AppsampleMapEntry[] = [
  {
    mid: 40,
    key: 'sierra-buffalo',
    name: 'Sierra Buffalo',
    url: 'https://game-cdn.appsample.com/ww/map-sierra-buffalo/v0/{z}/tile-{x}_{y}.jpg',
    minZoom: 10,
    maxZoom: 13,
    zoom: 10,
  },
];
const APPSAMPLE_ICON_FALLBACK = 'https://wuthering.gg/images/mapicons/SP_IconMap_CS_02_UI.png';
const APPSAMPLE_ICON_NEXUS = 'https://wuthering.gg/images/mapicons/SP_IconMap_CS_01_UI.png';
const APPSAMPLE_HALF_SPAN_DEG = 0.703125; // 2 tiles * (360 / 2^10) deg/tile at z=10
const APPSAMPLE_ZOOM_OFFSET = 8;

function stripMapVersionPrefix(name: string): string {
  return name.replace(/^V\d+(?:\.\d+)?\s+/i, '').trim();
}

function normalizeMapMatchKey(text: string): string {
  return stripMapVersionPrefix(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function inferGroupFromCountries(
  mapName: string,
  explorationCountries?: readonly ExplorationCountry[]
): string {
  const needle = stripMapVersionPrefix(mapName).toLowerCase();
  if (explorationCountries && needle.length >= 4) {
    for (const country of explorationCountries) {
      if (country.title.toLowerCase().includes(needle)) {
        return country.title;
      }
      if (country.areas.some((a) => a.title.toLowerCase().includes(needle))) {
        return country.title;
      }
    }
    const nonHub = explorationCountries
      .filter((c) => c.id !== '900' && c.title.trim().length > 0)
      .sort((a, b) => Number(b.id) - Number(a.id));
    if (nonHub[0]) return nonHub[0].title;
  }
  return 'New Region';
}

function appsampleLatLngToSimple(lat: number, lng: number): { lat: number; lng: number } {
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const mercatorY =
    Math.log(Math.tan(Math.PI / 4 + (clampedLat * Math.PI) / 360)) * (180 / Math.PI);
  const simpleLng = ((lng / APPSAMPLE_HALF_SPAN_DEG) * 0.5 + 0.5) * 256;
  const simpleLat = ((mercatorY / APPSAMPLE_HALF_SPAN_DEG) * 0.5 - 0.5) * 256;
  return {
    lat: Math.round(simpleLat * 1000) / 1000,
    lng: Math.round(simpleLng * 1000) / 1000,
  };
}

function decodeAppsampleCoord(raw: unknown, digits: string[]): number {
  const str = String(raw ?? '');
  if (!str) return Number.NaN;
  if (digits.length === 0) return Number(str);
  const decoded = str.replace(/[1-9]/g, (ch) => {
    const idx = digits.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
  return Number(decoded);
}

function parseAppsampleJsonBlock(js: string, anchor: string): Record<string, string> {
  const idx = js.indexOf(anchor);
  if (idx < 0) return {};
  const openIdx = js.indexOf("JSON.parse('", idx);
  if (openIdx < 0 || openIdx - idx > 200) return {};
  const strStart = openIdx + "JSON.parse('".length;
  let i = strStart;
  while (i < js.length) {
    if (js[i] === '\\') {
      i += 2;
      continue;
    }
    if (js[i] === "'") break;
    i++;
  }
  const raw = js.slice(strStart, i).replace(/\\'/g, "'");
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

async function fetchAppsampleMetadata(): Promise<{
  maps: AppsampleMapEntry[];
  categoryNames: Record<string, string>;
  codes: Record<number, number[]>;
}> {
  const categoryNames: Record<string, string> = {
    z1: 'Resonance Nexus',
    z2: 'Resonance Beacon',
    z3: 'Sonance Casket',
    z4: 'Viewpoint',
    z6: 'Blobfly',
    z7: 'Chest / Tidal Heritage',
    z8: 'Forgery Challenge',
    z9: 'Boss / Tacet Field',
    z13: 'Cave',
    z15: 'Tidal Heritage',
  };
  let codes: Record<number, number[]> = { ...APPSAMPLE_FALLBACK_CODES };
  const maps: AppsampleMapEntry[] = [];

  try {
    const html = await (
      await fetch('https://wuthering-waves-map.appsample.com/', {
        signal: AbortSignal.timeout(15_000),
      })
    ).text();
    const appChunkMatch = html.match(/\/_next\/static\/chunks\/pages\/_app-[A-Za-z0-9_-]+\.js/);
    if (appChunkMatch) {
      const js = await (
        await fetch(`https://wuthering-waves-map.appsample.com${appChunkMatch[0]}`, {
          signal: AbortSignal.timeout(25_000),
        })
      ).text();

      const mapNamesOuter = parseAppsampleJsonBlock(js, '{"zh":{},"en":{"1":"Huanglong"');
      const mapNames: Record<string, string> = {};
      // Re-parse the en sub-object explicitly since it is nested under "en"
      const enIdx = js.indexOf('"en":{"1":"Huanglong"');
      if (enIdx >= 0) {
        const braceStart = js.indexOf('{', enIdx + 4);
        const braceEnd = js.indexOf('}', braceStart);
        if (braceStart >= 0 && braceEnd > braceStart) {
          try {
            const parsedEn: unknown = JSON.parse(
              js.slice(braceStart, braceEnd + 1).replace(/\\'/g, "'")
            );
            if (parsedEn && typeof parsedEn === 'object') {
              for (const [k, v] of Object.entries(parsedEn)) {
                if (typeof v === 'string') mapNames[k] = v;
              }
            }
          } catch {
            // Fall back to empty mapNames if format changed
          }
        }
      }
      void mapNamesOuter;

      const catEnIdx = js.indexOf('"en":{"z1":"Resonance Nexus"');
      if (catEnIdx >= 0) {
        const braceStart = js.indexOf('{', catEnIdx + 4);
        const braceEnd = js.indexOf('}', braceStart);
        if (braceStart >= 0 && braceEnd > braceStart) {
          try {
            const parsedCat: unknown = JSON.parse(js.slice(braceStart, braceEnd + 1));
            if (parsedCat && typeof parsedCat === 'object') {
              for (const [k, v] of Object.entries(parsedCat)) {
                if (typeof v === 'string') categoryNames[k] = v;
              }
            }
          } catch {
            // Keep default categoryNames
          }
        }
      }

      const codesMatch = js.match(/codes:\(\)=>[A-Za-z0-9_$]+\}\);var\s+[A-Za-z0-9_$]+=(\{1:\[[\d,]+\][^;]*?\}),/);
      if (codesMatch) {
        const nextCodes: Record<number, number[]> = {};
        for (const pair of codesMatch[1].matchAll(/(\d+):\[([\d,]+)\]/g)) {
          nextCodes[Number(pair[1])] = pair[2].split(',').map((n) => Number(n));
        }
        if (Object.keys(nextCodes).length > 0) codes = nextCodes;
      }

      const entryRe =
        /(\d+):\{mid:(\d+),wid:\d+,url:"(https:\/\/game-cdn\.appsample\.com\/ww\/[^"]+)",urlPrefetch:\[[^\]]*\],key:"([a-z0-9-]+)",zoom:([\d.]+),mobiZoom:[\d.]+,minZoom:([\d.]+),maxZoom:([\d.]+)/g;
      for (const m of js.matchAll(entryRe)) {
        const mid = Number(m[2]);
        const key = m[4];
        const rawUrl = m[3];
        const safeUrl = sanitizeRemoteUrl(rawUrl.replace(/\{[zxy]\}/gi, '0'), APPSAMPLE_ALLOWED_HOSTS)
          ? rawUrl
          : '';
        if (!safeUrl) continue;
        const displayName = stripMapVersionPrefix(
          mapNames[String(mid)] ?? key.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        );
        maps.push({
          mid,
          key,
          name: displayName,
          url: rawUrl,
          minZoom: Math.floor(Number(m[6])),
          maxZoom: Math.ceil(Number(m[7])),
          zoom: Number(m[5]),
        });
      }
    }
  } catch (err) {
    console.warn('[sync-maps] Appsample metadata probe failed; using fallback seed:', err);
  }

  return {
    maps: maps.length > 0 ? maps : [...APPSAMPLE_FALLBACK_MAPS],
    categoryNames,
    codes,
  };
}

async function resolveAppsampleIcon(type: string, iconCache: Map<string, string>): Promise<string> {
  const cached = iconCache.get(type);
  if (cached) return cached;
  if (type === 'z1') {
    iconCache.set(type, APPSAMPLE_ICON_NEXUS);
    return APPSAMPLE_ICON_NEXUS;
  }
  if (type === 'z2') {
    iconCache.set(type, APPSAMPLE_ICON_FALLBACK);
    return APPSAMPLE_ICON_FALLBACK;
  }
  for (const candidate of [
    `https://game-cdn.appsample.com/ww/markers-v1/${type}.png`,
    `https://game-cdn.appsample.com/ww/markers-v1/${type}-pin.png`,
  ]) {
    try {
      const r = await fetch(candidate, { method: 'HEAD', signal: AbortSignal.timeout(4_000) });
      if (r.ok) {
        iconCache.set(type, candidate);
        return candidate;
      }
    } catch {
      // Try next candidate
    }
  }
  iconCache.set(type, APPSAMPLE_ICON_FALLBACK);
  return APPSAMPLE_ICON_FALLBACK;
}

async function syncAppsampleSupplementalMaps(
  mapsDir: string,
  existingConfigs: WorldMapConfig[],
  explorationCountries?: readonly ExplorationCountry[]
): Promise<WorldMapConfig[]> {
  const coveredKeys = new Set<string>();
  for (const cfg of existingConfigs) {
    coveredKeys.add(normalizeMapMatchKey(cfg.id));
    coveredKeys.add(normalizeMapMatchKey(cfg.name));
  }

  const { maps, categoryNames, codes } = await fetchAppsampleMetadata();
  const missingMaps = maps.filter((entry) => {
    const keyNorm = normalizeMapMatchKey(entry.key);
    const nameNorm = normalizeMapMatchKey(entry.name);
    if (keyNorm === 'main') return false;
    if (coveredKeys.has(keyNorm) || coveredKeys.has(nameNorm)) return false;
    // Skip substring overlap with existing wuthering.gg map names (e.g. "Frostlands Surface" vs "Roya Frostlands")
    for (const existing of existingConfigs) {
      const existNorm = normalizeMapMatchKey(existing.name);
      if (
        (keyNorm.length >= 6 && existNorm.includes(keyNorm)) ||
        (nameNorm.length >= 6 && existNorm.includes(nameNorm)) ||
        (existNorm.length >= 6 && nameNorm.includes(existNorm))
      ) {
        return false;
      }
    }
    return entry.mid >= 35;
  });

  if (missingMaps.length === 0) return [];

  let markersPayload: {
    code?: number;
    headers?: string[];
    data?: unknown[][];
  } | null = null;

  for (const endpoint of [
    'https://game-data.b-cdn.net/ww/markers_all.v3.json',
    'https://game-data.lemonapi.com/ww/markers_all.v3.json',
  ]) {
    try {
      const res = await fetch(endpoint, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) continue;
      markersPayload = (await res.json()) as {
        code?: number;
        headers?: string[];
        data?: unknown[][];
      };
      if (Array.isArray(markersPayload.headers) && Array.isArray(markersPayload.data)) {
        break;
      }
    } catch {
      // Try backup endpoint
    }
  }

  const headers = markersPayload?.headers ?? [];
  const rows = markersPayload?.data ?? [];
  const codeNum = markersPayload?.code ?? 0;
  const factors = codeNum && codes[codeNum] ? codes[codeNum] : [];
  const cipherDigits =
    factors.length > 0 ? (`0${factors.reduce((acc, n) => acc * n, 1)}`).split('') : [];

  const idxMid = headers.indexOf('mid');
  const idxType = headers.indexOf('type');
  const idxLat = headers.indexOf('lat');
  const idxLng = headers.indexOf('lng');
  const idxId = headers.indexOf('id');

  const iconCache = new Map<string, string>();
  const addedConfigs: WorldMapConfig[] = [];

  for (const entry of missingMaps) {
    const safeMapId = entry.key.replace(/[^a-z0-9-]/g, '');
    if (!safeMapId) continue;

    const mapRows =
      idxMid >= 0 ? rows.filter((row) => Number(row[idxMid]) === entry.mid) : [];
    const catMap = new Map<string, WorldMapCategory>();
    const markers: WorldMapMarker[] = [];

    const uniqueTypes = [...new Set(mapRows.map((r) => String(r[idxType] ?? '')))].filter(Boolean);
    for (const type of uniqueTypes) {
      await resolveAppsampleIcon(type, iconCache);
    }

    for (let i = 0; i < mapRows.length; i++) {
      const row = mapRows[i];
      const rawType = String(row[idxType] ?? '');
      if (!rawType) continue;
      const lat = decodeAppsampleCoord(row[idxLat], cipherDigits);
      const lng = decodeAppsampleCoord(row[idxLng], cipherDigits);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const simple = appsampleLatLngToSimple(lat, lng);
      if (simple.lat < -256 || simple.lat > 0 || simple.lng < 0 || simple.lng > 256) {
        continue;
      }

      const title = categoryNames[rawType] ?? rawType.toUpperCase();
      const iconUrl = iconCache.get(rawType) ?? APPSAMPLE_ICON_FALLBACK;
      const categoryId = `as-${rawType}`;
      const existingCat = catMap.get(categoryId);
      if (existingCat) {
        existingCat.count++;
      } else {
        catMap.set(categoryId, {
          id: categoryId,
          typeId: rawType,
          title,
          group: inferCategoryGroup(title, false, 0, rawType, iconUrl),
          iconUrl,
          count: 1,
          isMain: rawType === 'z1' || rawType === 'z2',
        });
      }
      const categoryGroup =
        catMap.get(categoryId)?.group ??
        inferCategoryGroup(title, false, 0, rawType, iconUrl);

      const markerId = String(row[idxId] ?? i);
      markers.push({
        id: `${entry.key}:${categoryId}:${markerId}`,
        mapId: safeMapId,
        categoryId,
        title,
        categoryGroup,
        iconUrl,
        lat: simple.lat,
        lng: simple.lng,
        rawX: Math.round(lng * 1e6),
        rawY: Math.round(lat * 1e6),
      });
    }

    const bundle: WorldMapBundle = {
      mapId: safeMapId,
      categories: Array.from(catMap.values()).sort((a, b) => b.count - a.count),
      markers,
    };

    const dataPath = `/data/v1/maps/${safeMapId}.json`;
    const outPath = resolve(mapsDir, `${safeMapId}.json`);
    if (!outPath.startsWith(resolve(mapsDir) + sep)) {
      throw new Error(`Unsafe map output path: ${outPath}`);
    }
    await writeFile(outPath, JSON.stringify(bundle));

    const group = inferGroupFromCountries(entry.name, explorationCountries);
    const minZoom = Math.max(1, entry.minZoom - APPSAMPLE_ZOOM_OFFSET);
    const maxZoom = Math.max(minZoom + 1, entry.maxZoom - APPSAMPLE_ZOOM_OFFSET);
    const zoom = Math.min(maxZoom, Math.max(minZoom, entry.zoom - APPSAMPLE_ZOOM_OFFSET) + 0.5);

    addedConfigs.push({
      id: safeMapId,
      name: entry.name,
      group,
      tileUrl: entry.url,
      tileScheme: 'appsample-tms',
      tileZoomOffset: APPSAMPLE_ZOOM_OFFSET,
      center: [-128, 128],
      zoom,
      minZoom,
      maxZoom,
      coords: {
        mapSize: 256,
        mapStartX: 128,
        mapStartY: 128,
      },
      markerCount: markers.length,
      dataPath,
    });

    console.log(
      `[sync-maps] Supplemental ${entry.name} (${group}, Appsample): ${markers.length} markers (${bundle.categories.length} types)`
    );
  }

  return addedConfigs;
}

function titleizeMapSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

async function discoverDynamicMapSpecs(
  dataChunkMap: ReadonlyMap<string, string>,
  knownKeys: ReadonlySet<string>,
  explorationCountries?: readonly ExplorationCountry[]
): Promise<MapSeedSpec[]> {
  const specs: MapSeedSpec[] = [];
  for (const dataKey of dataChunkMap.keys()) {
    if (knownKeys.has(dataKey)) continue;
    const slug = dataKey.replace(/^map-/, '');
    if (!slug || slug === 'marks') continue;
    const route = `/map/${slug}`;
    let name = titleizeMapSlug(slug);
    try {
      const html = await (await fetch(`https://wuthering.gg${route}`)).text();
      const titleMatch = /<title>\s*([^<]+?)\s*<\/title>/i.exec(html);
      if (titleMatch) {
        const cleanTitle = titleMatch[1]
          .replace(/\s+Map\s*-\s*Wuthering Waves.*$/i, '')
          .trim();
        if (cleanTitle) name = cleanTitle;
      }
    } catch {
      // Keep the slug-derived name if the page title cannot be fetched.
    }
    specs.push({
      id: slug,
      name,
      group: inferGroupFromCountries(name, explorationCountries),
      route,
      dataKey,
      defaultTileUrl: `https://wuthering.gg/${slug}-tiles/{z}/{x}/{y}.png`,
      defaultCenter: [-128, 128],
      defaultZoom: 2,
      defaultMinZoom: 1,
      defaultMaxZoom: 6,
      defaultCoords: { mapSize: 3400, mapStartX: 1700, mapStartY: 1700 },
    });
  }
  return specs;
}

export async function syncWorldMaps(
  outDir: string,
  options?: { explorationCountries?: readonly ExplorationCountry[] }
): Promise<WorldMapConfig[]> {
  const mapsDir = resolve(outDir, 'maps');
  await mkdir(mapsDir, { recursive: true });

  const configs: WorldMapConfig[] = [];
  let activeSpecs: readonly MapSeedSpec[] = MAP_SPECS;

  try {
    // 1. Discover dynamic chunk map from wuthering.gg/map -> EV9lQdRD.js (or equivalent)
    const mapHtml = await (await fetch('https://wuthering.gg/map')).text();
    const nuxtScripts = [...new Set(mapHtml.match(/\/_nuxt\/[A-Za-z0-9_-]+\.js/g) || [])];

    const dataChunkMap = new Map<string, string>();
    for (const scriptPath of nuxtScripts) {
      const js = await (await fetch(`https://wuthering.gg${scriptPath}`)).text();
      if (js.includes('../data/en/map-')) {
        const matches = js.matchAll(
          /"\.\.\/data\/en\/(map-[a-z0-9-]+)\.json":\(\)=>t\(\(\)=>import\("\.\/([A-Za-z0-9._-]+\.js)"\)/g
        );
        for (const m of matches) {
          dataChunkMap.set(m[1], m[2]);
        }
        if (dataChunkMap.size > 0) break;
      }
    }

    console.log(`[sync-maps] Discovered ${dataChunkMap.size} map marker bundles.`);
    const knownKeys = new Set(MAP_SPECS.map((s) => s.dataKey));
    const dynamicSpecs = await discoverDynamicMapSpecs(
      dataChunkMap,
      knownKeys,
      options?.explorationCountries
    );
    if (dynamicSpecs.length > 0) {
      activeSpecs = [...MAP_SPECS, ...dynamicSpecs];
      console.log(
        `[sync-maps] Auto-discovered ${dynamicSpecs.length} new map(s): ${dynamicSpecs
          .map((spec) => spec.id)
          .join(', ')}`
      );
    }

    for (const spec of activeSpecs) {
      let tileUrl = spec.defaultTileUrl;
      let center = spec.defaultCenter;
      let zoom = spec.defaultZoom;
      let minZoom = spec.defaultMinZoom;
      let maxZoom = spec.defaultMaxZoom;
      let coords = { ...spec.defaultCoords };

      // Read live page config (tileUrl / center / zoom / coords) so new maps and patches sync without code edits.
      try {
        const pageHtml = await (await fetch(`https://wuthering.gg${spec.route}`)).text();
        const pageScripts = [
          ...new Set(pageHtml.match(/\/_nuxt\/[A-Za-z0-9_-]+\.js/g) || []),
        ];
        for (const s of pageScripts.slice(0, 6)) {
          const js = await (await fetch(`https://wuthering.gg${s}`)).text();
          if (js.includes('tileUrl:')) {
            const tilePath = js.match(/tileUrl:"([^"]+)"/)?.[1];
            if (tilePath) {
              const candidateTile = tilePath.startsWith('http')
                ? tilePath
                : `https://wuthering.gg${tilePath.startsWith('/') ? '' : '/'}${tilePath}`;
              const safeTile = sanitizeRemoteUrl(
                candidateTile.replace(/\{[zxy]\}/gi, '0'),
                ['wuthering.gg']
              );
              if (safeTile) {
                tileUrl = candidateTile;
              }
            }
            const cMatch = js.match(/center:\[([-\d.]+),([-\d.]+)\]/);
            if (cMatch) center = [Number(cMatch[1]), Number(cMatch[2])];
            const zMatch = js.match(/zoom:(\d+),minZoom:(\d+),maxZoom:(\d+)/);
            if (zMatch) {
              zoom = Number(zMatch[1]);
              minZoom = Number(zMatch[2]);
              maxZoom = Number(zMatch[3]);
            }
            const coordsMatch = js.match(
              /coords:\{mapSize:([\d.]+),mapStartX:([-\d.]+),mapStartY:([-\d.]+)(?:,xOffset:([-\d.]+))?(?:,yOffset:([-\d.]+))?\}/
            );
            if (coordsMatch) {
              coords = {
                mapSize: Number(coordsMatch[1]),
                mapStartX: Number(coordsMatch[2]),
                mapStartY: Number(coordsMatch[3]),
                ...(coordsMatch[4] ? { xOffset: Number(coordsMatch[4]) } : {}),
                ...(coordsMatch[5] ? { yOffset: Number(coordsMatch[5]) } : {}),
              };
            }
            break;
          }
        }
      } catch {
        // Keep defaults on transient page miss
      }

      const markers: WorldMapMarker[] = [];
      const catMap = new Map<string, WorldMapCategory>();

      const chunkFile = dataChunkMap.get(spec.dataKey);
      if (chunkFile) {
        try {
          const chunkJs = await (await fetch(`https://wuthering.gg/_nuxt/${encodeURIComponent(chunkFile)}`)).text();
          const parsed = parseNuxtDataModule(chunkJs);

          const pushEntry = (
            rawEntry: Record<string, unknown>,
            isMain: boolean,
            idxHint: number
          ) => {
            const title = String(rawEntry.MarkTitle ?? '').trim();
            if (!title) return;
            const typeId = String(rawEntry.Type ?? title.toLowerCase().replace(/\s+/g, '-'));
            const iconUrl = resolveMarkerIconUrl(rawEntry.UnlockMarkPic, isMain);
            const isMonster = Boolean(rawEntry.Monster);
            const cost = typeof rawEntry.Cost === 'number' ? rawEntry.Cost : undefined;
            const group = inferCategoryGroup(
              title,
              isMonster,
              Number(rawEntry.Type ?? 0),
              typeId,
              iconUrl,
              cost
            );
            const categoryId = `${isMain ? 'm' : 'x'}-${typeId}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

            const pointList: Array<[number, number]> = [];
            if (Array.isArray(rawEntry.Location) && rawEntry.Location.length >= 2) {
              pointList.push([Number(rawEntry.Location[0]), Number(rawEntry.Location[1])]);
            }
            if (Array.isArray(rawEntry.Locations)) {
              for (const loc of rawEntry.Locations) {
                if (Array.isArray(loc) && loc.length >= 2) {
                  pointList.push([Number(loc[0]), Number(loc[1])]);
                }
              }
            }

            if (pointList.length === 0) return;

            const existingCat = catMap.get(categoryId);
            if (existingCat) {
              existingCat.count += pointList.length;
            } else {
              catMap.set(categoryId, {
                id: categoryId,
                title,
                iconUrl,
                count: pointList.length,
                group,
              });
            }

            pointList.forEach(([rawX, rawY], locIdx) => {
              if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;
              const [lat, lng] = rawToLeafletLatLng(rawX, rawY, coords);
              markers.push({
                id: `${spec.id}:${categoryId}:${idxHint}:${locIdx}`,
                mapId: spec.id,
                categoryId,
                title,
                categoryGroup: group,
                iconUrl,
                lat,
                lng,
                rawX,
                rawY,
                cost,
              });
            });
          };

          (parsed?.main ?? []).forEach((entry, i) => pushEntry(entry, true, i));
          (parsed?.more ?? []).forEach((entry, i) => pushEntry(entry, false, i));
        } catch (err) {
          console.warn(`[sync-maps] Failed parsing ${spec.id} (${chunkFile}):`, err);
        }
      }

      const bundle: WorldMapBundle = {
        mapId: spec.id,
        categories: Array.from(catMap.values()).sort((a, b) => b.count - a.count),
        markers,
      };

      const safeMapId = spec.id.replace(/[^a-z0-9-]/g, '');
      const dataPath = `/data/v1/maps/${safeMapId}.json`;
      const outPath = resolve(mapsDir, `${safeMapId}.json`);
      if (!outPath.startsWith(resolve(mapsDir) + sep)) {
        throw new Error(`Unsafe map output path: ${outPath}`);
      }
      await writeFile(outPath, JSON.stringify(bundle));

      configs.push({
        id: spec.id,
        name: spec.name,
        group: spec.group,
        tileUrl,
        center,
        zoom,
        minZoom,
        maxZoom,
        coords,
        markerCount: markers.length,
        dataPath,
      });

      console.log(`[sync-maps] ${spec.name}: ${markers.length} markers (${bundle.categories.length} types)`);
    }
  } catch (err) {
    console.warn('[sync-maps] Map sync fallback:', err);
    for (const spec of activeSpecs) {
      configs.push({
        id: spec.id,
        name: spec.name,
        group: spec.group,
        tileUrl: spec.defaultTileUrl,
        center: spec.defaultCenter,
        zoom: spec.defaultZoom,
        minZoom: spec.defaultMinZoom,
        maxZoom: spec.defaultMaxZoom,
        coords: spec.defaultCoords,
        markerCount: 0,
        dataPath: `/data/v1/maps/${spec.id}.json`,
      });
    }
  }

  try {
    const supplemental = await syncAppsampleSupplementalMaps(
      mapsDir,
      configs,
      options?.explorationCountries
    );
    if (supplemental.length > 0) {
      configs.push(...supplemental);
    }
  } catch (err) {
    console.warn('[sync-maps] Supplemental Appsample map sync skipped:', err);
  }

  return configs;
}
