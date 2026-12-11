import React from 'react';
import { Volume2, VolumeX, Settings, RefreshCw, X, LogOut, ShieldAlert, User as UserIcon } from 'lucide-react';
import type { AudioSettings } from '../types/game';
import type { AuthUser } from '../utils/api';

interface SettingsModalProps {
  settings: AudioSettings;
  onUpdateSettings: (newSettings: Partial<AudioSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
  authUser?: AuthUser | null;
  onLogout?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
  authUser,
  onLogout,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#141824] border border-white/[0.10] rounded-2xl p-5 sm:p-6 max-w-md w-full shadow-2xl shadow-black/60 text-[#F3F4F8] select-none max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5 mb-5">
          <div className="flex items-center gap-2.5 text-[#E5C27E]">
            <div className="w-8 h-8 rounded-lg bg-[#D4AD65]/15 border border-[#D4AD65]/30 flex items-center justify-center">
              <Settings size={17} />
            </div>
            <div>
              <h2 className="font-black text-sm uppercase tracking-[0.08em] text-white">
                Configurações
              </h2>
              <p className="text-[11px] text-[#8E98B0]">Áudio, conta e dados locais</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#8E98B0] hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
            aria-label="Fechar configurações"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Account Summary (when provided) */}
          {authUser && (
            <div className="flex items-center justify-between gap-3 bg-[#0C0F17] p-3.5 rounded-xl border border-white/[0.07]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#4C8DFF]/15 border border-[#4C8DFF]/30 flex items-center justify-center text-[#77A8FF] shrink-0">
                  <UserIcon size={15} />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{authUser.username}</div>
                  <div className="text-[10px] text-[#8E98B0]">
                    {authUser.id === 0 ? 'Sessão Offline (Local)' : 'Conta Sincronizada'}
                  </div>
                </div>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.10] border border-white/[0.10] text-[#D7DCE8] hover:text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <LogOut size={13} />
                  <span>Sair</span>
                </button>
              )}
            </div>
          )}

          {/* Audio Controls */}
          <div className="space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7D87A0]">
              Áudio
            </div>
            <div className="flex items-center justify-between bg-[#0C0F17] p-3.5 rounded-xl border border-white/[0.07]">
              <span className="font-bold flex items-center gap-2 text-[#E5E8F0]">
                {settings.muted ? (
                  <VolumeX size={17} className="text-rose-400" />
                ) : (
                  <Volume2 size={17} className="text-emerald-400" />
                )}
                Sons e Efeitos Sonoros
              </span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                className={`px-3 py-1.5 rounded-lg font-bold uppercase text-[11px] transition-colors cursor-pointer ${
                  settings.muted
                    ? 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                }`}
              >
                {settings.muted ? 'Mudo' : 'Ativo'}
              </button>
            </div>

            <div className="bg-[#0C0F17] p-3.5 rounded-xl border border-white/[0.07] space-y-2.5">
              <div className="flex items-center justify-between font-semibold text-[#D7DCE8]">
                <span>Volume Geral</span>
                <span className="text-[#E5C27E] font-bold tabular-nums">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.masterVolume}
                onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                className="w-full accent-[#D4AD65] cursor-pointer"
              />
            </div>
          </div>

          {/* Danger Zone */}
          <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-rose-400 uppercase text-[10px] tracking-[0.14em]">
              <ShieldAlert size={13} />
              <span>Zona de Perigo</span>
            </div>
            <p className="text-[11px] text-[#8E98B0] leading-relaxed">
              Esta ação apaga permanentemente seu progresso local, ouro acumulado, classes e histórico salvo neste navegador.
            </p>
            <button
              type="button"
              onClick={() => {
                if (
                  confirm(
                    'Deseja reiniciar todo o progresso salvo no navegador? (Isso resetará o ouro, classes e histórico)'
                  )
                ) {
                  onResetProgress();
                  onClose();
                }
              }}
              className="w-full py-2.5 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw size={14} /> Reiniciar Dados Locais Completos
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-2.5 rounded-xl bg-gradient-to-r from-[#E5C27E] to-[#C2984B] hover:brightness-110 text-[#0D1018] font-black text-xs uppercase tracking-[0.08em] transition-all shadow-md cursor-pointer"
        >
          Salvar & Fechar
        </button>
      </div>
    </div>
  );
};
