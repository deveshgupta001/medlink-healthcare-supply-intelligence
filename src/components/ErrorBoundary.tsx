import {Component, type ErrorInfo, type ReactNode} from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected rendering errors and presents a safe recovery state
 * without exposing internal stack traces to end users.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {hasError: false};

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error handled safely via state fallback
  }

  private handleRecover = (): void => {
    this.setState({hasError: false});
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <section
            role="alert"
            className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-slate-900"
          >
            <div className="flex items-center gap-3 text-red-800 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <h1 className="text-lg font-bold">Application Display Interrupted</h1>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed mb-5">
              MedLink encountered an unexpected display issue while updating the supply workspace.
              Your benchmark simulation controls can be restored safely below.
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Restore Workspace</span>
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
