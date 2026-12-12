import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from './toastContext';
import { Field, Modal, ModalFooter, inputClass } from './ui';
import { t } from '../i18n';

// Lets anyone who is signed in choose a new password.
export default function ChangePasswordModal({ onClose }) {
  const showToast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const strength = [password.length >= 8, /[A-Z]/.test(password) && /[a-z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
  const strengthLabel = [t("Too short"), t("Weak"), t("Fair"), t("Good"), t("Strong")][password.length < 8 ? 0 : strength];
  const strengthColor = ['bg-brand-500', 'bg-brand-400', 'bg-sand-400', 'bg-sage-400', 'bg-sage-600'][password.length < 8 ? 0 : strength];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError(t("Use at least 8 characters."));
    if (password !== confirm) return setError(t("The two passwords do not match."));
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message);
    showToast(t("Password changed. Use the new one next time you sign in."));
    onClose();
  };

  return (
    <Modal title={t("Change password")} subtitle={t("Choose a new password for your account.")} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-sand-50 border border-sand-200 text-sand-800">
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>{t("Use at least 8 characters. Mixing upper and lower case, numbers and symbols makes it stronger.")}</span>
        </div>
        <Field label={t("New password")}>
          <input type="password" autoComplete="new-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          {password && (
            <span className="flex items-center gap-2 mt-2">
              <span className="flex-1 h-1.5 rounded-full bg-cream-200 overflow-hidden">
                <span className={`block h-full transition-all ${strengthColor}`} style={{ width: `${password.length < 8 ? 15 : (strength / 4) * 100}%` }} />
              </span>
              <span className="text-[10px] text-ink-500 w-14 text-end">{strengthLabel}</span>
            </span>
          )}
        </Field>
        <Field label={t("Confirm new password")}>
          <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
        </Field>
        {error && <p className="p-2.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800">{error}</p>}
        <ModalFooter onCancel={onClose} submitLabel={t("Change password")} busy={busy} />
      </form>
    </Modal>
  );
}
