import React, { useState, useEffect, useRef } from 'react';
import { LogOut, Volume2, VolumeX, Home, ChevronDown } from 'lucide-react';
import { formatDuration } from '../../utils/formatters';
import NotificationCenter from './NotificationCenter';

const iconButton = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-blue-400';

export default function Header({ currentUser, activeShift, activeShiftFines, elapsedSeconds, isHighRank, soundEnabled, setSoundEnabled, soundEnabledRef, unlockAudioContext, playNotificationSound, handleLogout, setActiveTab }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profile = useRef(null);
  useEffect(() => {
    function outside(e) { if (!profile.current?.contains(e.target)) setProfileOpen(false); }
    function escape(e) { if (e.key === 'Escape') setProfileOpen(false); }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  const initials = String(currentUser.rp_name || currentUser.roblox_nick || 'PM').trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
  async function toggleSound() {
    unlockAudioContext();
    const next = !soundEnabled;
    soundEnabledRef.current = next;
    setSoundEnabled(next);
    if (next) await playNotificationSound();
  }
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2 sm:px-5">
        <button type="button" onClick={() => setActiveTab('operacional')} className="flex min-w-0 items-center gap-2 text-left" aria-label="Voltar à central">
          <img src="/saopaulo.webp" alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
          <span><span className="block text-sm font-bold text-white">SIGP</span><span className="block text-[10px] text-slate-400">PMESP</span></span>
        </button>
        <div className="flex items-center gap-2 text-xs text-slate-400" title={activeShift ? 'Em serviço' : 'Fora de serviço'}>
          <span className={`h-2 w-2 rounded-full ${activeShift ? 'bg-emerald-400' : 'bg-slate-500'}`} />
          {activeShift ? <span className="tabular-nums text-emerald-300">{formatDuration(elapsedSeconds)}{activeShiftFines?.length > 0 && ` · ${activeShiftFines.length} multa(s)`}</span> : 'Fora de serviço'}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" className={iconButton} title="Início" aria-label="Início" onClick={() => setActiveTab('operacional')}><Home className="h-5 w-5" /></button>
          {isHighRank && <button type="button" className={iconButton} title={soundEnabled ? 'Silenciar notificações' : 'Ativar som'} aria-label={soundEnabled ? 'Silenciar notificações' : 'Ativar som'} aria-pressed={soundEnabled} onClick={toggleSound}>{soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}</button>}
          <NotificationCenter key={currentUser.id} currentUser={currentUser} />
          <div className="relative ml-1" ref={profile}>
            <button type="button" onClick={() => setProfileOpen(v => !v)} aria-label="Perfil" aria-expanded={profileOpen} className="flex items-center gap-1 rounded-lg p-1 text-slate-400 hover:bg-slate-800">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-white">{initials}</span><ChevronDown className="h-3 w-3" />
            </button>
            {profileOpen && <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-700 bg-slate-900 p-3 shadow-xl">
              <p className="break-words text-sm font-semibold text-white">{currentUser.rp_name}</p><p className="break-words text-xs text-slate-400">@{currentUser.roblox_nick}</p><p className="mt-1 text-xs text-blue-300">{currentUser.rank_name}</p>
              <button type="button" onClick={handleLogout} className="mt-3 flex w-full items-center gap-2 border-t border-slate-700 pt-3 text-sm text-rose-300"><LogOut className="h-4 w-4" /> Sair</button>
            </div>}
          </div>
        </div>
      </div>
    </header>
  );
}
