import React from 'react';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFoundView() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-4 py-8">
      <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-5 rounded-3xl border border-white/10 bg-slate-900/85 p-8 text-center shadow-2xl backdrop-blur-xl">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
          <Compass className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-white">Page Not Found</h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Looks like you wandered off the hexagonal board. Head back to the lobby to start a match!
          </p>
        </div>
        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Lobby
        </a>
      </div>
    </main>
  );
}
