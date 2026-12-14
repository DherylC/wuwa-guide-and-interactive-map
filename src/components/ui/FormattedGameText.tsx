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
  fusion: 'text-rose-300',
  glacio: 'text-sky-300',
  havoc: 'text-fuchsia-300',
  spectro: 'text-amber-300',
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

function renderInlineFormatted(
  line: string,
  sectionTerms: string[],
  onOpenTerm: (term: string, relatedTerms: string[]) => void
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
      return (
        <strong
          key={idx}
          className={cn('font-semibold tabular-nums', attrClass ?? 'text-amber-300')}
        >
          {inner}
        </strong>
      );
    }
    const lower = part.toLowerCase();
    const attrClass = getAttributeClass(lower);
    if (attrClass) {
      return (
        <strong key={idx} className={cn('font-semibold tabular-nums', attrClass)}>
          {part}
        </strong>
      );
    }
    if (lower.includes('dmg')) {
      return (
        <strong key={idx} className="font-semibold text-amber-200 tabular-nums">
          {part}
        </strong>
      );
    }
    return (
      <strong key={idx} className="font-semibold text-zinc-100 tabular-nums">
        {part}
      </strong>
    );
  });
}

export function FormattedGameText({
  text,
  className,
  localDefinitions,
}: FormattedGameTextProps) {
  const { openTermModal } = useTermModal();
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

  if (!hasHeadings) {
    const paragraphs = cleaned.split(/\n{2,}/);
    if (paragraphs.length <= 1) {
      return (
        <span className={cn('whitespace-pre-line', className)}>
          {renderInlineFormatted(cleaned, allTextTerms, handleOpenTerm)}
        </span>
      );
    }

    return (
      <span className={cn('whitespace-pre-line', className)}>
        {paragraphs.map((para, pIdx) => {
          const paraTerms = extractUniqueTerms(para);
          return (
            <Fragment key={pIdx}>
              {pIdx > 0 ? '\n\n' : null}
              {renderInlineFormatted(para, paraTerms, handleOpenTerm)}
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

  return (
    <div className={cn('space-y-1.5', className)}>
      {lines.map((line, i) => {
        if (line.startsWith('### ')) {
          return (
            <h4
              key={i}
              className="pt-3 font-display text-lg font-semibold tracking-tight text-zinc-50 first:pt-0 sm:text-xl"
            >
              {line.slice(4)}
            </h4>
          );
        }
        if (!line.trim()) {
          return <div key={i} className="h-1" />;
        }
        return (
          <p key={i} className="leading-relaxed">
            {renderInlineFormatted(line, sectionTermsByLine[i] ?? allTextTerms, handleOpenTerm)}
          </p>
        );
      })}
    </div>
  );
}
