import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Hero Ascent ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="tabletop-surface flex min-h-[100dvh] w-full flex-col items-center justify-center p-6 text-center">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/50 bg-[#101726] p-6 shadow-2xl">
            <h1 className="font-display text-3xl font-extrabold text-white">
              Oops! Hero Pause
            </h1>
            <p className="mt-2 text-base text-slate-300">
              Let&apos;s jump right back into the adventure!
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[56px] rounded-xl bg-amber-400 px-6 py-3 text-lg font-extrabold text-slate-950 shadow-lg hover:bg-amber-300 cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
