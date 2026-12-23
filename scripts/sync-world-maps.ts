import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type {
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

export async function syncWorldMaps(outDir: string): Promise<WorldMapConfig[]> {
  const mapsDir = resolve(outDir, 'maps');
  await mkdir(mapsDir, { recursive: true });

  const configs: WorldMapConfig[] = [];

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
    const unmappedKeys = [...dataChunkMap.keys()].filter((k) => !knownKeys.has(k));
    if (unmappedKeys.length > 0) {
      console.warn(
        `[sync-maps] Unmapped wuthering.gg map bundle(s) detected: ${unmappedKeys.join(', ')}`
      );
    }

    for (const spec of MAP_SPECS) {
      let tileUrl = spec.defaultTileUrl;
      let center = spec.defaultCenter;
      let zoom = spec.defaultZoom;
      let minZoom = spec.defaultMinZoom;
      let maxZoom = spec.defaultMaxZoom;
      const coords = { ...spec.defaultCoords };

      // Check live page config for updated tileUrl / coords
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
    for (const spec of MAP_SPECS) {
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

  return configs;
}
