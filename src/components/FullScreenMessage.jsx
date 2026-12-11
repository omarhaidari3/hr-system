import { LogOut, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';

// Centered message used for loading, errors and "no access" screens.
export function FullScreenMessage({ loading, offline, title, message, details, onSignOut, signOutLabel = 'Sign out', onRetry }) {
  return (
    <div className="flex min-h-screen w-full font-sans text-ink-800 items-center justify-center p-4">
      <div className="relative overflow-hidden w-full max-w-md card rounded-3xl p-8 pt-9 shadow-lift space-y-4 text-center">
        <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-600 via-sand-300 to-sage-500" />
        <div className={`h-12 w-12 mx-auto rounded-2xl flex items-center justify-center ${offline ? 'bg-sand-50 text-sand-700 ring-1 ring-sand-200' : 'bg-brand-50 text-brand-600 ring-1 ring-brand-100'}`}>
          {loading ? <RefreshCw className="w-6 h-6 animate-spin" /> : offline ? <WifiOff className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
        </div>
        <h1 className="font-display text-2xl font-semibold text-ink-900">{title}</h1>
        {message && <p className="text-xs text-ink-500 leading-relaxed">{message}</p>}
        {details && <p className="text-[10px] font-mono text-ink-400 break-all">{details}</p>}
        {(onRetry || onSignOut) && (
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {onRetry && (
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-b from-brand-500 to-brand-700 hover:from-brand-600 hover:to-brand-800 text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" /> Try again
              </button>
            )}
            {onSignOut && (
              <button
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-cream-300 hover:bg-cream-100 text-ink-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> {signOutLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
