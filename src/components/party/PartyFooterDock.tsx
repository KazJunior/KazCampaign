import React from 'react';
import { CLASS_DEFINITIONS } from '../../data/units';
import { getLineageById, DEFAULT_CLASS_LINEAGES } from '../../data/lineages';
import { ClassLineageAvatar } from '../ClassLineageAvatar';
import { getClassIcon } from './classIcons';
import { Play, Shield, X, Lock, RefreshCw } from 'lucide-react';

interface PartyFooterDockProps {
  selected: string[];
  partyLineages: Record<string, string>;
  isAdventureActive: boolean;
  isComplete: boolean;
  onRemoveHero: (classKey: string) => void;
  onOpenLineageModal: (classKey: string) => void;
  onConfirmParty: () => void;
  onClose?: () => void;
}

export const PartyFooterDock: React.FC<PartyFooterDockProps> = ({
  selected,
  partyLineages,
  isAdventureActive,
  isComplete,
  onRemoveHero,
  onOpenLineageModal,
  onConfirmParty,
  onClose,
}) => {
  return (
    <footer className="shrink-0 bg-[#0B0E16]/92 backdrop-blur-md border-t border-white/[0.09] px-3 sm:px-6 py-3 sm:py-3.5 z-10">
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        {/* Left / Center: 4 Selected Party Slots */}
        <div className="flex-1 min-w-0">
          {/* Desktop & Tablet (sm+): 4 Compact Interactive Hero Slots */}
          <div className="hidden sm:grid sm:grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((slotIdx) => {
              const cKey = selected[slotIdx];
              if (!cKey || !CLASS_DEFINITIONS[cKey]) {
                return (
                  <div
                    key={slotIdx}
                    className="h-[54px] px-3 rounded-xl border border-dashed border-white/[0.12] bg-white/[0.02] flex items-center justify-center text-[11px] font-semibold text-[#6B7690]"
                  >
                    + Vaga #{slotIdx + 1}
                  </div>
                );
              }

              const cDef = CLASS_DEFINITIONS[cKey];
              const linId = partyLineages[cKey] || DEFAULT_CLASS_LINEAGES[cKey] || 'humano';
              const lineage = getLineageById(linId);

              return (
                <div
                  key={cKey}
                  className="h-[54px] px-2.5 rounded-xl bg-[#141926]/95 border border-white/[0.10] hover:border-[#D4AD65]/40 flex items-center justify-between gap-2 transition-colors min-w-0"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="pl-0.5 shrink-0">
                      <ClassLineageAvatar
                        lineageId={linId}
                        classColor={cDef.color}
                        size="sm"
                      >
                        {getClassIcon(cDef.avatarKey, 15)}
                      </ClassLineageAvatar>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate leading-tight">
                        {cDef.name}
                      </div>
                      <button
                        type="button"
                        disabled={isAdventureActive}
                        onClick={() => onOpenLineageModal(cKey)}
                        className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold truncate max-w-full transition-colors ${
                          isAdventureActive
                            ? 'text-[#8E98B0] cursor-not-allowed'
                            : 'hover:underline cursor-pointer'
                        }`}
                        style={{ color: isAdventureActive ? undefined : lineage.color }}
                        title={
                          isAdventureActive
                            ? `Linhagem ${lineage.name} travada na aventura`
                            : `Trocar linhagem de ${cDef.name} (${lineage.name})`
                        }
                      >
                        {isAdventureActive ? (
                          <Lock size={9} className="shrink-0" />
                        ) : (
                          <RefreshCw size={9} className="shrink-0 opacity-80" />
                        )}
                        <span className="truncate">{lineage.name}</span>
                      </button>
                    </div>
                  </div>

                  {!isAdventureActive && (
                    <button
                      type="button"
                      onClick={() => onRemoveHero(cKey)}
                      className="p-1 rounded-lg text-[#7D87A0] hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
                      title={`Remover ${cDef.name} da equipe`}
                      aria-label={`Remover ${cDef.name}`}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile (< sm): Compact Avatar Strip + Counter */}
          <div className="flex sm:hidden items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {[0, 1, 2, 3].map((slotIdx) => {
                const cKey = selected[slotIdx];
                if (!cKey || !CLASS_DEFINITIONS[cKey]) {
                  return (
                    <div
                      key={slotIdx}
                      className="w-9 h-9 rounded-lg border border-dashed border-white/[0.14] bg-white/[0.02] flex items-center justify-center text-[10px] font-bold text-[#6B7690]"
                    >
                      {slotIdx + 1}
                    </div>
                  );
                }

                const cDef = CLASS_DEFINITIONS[cKey];
                const linId = partyLineages[cKey] || DEFAULT_CLASS_LINEAGES[cKey] || 'humano';

                return (
                  <button
                    key={cKey}
                    type="button"
                    onClick={() => {
                      if (!isAdventureActive) onOpenLineageModal(cKey);
                    }}
                    className="relative shrink-0 cursor-pointer"
                    title={`${cDef.name} — toque para trocar linhagem`}
                  >
                    <ClassLineageAvatar
                      lineageId={linId}
                      classColor={cDef.color}
                      size="sm"
                    >
                      {getClassIcon(cDef.avatarKey, 15)}
                    </ClassLineageAvatar>
                    {!isAdventureActive && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveHero(cKey);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            onRemoveHero(cKey);
                          }
                        }}
                        className="absolute -top-1.5 -right-1.5 z-30 w-4 h-4 rounded-full bg-[#141926] border border-white/25 text-[#CBD5E1] flex items-center justify-center"
                        aria-label={`Remover ${cDef.name}`}
                      >
                        <X size={9} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border tabular-nums shrink-0 ${
                isComplete
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-[#D4AD65]/15 border-[#D4AD65]/35 text-[#F0B44D]'
              }`}
            >
              {selected.length}/4 Heróis
            </span>
          </div>
        </div>

        {/* Right: Counter + Back + Primary Confirm CTA */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border tabular-nums shrink-0 ${
              isComplete
                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                : 'bg-[#D4AD65]/12 border-[#D4AD65]/35 text-[#F0B44D]'
            }`}
          >
            <Shield size={13} />
            <span>{selected.length}/4 Heróis</span>
          </span>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 sm:px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider bg-white/[0.04] hover:bg-white/[0.09] text-[#B5BFD4] hover:text-white border border-white/[0.09] transition-all duration-200 cursor-pointer shrink-0"
            >
              Voltar ao Menu
            </button>
          )}

          <button
            type="button"
            disabled={!isComplete}
            onClick={onConfirmParty}
            className={`flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-all duration-200 shrink-0 ${
              isComplete
                ? 'bg-gradient-to-r from-[#E9C982] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] shadow-[0_10px_26px_-6px_rgba(212,173,101,0.48)] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                : 'bg-white/[0.04] text-[#6B7690] border border-white/[0.08] cursor-not-allowed'
            }`}
          >
            <Play size={14} fill="currentColor" />
            <span>
              {isAdventureActive ? 'Voltar à Aventura' : 'Confirmar Equipe & Jogar'}
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
};

