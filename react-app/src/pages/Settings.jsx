import { Bell, Mail, Lock, Fingerprint, HelpCircle, MessageSquare } from 'lucide-react';
import { createElement, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { logout } from '../auth';
import { apiPatch } from '../api';

const STORAGE_KEY = 'soultrack.local-settings';
const defaultPreferences = { pushEnabled: true, emailEnabled: true };

function readPreferences() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        return {
            preferences: {
                pushEnabled: typeof stored.pushEnabled === 'boolean' ? stored.pushEnabled : defaultPreferences.pushEnabled,
                emailEnabled: typeof stored.emailEnabled === 'boolean' ? stored.emailEnabled : defaultPreferences.emailEnabled,
            },
            error: '',
        };
    } catch {
        return {
            preferences: defaultPreferences,
            error: 'Les préférences enregistrées sont illisibles; les valeurs par défaut sont affichées.',
        };
    }
}

const Toggle = ({ isOn, onToggle, disabled = false, label }) => (
    <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={isOn}
        disabled={disabled}
        onClick={onToggle}
        className={`w-11 h-6 rounded-full relative transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${isOn ? 'bg-accent-green' : 'bg-white/10'}`}
    >
        <span className={`absolute top-[2px] left-[2px] w-5 h-5 bg-white rounded-full transition-transform ${isOn ? 'translate-x-5' : ''}`} />
    </button>
);

const SettingItem = ({ icon, title, desc, rightElement, hasGreenIcon }) => (
    <div className="bg-[#1E293B]/50 rounded-2xl p-4 flex items-center justify-between hover:bg-[#1E293B]/70 transition-colors">
        <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${hasGreenIcon ? 'bg-accent-green/15 text-accent-green' : 'bg-white/5 text-accent-green'}`}>
                {createElement(icon, { className: 'w-5 h-5' })}
            </div>
            <div>
                <h4 className="text-[0.95rem] font-medium">{title}</h4>
                {desc && <p className="text-[0.75rem] text-text-muted mt-1">{desc}</p>}
            </div>
        </div>
        {rightElement}
    </div>
);

const Settings = () => {
    const [initialState] = useState(readPreferences);
    const [preferences, setPreferences] = useState(initialState.preferences);
    const [storageError, setStorageError] = useState(initialState.error);
    const skipInitialSave = useRef(true);
    const [passwordFormOpen, setPasswordFormOpen] = useState(false);
    const [passwordValues, setPasswordValues] = useState({ currentPassword: '', newPassword: '', confirmation: '' });
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');

    useEffect(() => {
        if (skipInitialSave.current) {
            skipInitialSave.current = false;
            return;
        }

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
            setStorageError('');
        } catch {
            setStorageError('Impossible d’enregistrer les préférences sur cet appareil.');
        }
    }, [preferences]);

    const togglePreference = (key) => {
        setPreferences((current) => ({ ...current, [key]: !current[key] }));
    };

    const updatePasswordField = (event) => {
        setPasswordValues((current) => ({ ...current, [event.target.name]: event.target.value }));
        setPasswordError('');
        setPasswordSuccess('');
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');
        if (passwordValues.newPassword !== passwordValues.confirmation) {
            setPasswordError('Les nouveaux mots de passe ne correspondent pas.');
            return;
        }

        setPasswordSaving(true);
        try {
            await apiPatch('/api/auth/password', {
                currentPassword: passwordValues.currentPassword,
                newPassword: passwordValues.newPassword,
            });
            setPasswordValues({ currentPassword: '', newPassword: '', confirmation: '' });
            setPasswordSuccess('Le mot de passe a été modifié.');
        } catch (requestError) {
            setPasswordError(requestError.message);
        } finally {
            setPasswordSaving(false);
        }
    };

    return (
        <div className="flex flex-col max-w-xl mx-auto w-full md:pt-4">
            {storageError && <p role="alert" className="text-text-danger text-sm mb-4">{storageError}</p>}

            <div className="mb-8">
                <div className="text-[0.75rem] text-text-muted uppercase tracking-[1px] mb-3 font-semibold">NOTIFICATIONS</div>
                <div className="flex flex-col gap-2">
                    <SettingItem
                        icon={Bell} title="Alertes Push" desc="Préférence enregistrée sur cet appareil uniquement" hasGreenIcon
                        rightElement={<Toggle label="Préférence alertes push" isOn={preferences.pushEnabled} onToggle={() => togglePreference('pushEnabled')} />}
                    />
                    <SettingItem
                        icon={Mail} title="Rapports Hebdo" desc="Préférence enregistrée sur cet appareil uniquement" hasGreenIcon
                        rightElement={<Toggle label="Préférence rapports hebdomadaires" isOn={preferences.emailEnabled} onToggle={() => togglePreference('emailEnabled')} />}
                    />
                </div>
            </div>

            <div className="mb-8">
                <div className="text-[0.75rem] text-text-muted uppercase tracking-[1px] mb-3 font-semibold">SÉCURITÉ</div>
                <div className="flex flex-col gap-2">
                    <SettingItem
                        icon={Lock} title="Changer le mot de passe" desc="Mettre à jour le mot de passe de ce compte"
                        rightElement={
                            <button
                                type="button"
                                onClick={() => setPasswordFormOpen((current) => !current)}
                                aria-expanded={passwordFormOpen}
                                className="rounded-lg px-3 py-2 text-sm text-accent-green hover:bg-white/5"
                            >
                                {passwordFormOpen ? 'Fermer' : 'Modifier'}
                            </button>
                        }
                    />
                    {passwordFormOpen && (
                        <form onSubmit={handlePasswordSubmit} className="grid gap-3 rounded-2xl border border-white/10 bg-[#1E293B]/50 p-4">
                            <label className="text-sm text-text-muted">
                                Mot de passe actuel
                                <input
                                    name="currentPassword"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={passwordValues.currentPassword}
                                    onChange={updatePasswordField}
                                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#10221C] px-3 py-2 text-text-main"
                                />
                            </label>
                            <label className="text-sm text-text-muted">
                                Nouveau mot de passe (8 caractères minimum)
                                <input
                                    name="newPassword"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    value={passwordValues.newPassword}
                                    onChange={updatePasswordField}
                                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#10221C] px-3 py-2 text-text-main"
                                />
                            </label>
                            <label className="text-sm text-text-muted">
                                Confirmer le nouveau mot de passe
                                <input
                                    name="confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    value={passwordValues.confirmation}
                                    onChange={updatePasswordField}
                                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#10221C] px-3 py-2 text-text-main"
                                />
                            </label>
                            {passwordError && <p role="alert" className="text-text-danger text-sm">{passwordError}</p>}
                            {passwordSuccess && <p role="status" className="text-accent-green text-sm">{passwordSuccess}</p>}
                            <button type="submit" disabled={passwordSaving} className="rounded-xl bg-accent-green px-4 py-2 font-semibold text-[#070D0A] disabled:opacity-60">
                                {passwordSaving ? 'Modification...' : 'Mettre à jour le mot de passe'}
                            </button>
                        </form>
                    )}
                    <SettingItem
                        icon={Fingerprint} title="Authentification biométrique"
                        desc="Fonction non disponible dans cette application"
                        rightElement={<Toggle label="Authentification biométrique non disponible" isOn={false} disabled />}
                    />
                </div>
            </div>

            <div className="mb-8">
                <div className="text-[0.75rem] text-text-muted uppercase tracking-[1px] mb-3 font-semibold">SUPPORT</div>
                <div className="flex flex-col gap-2">
                    <SettingItem
                        icon={HelpCircle} title="Centre d'aide"
                        desc="Documentation en préparation"
                    />
                    <SettingItem
                        icon={MessageSquare} title="Contacter l'équipe"
                        desc="Canal de support non configuré"
                    />
                </div>
            </div>

            <Link to="/login" onClick={logout} className="bg-transparent border border-[#da4e4e67] text-text-danger font-semibold py-4 rounded-[182px] w-full text-center mt-2 hover:bg-[#da4e4e67] transition-colors">
                Déconnexion
            </Link>

            <p className="text-center text-text-muted text-[0.75rem] mt-6 pb-8">Version 1.0 (SoulTrack)</p>
        </div>
    );
};

export default Settings;
