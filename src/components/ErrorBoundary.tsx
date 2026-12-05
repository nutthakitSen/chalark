import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearParty } from '../state/storage';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Last line of defence at the party: any render/engine throw shows a Thai
 * escape hatch instead of a white screen. Reset is setup/results-only, so the
 * fallback wipes the saved party and reloads a fresh one.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('chalark: screen crashed', error, info.componentStack);
  }

  private restart = (): void => {
    clearParty();
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <p className="font-display text-3xl text-festive">
          เกิดข้อผิดพลาด — เริ่มงานใหม่ได้ทันที
        </p>
        <button
          type="button"
          onClick={this.restart}
          className="cursor-pointer rounded-2xl bg-gradient-to-b from-gold-2 to-gold px-8 py-4 font-display text-2xl text-stage shadow-lg"
        >
          เริ่มงานใหม่
        </button>
      </div>
    );
  }
}