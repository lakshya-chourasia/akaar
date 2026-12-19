import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail = this.state.errorMessage;
    try {
      const parsed = JSON.parse(this.state.errorMessage) as { error?: string; path?: string };
      if (parsed.error) {
        friendlyDetail = parsed.path ? `${parsed.error} (${parsed.path})` : parsed.error;
      }
    } catch {
      // Keep plain message
    }

    return (
      <div className="min-h-dvh bg-[#F8F6EF] text-[#191914] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#CBC9BE] rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#FF5030]/15 text-[#AF2411] flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display font-black text-2xl tracking-[-0.04em]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#595951]">
              Aakaar encountered a runtime issue while syncing your session.
            </p>
            {friendlyDetail && (
              <p className="text-xs font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg p-2.5 text-[#595951] break-words">
                {friendlyDetail}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reload Storefront</span>
          </button>
        </div>
      </div>
    );
  }
}
