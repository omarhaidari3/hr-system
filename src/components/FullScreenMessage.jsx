import { buttonClass } from './styles';
import { LogOut, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { t } from '../i18n';

// Centered message used for loading, errors and "no access" screens.
export function FullScreenMessage({ loading, offline, title, message, details, onSignOut, signOutLabel = t("Sign out"), onRetry }) {
  return (
    <div className="flex min-h-screen w-full font-sans text-ink-800 items-center justify-center p-4">
      <div className="relative w-full max-w-md card p-8 shadow-paper space-y-4 text-center">
        <div className={`h-12 w-12 mx-auto rounded-full border-2 flex items-center justify-center ${offline ? 'border-sand-500 text-sand-700' : 'border-brand-600 text-brand-600'}`}>
          {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : offline ? <WifiOff className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
        </div>
        <h1 className="font-display text-2xl font-semibold text-ink-900">{title}</h1>
        {message && <p className="text-xs text-ink-500 leading-relaxed">{message}</p>}
        {details && <p className="text-[10px] font-mono text-ink-400 break-all">{details}</p>}
        {(onRetry || onSignOut) && (
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {onRetry && (
              <button
                onClick={onRetry}
                className={`${buttonClass.primary} text-xs`}
              >
                <RefreshCw className="w-4 h-4" />{' '}{t("Try again")}
              </button>
            )}
            {onSignOut && (
              <button
                onClick={onSignOut}
                className={`${buttonClass.secondary} text-xs`}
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
