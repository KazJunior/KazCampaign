import React from 'react';
import type { ChangelogEntry } from '../../data/changelog';
import {
  Calendar,
  Clock,
  Coins,
  Swords,
  CheckCircle2,
  Sparkles,
  ChevronRight,
} from 'lucide-react';

interface DailyChallengeWidgetProps {
  formattedDate: string;
  countdownFormatted: string;
  isDailyCompletedToday: boolean;
  onOpenDailyDungeon?: () => void;
  latestChangelog?: ChangelogEntry;
  latestVersion: string;
  onOpenChangelog?: () => void;
}

export const DailyChallengeWidget: React.FC<DailyChallengeWidgetProps> = ({
  formattedDate,
  countdownFormatted,
  isDailyCompletedToday,
  onOpenDailyDungeon,
  latestChangelog,
  latestVersion,
  onOpenChangelog,
}) => {
  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Daily Challenge Card */}
      {onOpenDailyDungeon && (
        <section
          aria-label="Desafio Diário"
          className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#261C3C]/95 via-[#1B1931]/95 to-[#121626]/95 p-5 shadow-xl shadow-black/40 flex flex-col justify-between flex-1"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-amber-500/[0.20] blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-fuchsia-500/[0.15] blur-3xl" />
          <div className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-fuchsia-400/70 via-amber-400/80 to-orange-400/75" />

          <div className="relative z-10 space-y-3.5">
            {/* Header Badges */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-300">
                <Calendar size={13} className="text-orange-300" />
                <span>Desafio Diário</span>
              </span>

              {isDailyCompletedToday ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/45 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                  <CheckCircle2 size={11} /> Concluído Hoje
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-200 border border-amber-400/45 shadow-[0_0_12px_rgba(245,158,11,0.2)]">
                  <Sparkles size={11} /> Disponível
                </span>
              )}
            </div>

            {/* Title & Date */}
            <div>
              <h3 className="text-lg font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-orange-200 bg-clip-text text-transparent">
                Fase Diária Aleatória
              </h3>
              <p className="text-xs text-violet-200/75 capitalize mt-0.5">{formattedDate}</p>
            </div>

            {/* Metrics: Timer & Reward */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-cyan-500/[0.08] border border-cyan-400/25 px-3 py-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300/90">
                  <Clock size={11} /> Reset em
                </div>
                <div className="mt-1 text-xs font-mono font-bold text-cyan-100 tabular-nums">
                  {countdownFormatted}
                </div>
              </div>

              <div className="rounded-xl bg-gradient-to-br from-amber-500/[0.16] to-orange-500/[0.12] border border-amber-400/35 px-3 py-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <Coins size={11} /> Recompensa
                </div>
                <div className="mt-1 text-[11px] font-black text-amber-200 tabular-nums leading-tight">
                  +20k Ouro • 1 Ovo
                </div>
                <div className="mt-0.5 text-[10px] font-extrabold bg-gradient-to-r from-rose-300 via-amber-200 to-cyan-300 bg-clip-text text-transparent">
                  +5 Moedas Arco-Íris
                </div>
              </div>
            </div>

            <p className="text-xs text-[#B6BFD8] leading-relaxed">
              Equipe, habilidades e chefes sorteados a cada 24h. Jogue quantas vezes quiser até vencer.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenDailyDungeon}
            className={`relative z-10 mt-4 w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${
              isDailyCompletedToday
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-100'
                : 'bg-gradient-to-r from-amber-500/25 via-orange-500/25 to-fuchsia-500/20 hover:from-amber-400/35 hover:to-fuchsia-500/30 border border-amber-400/60 hover:border-amber-300 text-amber-100 shadow-lg shadow-amber-500/15'
            }`}
          >
            <Swords size={15} className={isDailyCompletedToday ? 'text-emerald-300' : 'text-amber-300'} />
            <span>{isDailyCompletedToday ? 'Ver Desafio Diário' : 'Jogar Fase Diária'}</span>
          </button>
        </section>
      )}

      {/* Compact Latest Version Mini-Banner */}
      {latestChangelog && onOpenChangelog && (
        <section
          aria-label="Resumo de Novidades"
          className="relative overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-[#122229]/90 via-[#131929]/90 to-[#141628]/90 hover:border-emerald-400/50 p-4 transition-all duration-200 flex flex-col justify-between gap-3"
        >
          <div className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-emerald-400/70 via-cyan-400/65 to-violet-400/60" />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-emerald-300" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-200/90">
                  Última Atualização
                </span>
              </div>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
                {latestVersion}
              </span>
            </div>

            <h4 className="text-xs font-bold text-white leading-snug line-clamp-2">
              {latestChangelog.title}
            </h4>
            <p className="text-[11px] text-cyan-200/70 line-clamp-1">
              {latestChangelog.tag} • {latestChangelog.date}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenChangelog}
            className="self-start inline-flex items-center gap-1 text-xs font-bold text-emerald-300 hover:text-cyan-200 transition-colors cursor-pointer group"
          >
            <span>Ver novidades</span>
            <ChevronRight
              size={14}
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </button>
        </section>
      )}
    </div>
  );
};

