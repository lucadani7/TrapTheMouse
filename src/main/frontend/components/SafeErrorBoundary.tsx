import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

interface SafeErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface SafeErrorBoundaryState {
  hasError: boolean;
}

export class SafeErrorBoundary extends React.Component<
  SafeErrorBoundaryProps,
  SafeErrorBoundaryState
> {
  constructor(props: SafeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): SafeErrorBoundaryState {
    return { hasError: true };
  }

  private handleRecover = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-5 rounded-3xl border border-white/10 bg-slate-900/90 p-8 text-center shadow-2xl backdrop-blur-xl">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
            <Sparkles className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-white">Arena Interrupted</h2>
            <p className="text-sm leading-relaxed text-slate-400">
              A temporary display hiccup interrupted your session. Click below to safely return to the lobby.
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleRecover}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Back to Lobby
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
