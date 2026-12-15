import { Fragment } from 'react';
import { FormattedGameText } from '../../components/ui/FormattedGameText.tsx';
import type { ResonatorComboInput } from '../../types/game.ts';

interface ComboInputInlineProps {
  combo: ResonatorComboInput;
  localDefinitions?: Record<string, string>;
}

type ComboKeyIcon = ResonatorComboInput['keyIcons'][number];

type Segment =
  | { type: 'text'; value: string }
  | { type: 'key'; key: ComboKeyIcon }
  | { type: 'plus' };

function pickKeyForContext(
  beforeText: string,
  keyIcons: ComboKeyIcon[],
  slotIndex: number
): ComboKeyIcon | undefined {
  if (keyIcons.length === 0) return undefined;
  if (keyIcons.length === 1) return keyIcons[0];

  const recent = beforeText.slice(-48).toLowerCase();
  const findByName = (names: string[]) =>
    keyIcons.find((k) => names.includes(k.keyName.toLowerCase()));

  if (/\b(?:resonance\s+skill|skill)\b/.test(recent)) {
    const k = findByName(['e']);
    if (k) return k;
  }
  if (/\b(?:resonance\s+liberation|liberation)\b/.test(recent)) {
    const k = findByName(['r']);
    if (k) return k;
  }
  if (/\b(?:dodge|dash|sprint)\b/.test(recent)) {
    const k = findByName(['leftshift', 'rightmousebutton']);
    if (k) return k;
  }
  if (/\b(?:heavy|basic|normal|plunging|mid-air|aerial)\b/.test(recent)) {
    const k = findByName(['leftmousebutton']);
    if (k) return k;
  }

  return keyIcons[slotIndex % keyIcons.length];
}

function normalizeComboLine(rawLine: string, keyIcons: ComboKeyIcon[]): Segment[] {
  // Fast path if explicit [[key:NAME]] tokens are already present (from updated sync script)
  if (/\[\[key:[^\]]+\]\]/i.test(rawLine)) {
    const segments: Segment[] = [];
    const tokenRegex = /(\[\[key:([^\]]+)\]\]|\s+\+\s+)/gi;
    let lastIdx = 0;
    let match: RegExpExecArray | null = tokenRegex.exec(rawLine);
    while (match !== null) {
      if (match.index > lastIdx) {
        segments.push({ type: 'text', value: rawLine.slice(lastIdx, match.index) });
      }
      if (match[2]) {
        const wanted = match[2].trim().toLowerCase();
        const found =
          keyIcons.find((k) => k.keyName.toLowerCase() === wanted) ?? keyIcons[0];
        if (found) {
          segments.push({ type: 'key', key: found });
        }
      } else {
        segments.push({ type: 'plus' });
      }
      lastIdx = match.index + match[0].length;
      match = tokenRegex.exec(rawLine);
    }
    if (lastIdx < rawLine.length) {
      segments.push({ type: 'text', value: rawLine.slice(lastIdx) });
    }
    return segments;
  }

  let working = rawLine;

  // 1. Expand collapsed plus runs (++, +++, ++++) into [[KEY]] / [[PLUS]] sequences
  working = working.replace(
    /(\b(?:press|hold|tap|release|use)\b\s*)?(\+{2,})/gi,
    (_full, verbPrefix: string | undefined, pluses: string, offset: number) => {
      const n = pluses.length;
      if (verbPrefix) {
        return `${verbPrefix.trimEnd()} [[KEY]]${' [[PLUS]] [[KEY]]'.repeat(n)}`;
      }
      const prevChar = offset > 0 ? working[offset - 1] : '';
      const startsWithWord = /[a-z0-9]/i.test(prevChar);
      if (startsWithWord) {
        return ' [[PLUS]] [[KEY]]'.repeat(n);
      }
      return `[[KEY]]${' [[PLUS]] [[KEY]]'.repeat(n)}`;
    }
  );

  // 2. Replace action verbs immediately followed by `+` (e.g. `press + press`)
  working = working.replace(
    /\b(press|hold|tap|release|use)\s*\+/gi,
    '$1 [[KEY]] [[PLUS]]'
  );

  // 3. Replace remaining standalone `+` separators (excluding numeric `+10%`)
  working = working.replace(/(?!\+\d)\+/g, ' [[PLUS]] ');

  // 4. Replace double/triple spaces left by stripped inline key icons (e.g. `Hold  and`, `use .`)
  working = working.replace(/([ \t]{2,})([.,;:!?])?/g, (_m, _spaces: string, punct?: string) =>
    punct ? ` [[KEY]]${punct}` : ' [[KEY]] '
  );

  // 5. Fill missing key operands adjacent to [[PLUS]]
  working = working.replace(
    /(^|[\s:;,(/]|(?:\[\[PLUS\]\]\s*))\[\[PLUS\]\]/g,
    (m, prefix: string) => {
      if (/\[\[KEY\]\]\s*$/i.test(prefix)) return m;
      return `${prefix}[[KEY]] [[PLUS]]`;
    }
  );
  working = working.replace(
    /\[\[PLUS\]\](\s*(?:$|[.,;:)/]|\[\[PLUS\]\]))/g,
    (_m, suffix: string) => `[[PLUS]] [[KEY]]${suffix}`
  );

  // 6. Catch trailing verb at end of line (e.g. `When Forte Gauge is above 30, tap`)
  working = working.replace(
    /\b(hold|tap|press|release|use)\s*([.,;!?])?$/i,
    (_m, verb: string, punct?: string) => `${verb} [[KEY]]${punct ?? ''}`
  );

  // 7. Catch trailing colon only (e.g. `Form Switch:`)
  if (!working.includes('[[KEY]]') && /:\s*$/.test(working) && keyIcons.length > 0) {
    const chain = keyIcons.map(() => '[[KEY]]').join(' [[PLUS]] ');
    working = `${working.trimEnd()} ${chain}`;
  }

  // Collapse extra spaces while keeping single clean spaces around markers
  working = working
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();

  // Convert working string with [[KEY]] and [[PLUS]] markers into structured segments
  const segments: Segment[] = [];
  const markerRegex = /(\[\[KEY\]\]|\[\[PLUS\]\])/g;
  let lastIdx = 0;
  let slotIdx = 0;
  let match: RegExpExecArray | null = markerRegex.exec(working);

  while (match !== null) {
    if (match.index > lastIdx) {
      const textChunk = working.slice(lastIdx, match.index);
      if (textChunk) {
        segments.push({ type: 'text', value: textChunk });
      }
    }
    if (match[1] === '[[KEY]]') {
      const picked = pickKeyForContext(working.slice(0, match.index), keyIcons, slotIdx);
      slotIdx += 1;
      if (picked) {
        segments.push({ type: 'key', key: picked });
      }
    } else {
      segments.push({ type: 'plus' });
    }
    lastIdx = match.index + match[0].length;
    match = markerRegex.exec(working);
  }

  if (lastIdx < working.length) {
    const tail = working.slice(lastIdx);
    if (tail) {
      segments.push({ type: 'text', value: tail });
    }
  }

  return segments;
}

export function ComboInputInline({ combo, localDefinitions }: ComboInputInlineProps) {
  const lines = combo.description ? combo.description.split('\n') : [''];
  const parsedLines = lines.map((line) => normalizeComboLine(line, combo.keyIcons));
  const hasAnyInlineKey = parsedLines.some((segs) => segs.some((s) => s.type === 'key'));

  return (
    <div className="space-y-1 text-xs leading-relaxed text-zinc-300">
      {parsedLines.map((segments, lineIdx) => {
        const isLastLine = lineIdx === parsedLines.length - 1;
        return (
          <p key={lineIdx} className="leading-relaxed">
            {segments.map((seg, sIdx) => {
              if (seg.type === 'key') {
                return seg.key.iconUrl ? (
                  <img
                    key={sIdx}
                    src={seg.key.iconUrl}
                    alt={seg.key.keyName}
                    title={seg.key.keyName}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="mx-0.5 inline-block h-4.5 w-auto align-middle object-contain"
                  />
                ) : (
                  <kbd
                    key={sIdx}
                    className="mx-0.5 inline-flex items-center rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 align-middle font-mono text-[10px] text-zinc-200"
                  >
                    {seg.key.keyName}
                  </kbd>
                );
              }
              if (seg.type === 'plus') {
                return (
                  <span
                    key={sIdx}
                    className="mx-0.5 inline-block align-middle font-mono text-xs font-semibold text-amber-300/90"
                  >
                    +
                  </span>
                );
              }
              return (
                <FormattedGameText
                  key={sIdx}
                  text={seg.value}
                  localDefinitions={localDefinitions}
                />
              );
            })}
            {isLastLine && !hasAnyInlineKey && combo.keyIcons.length > 0 ? (
              <span className="ml-1.5 inline-flex flex-wrap items-center gap-1 align-middle">
                {combo.keyIcons.map((k, kIdx) => (
                  <Fragment key={`${k.keyName}-${kIdx}`}>
                    {kIdx > 0 ? (
                      <span className="font-mono text-xs font-semibold text-amber-300/90">
                        +
                      </span>
                    ) : null}
                    {k.iconUrl ? (
                      <img
                        src={k.iconUrl}
                        alt={k.keyName}
                        title={k.keyName}
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className="inline-block h-4.5 w-auto align-middle object-contain"
                      />
                    ) : (
                      <kbd className="inline-flex items-center rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
                        {k.keyName}
                      </kbd>
                    )}
                  </Fragment>
                ))}
              </span>
            ) : null}
          </p>
        );
      })}
    </div>
  );
}
