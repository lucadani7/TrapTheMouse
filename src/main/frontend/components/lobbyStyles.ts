export const lobbyCard = 'space-y-5 rounded-2xl border bg-slate-900/95 p-5 shadow-xl sm:p-7';

export function getLeagueBadgeStyle(league?: string): string {
  if (!league) return 'border-slate-600 bg-slate-800 text-slate-300';
  if (league.startsWith('1953 DMZ')) {
    return 'border-rose-500/80 bg-rose-600/30 text-rose-200 shadow-md shadow-rose-600/20 animate-pulse';
  }
  switch (league) {
    case 'Master Trapper':
      return 'border-rose-400/50 bg-rose-500/20 text-rose-200';
    case 'Gold':
      return 'border-amber-400/50 bg-amber-500/20 text-amber-200';
    case 'Silver':
      return 'border-slate-300/40 bg-slate-400/15 text-slate-200';
    default:
      return 'border-orange-500/35 bg-orange-500/15 text-orange-200';
  }
}
