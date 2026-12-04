import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'Unexpected application error';
    let parsedMessage = raw;
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed && parsed.error) {
        parsedMessage = `${parsed.operationType?.toUpperCase() ?? 'FIRESTORE'} ${
          parsed.path ? `(${parsed.path})` : ''
        }: ${parsed.error}`;
      }
    } catch {
      // plain error message
    }
    const isQuotaError = parsedMessage.toLowerCase().includes('quota exceeded');
    return {
      hasError: true,
      message: parsedMessage,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ClinicCare ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen bg-[#F0F5FF] dark:bg-[#080F1E] flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white dark:bg-[#101C36] border border-[#FF4D4F] rounded-[16px] p-6 shadow-md flex flex-col gap-4">
          <div className="flex items-start gap-3 text-[#B91C1C] dark:text-[#FCA5A5]">
            <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h1 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white">
                {this.state.isQuotaError
                  ? 'Firestore Daily Quota Exceeded'
                  : 'Clinical Data Sync Error'}
              </h1>
              <p className="text-xs sm:text-sm text-[#526484] dark:text-[#9AB0D4] mt-1 break-words">
                {this.state.message}
              </p>
              {this.state.isQuotaError && (
                <p className="text-xs text-[#526484] dark:text-[#9AB0D4] mt-2">
                  Free-tier daily Firestore quota will reset tomorrow, or you can
                  review project usage at{' '}
                  <a
                    href={upgradeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#1668DC] underline"
                  >
                    Firebase Console
                  </a>
                  .
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#1668DC] hover:bg-[#1D74F5] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reload Workspace</span>
          </button>
        </div>
      </div>
    );
  }
}
