import { Fragment } from 'react';
import { cn } from '../../lib/cn.ts';
import { extractUniqueTerms } from '../../lib/termLookup.ts';
import type { Echo, Weapon } from '../../types/game.ts';
import { useTermModal } from './TermModalContext.tsx';

interface FormattedGameTextProps {
  text: string;
  className?: string;
  /** Optional skill/kit-local definitions keyed by lowercase term name */
  localDefinitions?: Record<string, string>;
}

const ATTR_TEXT_COLORS: Record<string, string> = {
  aero: 'text-emerald-300',
  electro: 'text-purple-300',
  fusion: 'text-orange-300',
  glacio: 'text-sky-300',
  havoc: 'text-fuchsia-300',
  spectro: 'text-yellow-300',
  physical: 'text-zinc-100',
};

const INLINE_TOKEN_REGEX =
  /(\{\{[^}]+\}\}|\*\*[^*]+\*\*|(?:[+-]?\d+(?:\.\d+)?%?\s+)?\b(?:Aero|Electro|Fusion|Glacio|Havoc|Spectro|Physical)\s+(?:DMG(?:\s+Bonus)?|Frazzle|Erosion|Chafe|Flare|Burst|Bane|Resistance|RES)\b|\b(?:Basic Attack|Heavy Attack|Resonance Skill|Resonance Liberation|Intro Skill|Outro Skill|Tune Break|Tune Rupture|Coordinated Attack)\s+DMG(?:\s+Bonus)?\b|[+-]?\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?s\b|\b\d+(?:\.\d+)?\b)/gi;

function stripModifiableBrackets(raw: string): string {
  return raw.replace(/\[([+-]?\d+(?:\.\d+)?%?s?)\]/g, '$1');
}

function getAttributeClass(tokenLower: string): string | null {
  for (const [key, cls] of Object.entries(ATTR_TEXT_COLORS)) {
    if (tokenLower.includes(key)) return cls;
  }
  return null;
}

export function formatWeaponPassive(weapon: Weapon, rank: number): string {
  const values = weapon.refinementValues[rank - 1];
  if (!values || values.length === 0) {
    return stripModifiableBrackets(weapon.passiveDescription);
  }
  let text = weapon.passiveDescription;
  for (const val of values) {
    if (!val) continue;
    const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const slashGroup = new RegExp(`(?:[^\\s/]+\\/){1,4}${escaped}(?:\\/[^\\s.,;)]+)*`, 'g');
    if (slashGroup.test(text)) {
      text = text.replace(slashGroup, val);
    }
  }
  return stripModifiableBrackets(text);
}

export function formatEchoSkill(echo: Echo, rarity: 2 | 3 | 4 | 5): string {
  if (!echo.skillTemplate || !echo.skillRarityValues || echo.skillRarityValues.length === 0) {
    return stripModifiableBrackets(echo.skillDescription);
  }
  const row =
    echo.skillRarityValues[Math.min(rarity - 1, echo.skillRarityValues.length - 1)] ??
    echo.skillRarityValues[echo.skillRarityValues.length - 1];
  let out = echo.skillTemplate;
  row.forEach((val, idx) => {
    out = out.replaceAll(`{${idx}}`, val);
  });
  return stripModifiableBrackets(out);
}

function mergeTermLists(primary: string[], secondary: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...primary, ...secondary]) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item.trim());
  }
  return merged;
}

const NUMERIC_TOKEN_REGEX = /^[+-]?\d+(?:\.\d+)?%?s?$/i;

function renderBoldToken(
  raw: string,
  key: number,
  colorClass: string,
  sectionTerms: string[],
  onOpenTerm: (term: string, relatedTerms: string[]) => void,
  canOpenTerm: (term: string) => boolean
) {
  const isNumeric = NUMERIC_TOKEN_REGEX.test(raw.trim());
  if (!isNumeric && canOpenTerm(raw)) {
    return (
      <button
        key={key}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenTerm(raw, sectionTerms);
        }}
        className={cn(
          'inline cursor-pointer rounded-xs font-semibold tabular-nums underline-offset-2 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400',
          colorClass
        )}
      >
        {raw}
      </button>
    );
  }
  return (
    <strong key={key} className={cn('font-semibold tabular-nums', colorClass)}>
      {raw}
    </strong>
  );
}

function renderInlineFormatted(
  line: string,
  sectionTerms: string[],
  onOpenTerm: (term: string, relatedTerms: string[]) => void,
  canOpenTerm: (term: string) => boolean
) {
  const parts = line.split(INLINE_TOKEN_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 0) {
      return <Fragment key={idx}>{part}</Fragment>;
    }
    if (part.startsWith('{{') && part.endsWith('}}')) {
      const inner = part.slice(2, -2);
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenTerm(inner, sectionTerms);
          }}
          className="cursor-pointer font-medium text-sky-400 underline decoration-sky-400/60 decoration-dotted underline-offset-4 transition-colors hover:text-sky-300 hover:decoration-sky-300 focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          {inner}
        </button>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      const attrClass = getAttributeClass(inner.toLowerCase());
      return renderBoldToken(
        inner,
        idx,
        attrClass ?? 'text-amber-300',
        sectionTerms,
        onOpenTerm,
        canOpenTerm
      );
    }
    const lower = part.toLowerCase();
    const attrClass = getAttributeClass(lower);
    if (attrClass) {
      return renderBoldToken(part, idx, attrClass, sectionTerms, onOpenTerm, canOpenTerm);
    }
    if (lower.includes('dmg')) {
      return renderBoldToken(
        part,
        idx,
        'text-amber-200',
        sectionTerms,
        onOpenTerm,
        canOpenTerm
      );
    }
    return renderBoldToken(part, idx, 'text-zinc-100', sectionTerms, onOpenTerm, canOpenTerm);
  });
}

export function FormattedGameText({
  text,
  className,
  localDefinitions,
}: FormattedGameTextProps) {
  const { openTermModal, hasGlossaryTerm } = useTermModal();
  const cleaned = stripModifiableBrackets(text);
  const allTextTerms = extractUniqueTerms(cleaned);
  const hasHeadings = /(?:^|\n)###\s+/.test(cleaned);

  const handleOpenTerm = (term: string, sectionTerms: string[]) => {
    openTermModal({
      term,
      relatedTerms: mergeTermLists(sectionTerms, allTextTerms),
      localDefinitions,
    });
  };

  const canOpenTerm = (raw: string) => {
    const key = raw.trim().toLowerCase();
    if (localDefinitions && key && localDefinitions[key]) return true;
    return hasGlossaryTerm(raw);
  };

  if (!hasHeadings) {
    const paragraphs = cleaned.split(/\n{2,}/);
    if (paragraphs.length <= 1) {
      return (
        <span className={cn('whitespace-pre-line break-words', className)}>
          {renderInlineFormatted(cleaned, allTextTerms, handleOpenTerm, canOpenTerm)}
        </span>
      );
    }

    return (
      <span className={cn('whitespace-pre-line break-words', className)}>
        {paragraphs.map((para, pIdx) => {
          const paraTerms = extractUniqueTerms(para);
          return (
            <Fragment key={pIdx}>
              {pIdx > 0 ? '\n\n' : null}
              {renderInlineFormatted(para, paraTerms, handleOpenTerm, canOpenTerm)}
            </Fragment>
          );
        })}
      </span>
    );
  }

  const lines = cleaned.split('\n');
  const sectionTermsByLine: string[][] = [];
  let sectionStart = 0;
  for (let i = 0; i <= lines.length; i += 1) {
    if (i === lines.length || (i > sectionStart && lines[i].startsWith('### '))) {
      const sectionTerms = extractUniqueTerms(lines.slice(sectionStart, i).join('\n'));
      for (let j = sectionStart; j < i; j += 1) {
        sectionTermsByLine[j] = sectionTerms;
      }
      sectionStart = i;
    }
  }

  // Block-level spans keep the output valid inside the <p> wrappers used by callers.
  return (
    <span className={cn('block space-y-1.5 break-words', className)}>
      {lines.map((line, i) => {
        if (line.startsWith('### ')) {
          return (
            <span
              key={i}
              role="heading"
              aria-level={4}
              className="block pt-3 font-display text-lg font-semibold tracking-tight text-zinc-50 first:pt-0 sm:text-xl"
            >
              {line.slice(4)}
            </span>
          );
        }
        if (!line.trim()) {
          return <span key={i} className="block h-1" />;
        }
        return (
          <span key={i} className="block leading-relaxed">
            {renderInlineFormatted(
              line,
              sectionTermsByLine[i] ?? allTextTerms,
              handleOpenTerm,
              canOpenTerm
            )}
          </span>
        );
      })}
    </span>
  );
}
