import { useEffect, useRef } from 'react';
import { X } from '@phosphor-icons/react';
import { useModalLayer } from '../../hooks/useModalLayer.ts';
import { cn } from '../../lib/cn.ts';
import { Type } from '../../styles/Type.ts';

export interface CombatRoleEntry {
  name: string;
  iconUrl?: string;
  description?: string;
}

interface CombatRolesModalProps {
  open: boolean;
  resonatorName: string;
  resonatorRoles: CombatRoleEntry[];
  allRoles: CombatRoleEntry[];
  focusedRoleName: string | null;
  onClose: () => void;
}

function RoleRow({
  role,
  highlighted = false,
  muted = false,
}: {
  role: CombatRoleEntry;
  highlighted?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-md border px-3.5 py-2.5',
        highlighted
          ? 'border-amber-500/60 bg-amber-500/10'
          : muted
            ? 'border-zinc-800/80 bg-[#09090b]/70'
            : 'border-zinc-800 bg-[#09090b]'
      )}
    >
      {role.iconUrl ? (
        <img
          src={role.iconUrl}
          alt=""
          width={22}
          height={22}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-none mt-0.5 h-5.5 w-5.5 shrink-0 object-contain"
        />
      ) : null}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div
          className={cn(
            'text-xs font-medium',
            highlighted ? 'text-amber-200' : muted ? 'text-zinc-300' : 'text-zinc-100'
          )}
        >
          {role.name}
        </div>
        {role.description ? (
          <p className="text-[11px] leading-relaxed text-zinc-400">
            {role.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function CombatRolesModal({
  open,
  resonatorName,
  resonatorRoles,
  allRoles,
  focusedRoleName,
  onClose,
}: CombatRolesModalProps) {
  const { zIndex, handleClose } = useModalLayer(open, 'combat-roles', onClose);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [open, focusedRoleName]);

  if (!open) return null;

  const resonatorRoleSet = new Set(
    resonatorRoles.map((r) => r.name.toLowerCase())
  );
  const otherRoles = allRoles.filter(
    (r) => !resonatorRoleSet.has(r.name.toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${resonatorName} Combat Roles`}
      style={{ zIndex }}
      className="fixed inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="woowa-modal-enter relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-[#111114]">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 bg-[#0d0d10] px-5 py-3.5">
          <h2 className={Type.sectionHeading}>Combat Roles</h2>
          <button
            type="button"
            aria-label="Close combat roles"
            onClick={handleClose}
            className="rounded-md border border-zinc-800 bg-[#09090b] p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
          >
            <X size={16} />
          </button>
        </div>

        <div
          ref={contentRef}
          className="space-y-5 overflow-y-auto overscroll-contain p-5"
        >
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className={Type.cardTitle}>{resonatorName} Combat Roles</h3>
              <span className={Type.monoSmall}>{resonatorRoles.length}</span>
            </div>
            <div className="space-y-2">
              {resonatorRoles.map((role) => (
                <RoleRow
                  key={role.name}
                  role={role}
                  highlighted={
                    focusedRoleName !== null &&
                    role.name.toLowerCase() === focusedRoleName.toLowerCase()
                  }
                />
              ))}
            </div>
          </section>

          {otherRoles.length > 0 ? (
            <section className="space-y-2.5 border-t border-zinc-800 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className={Type.cardTitle}>Other Combat Roles</h3>
                <span className={Type.monoSmall}>{otherRoles.length}</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {otherRoles.map((role) => (
                  <RoleRow key={role.name} role={role} muted />
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-zinc-800 bg-[#0d0d10] px-5 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
