import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      let friendlyText = 'Something interrupted your session. Your saved entries remain safe.';
      if (this.state.message.includes('Quota exceeded')) {
        friendlyText =
          'Daily database quota has been reached. Quota resets daily at midnight Pacific time.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText =
          'Unable to sync that record due to account permission checks. Please verify your sign-in session and try again.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#f6f8f7] dark:bg-[#0b1413] text-[#142220] dark:text-[#e6efed]">
          <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111d1b] p-6 space-y-4">
            <h2 className="font-display text-2xl font-medium text-balance">
              We paused to protect your space
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {friendlyText}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              Return to workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
