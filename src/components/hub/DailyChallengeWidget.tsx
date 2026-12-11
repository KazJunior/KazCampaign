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
          className="relative overflow-hidden rounded-2xl border border-[#D4AD65]/30 bg-gradient-to-b from-[#1A1F30]/95 to-[#121622]/95 p-5 shadow-xl shadow-black/35 flex flex-col justify-between flex-1"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#D4AD65]/[0.12] blur-2xl" />
          <div className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#D4AD65]/60 to-transparent" />

          <div className="relative z-10 space-y-3.5">
            {/* Header Badges */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E5C27E]">
                <Calendar size={13} className="text-[#D4AD65]" />
                <span>Desafio Diário</span>
              </span>

              {isDailyCompletedToday ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                  <CheckCircle2 size={11} /> Concluído Hoje
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4AD65]/15 text-[#F3D58D] border border-[#D4AD65]/35">
                  <Sparkles size={11} /> Disponível
                </span>
              )}
            </div>

            {/* Title & Date */}
            <div>
              <h3 className="text-lg font-black tracking-tight text-white">
                Fase Diária Aleatória
              </h3>
              <p className="text-xs text-[#8E98B0] capitalize mt-0.5">{formattedDate}</p>
            </div>

            {/* Metrics: Timer & Reward */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#0B0E16]/85 border border-white/[0.07] px-3 py-2.5">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#7D87A0]">
                  <Clock size={11} /> Reset em
                </div>
                <div className="mt-1 text-xs font-mono font-bold text-[#E5E8F0] tabular-nums">
                  {countdownFormatted}
                </div>
              </div>

              <div className="rounded-xl bg-[#D4AD65]/[0.08] border border-[#D4AD65]/25 px-3 py-2.5">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#D4AD65]/90">
                  <Coins size={11} /> Recompensa
                </div>
                <div className="mt-1 text-xs font-black text-[#F5C563] tabular-nums">
                  +20k Ouro & 1 Ovo
                </div>
              </div>
            </div>

            <p className="text-xs text-[#9EA8BE] leading-relaxed">
              Equipe, habilidades e chefes sorteados a cada 24h. Jogue quantas vezes quiser até vencer.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenDailyDungeon}
            className={`relative z-10 mt-4 w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${
              isDailyCompletedToday
                ? 'bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.12] text-[#E5E8F0]'
                : 'bg-[#D4AD65]/15 hover:bg-[#D4AD65]/25 border border-[#D4AD65]/55 hover:border-[#E5C27E] text-[#F7E3B5] shadow-lg shadow-[#D4AD65]/10'
            }`}
          >
            <Swords size={15} />
            <span>{isDailyCompletedToday ? 'Ver Desafio Diário' : 'Jogar Fase Diária'}</span>
          </button>
        </section>
      )}

      {/* Compact Latest Version Mini-Banner */}
      {latestChangelog && onOpenChangelog && (
        <section
          aria-label="Resumo de Novidades"
          className="rounded-2xl border border-white/[0.08] bg-[#131723]/90 hover:border-[#D4AD65]/35 p-4 transition-all duration-200 flex flex-col justify-between gap-3"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#D4AD65]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9EA8BE]">
                  Última Atualização
                </span>
              </div>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {latestVersion}
              </span>
            </div>

            <h4 className="text-xs font-bold text-[#F3F4F8] leading-snug line-clamp-2">
              {latestChangelog.title}
            </h4>
            <p className="text-[11px] text-[#8E98B0] line-clamp-1">
              {latestChangelog.tag} • {latestChangelog.date}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenChangelog}
            className="self-start inline-flex items-center gap-1 text-xs font-bold text-[#D4AD65] hover:text-[#F3D58D] transition-colors cursor-pointer group"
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

