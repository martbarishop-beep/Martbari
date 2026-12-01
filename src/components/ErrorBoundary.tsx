import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import i18n from '../i18n';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  compact?: boolean;
  onReset?: () => void;
  fallbackTitle?: string;
  fallbackDescription?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[MartBari ErrorBoundary]:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: undefined });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      const isBn = i18n.language !== 'en';
      const defaultTitle = isBn ? 'অপ্রত্যাশিত ত্রুটি ঘটেছে' : 'Unexpected error occurred';
      const defaultDesc = isBn
        ? 'দুঃখিত, এই অংশটি প্রদর্শনে একটি সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
        : 'Sorry, there was a problem displaying this section. Please try again.';

      const title = this.props.fallbackTitle || i18n.t('errorBoundary.title') || defaultTitle;
      const description = this.props.fallbackDescription || i18n.t('errorBoundary.description') || defaultDesc;
      const retryLabel = isBn ? 'আবার চেষ্টা করুন' : 'Try Again';
      const reloadLabel = i18n.t('errorBoundary.reload') || (isBn ? 'পৃষ্ঠা রিলোড করুন' : 'Reload Page');

      if (this.props.compact) {
        return (
          <div className="my-8 mx-auto w-full max-w-xl rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center shadow-xs dark:border-rose-900/40 dark:bg-rose-950/20">
            <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {description}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F47125] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#D95F18] transition-colors cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>{retryLabel}</span>
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4 py-12 dark:bg-[#0B1220]">
          <div className="w-full max-w-md rounded-[16px] border border-[#17263E]/10 bg-white p-8 text-center shadow-card dark:border-slate-800 dark:bg-[#111C2E]">
            <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#DC2626]/10 text-[#DC2626]">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold text-[#0F1A2C] dark:text-slate-100">{title}</h1>
            <p className="mt-2 text-sm text-[#5B6577] dark:text-slate-400">{description}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] bg-[#F47125] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#D95F18] transition-colors cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
                <span>{retryLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span>{reloadLabel}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
