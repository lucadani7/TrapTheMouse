import React from 'react';
import { useUser } from '@clerk/react';

/**
 * Always-visible account status. Distinguishes three states so the player never has to guess:
 * still checking the session, signed in (with name), or playing as a guest.
 */
export const AuthStatusPill: React.FC = () => {
  const { isLoaded, isSignedIn, user } = useUser();

  if (!isLoaded) {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-2 rounded-full border border-slate-600 bg-slate-800/80 px-3 py-1 text-xs font-bold text-slate-300"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-slate-400" />
        Checking session…
      </span>
    );
  }

  if (isSignedIn) {
    const name =
      user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || 'Signed in';
    return (
      <span
        role="status"
        title="Your results are saved to your account"
        className="inline-flex max-w-[16rem] items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
        <span className="truncate">Signed in as {name}</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      title="Results are stored only in this browser"
      className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200"
    >
      <span className="h-2 w-2 rounded-full bg-amber-400" />
      Not signed in (guest)
    </span>
  );
};
