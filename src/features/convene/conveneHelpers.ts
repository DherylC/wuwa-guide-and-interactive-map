import type { ConveneBannerRecord, ConvenePoolType } from '../../types/convene.ts';
import type { IconCatalog, Rarity, Resonator, Weapon } from '../../types/game.ts';

export const POOL_LABELS: Record<ConvenePoolType, string> = {
  'featured-resonator': 'Featured Resonator',
  'featured-weapon': 'Featured Weapon',
  'standard-resonator': 'Standard Resonator',
  'standard-weapon': 'Standard Weapon',
};

export function getResonatorSplashUrl(resonator: Resonator | undefined): string {
  if (!resonator) return '';
  const fullBody = resonator.galleryImages?.find(
    (img) => img.label.toLowerCase() === 'full body'
  );
  return fullBody?.url || resonator.portraitUrl || resonator.iconUrl || '';
}

export function getResonatorCardUrl(resonator: Resonator | undefined): string {
  if (!resonator) return '';
  return resonator.iconUrl || resonator.portraitUrl || '';
}

export function getWeaponSplashUrl(weapon: Weapon | undefined): string {
  if (!weapon) return '';
  return weapon.splashUrl || weapon.iconUrl || '';
}

export function getBannerDisplayImage(
  banner: ConveneBannerRecord,
  activeTargetId?: string
): string {
  if (banner.isMultiChoice && activeTargetId && banner.choiceBannerImages?.[activeTargetId]) {
    return banner.choiceBannerImages[activeTargetId];
  }
  return banner.bannerImageUrl;
}

export interface ConveneEntityMeta {
  kind: 'resonator' | 'weapon';
  name: string;
  rarity: Rarity;
  iconUrl: string;
  splashUrl: string;
  typeIconUrl: string;
  attributeIconUrl: string;
  weaponIconUrl: string;
  typeLabel: string;
  isBeta: boolean;
}

export function getEntityMeta(
  kind: 'resonator' | 'weapon',
  id: string,
  resonatorById: Map<string, Resonator>,
  weaponById: Map<string, Weapon>,
  icons: IconCatalog | undefined
): ConveneEntityMeta {
  if (kind === 'resonator') {
    const r = resonatorById.get(id);
    const attributeIconUrl =
      r?.elementIconUrl || (r ? icons?.attributes[r.attribute] ?? '' : '');
    const weaponIconUrl =
      r?.weaponIconUrl || (r ? icons?.weaponTypes[r.weaponType] ?? '' : '');
    return {
      kind: 'resonator',
      name: r?.name ?? id,
      rarity: r?.rarity ?? 4,
      iconUrl: getResonatorCardUrl(r),
      splashUrl: getResonatorSplashUrl(r),
      typeIconUrl: attributeIconUrl,
      attributeIconUrl,
      weaponIconUrl,
      typeLabel: r?.attribute ?? 'Resonator',
      isBeta: Boolean(r?.isBeta),
    };
  }
  const w = weaponById.get(id);
  const weaponIconUrl =
    w?.weaponIconUrl || (w ? icons?.weaponTypes[w.weaponType] ?? '' : '');
  return {
    kind: 'weapon',
    name: w?.name ?? id,
    rarity: w?.rarity ?? 3,
    iconUrl: w?.iconUrl ?? '',
    splashUrl: getWeaponSplashUrl(w),
    typeIconUrl: weaponIconUrl,
    attributeIconUrl: '',
    weaponIconUrl,
    typeLabel: w?.weaponType ?? 'Weapon',
    isBeta: Boolean(w?.isBeta),
  };
}
