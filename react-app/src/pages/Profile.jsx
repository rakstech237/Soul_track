import { Save, Settings as SettingsIcon, ChevronRight, Church } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiPatch } from '../api';
import { logout } from '../auth';

const Profile = () => {
    const [profile, setProfile] = useState({ name: '', pastorName: '', welcomeSmsMessage: '' });
    const [loading, setLoading] = useState(true);
    const [loaded, setLoaded] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        let active = true;
        apiGet('/api/church/profile')
            .then((data) => {
                if (!active) return;
                if (!data.church) {
                    setError('Les informations de l’église sont indisponibles.');
                    return;
                }
                setProfile({
                    name: data.church.name || '',
                    pastorName: data.church.pastorName || '',
                    welcomeSmsMessage: data.church.welcomeSmsMessage || '',
                });
                setLoaded(true);
            })
            .catch((requestError) => {
                if (active) setError(requestError.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, []);

    const handleChange = (event) => {
        setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));
        setError('');
        setSuccess('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');
        try {
            const data = await apiPatch('/api/church/profile', profile);
            if (data.church) {
                setProfile({
                    name: data.church.name || '',
                    pastorName: data.church.pastorName || '',
                    welcomeSmsMessage: data.church.welcomeSmsMessage || '',
                });
            }
            setSuccess('Les modifications ont été enregistrées.');
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex flex-col max-w-xl mx-auto w-full md:pt-4">
            <div className="flex justify-center my-6 relative w-max mx-auto">
                <div aria-label="Église" className="w-[140px] h-[140px] rounded-full border-2 border-accent-green/30 bg-[#1E293B] text-accent-green flex items-center justify-center">
                    <Church className="w-16 h-16" />
                </div>
            </div>

            {loading && <p className="text-text-muted text-center mb-4">Chargement du profil...</p>}
            {error && <p role="alert" className="text-text-danger text-sm mb-4">{error}</p>}

            <form onSubmit={handleSubmit}>
                <div className="mb-6">
                    <label htmlFor="church-name" className="block text-[0.85rem] font-semibold mb-2">Nom de l'Église</label>
                    <input
                        id="church-name"
                        name="name"
                        type="text"
                        required
                        value={profile.name}
                        onChange={handleChange}
                        disabled={!loaded || saving}
                        className="w-full bg-[#1E293B]/50 border border-white/5 rounded-xl py-3.5 px-4 text-text-main text-[0.95rem] outline-none focus:border-accent-green transition-colors disabled:opacity-60"
                    />
                </div>

                <div className="mb-6">
                    <label htmlFor="pastor-name" className="block text-[0.85rem] font-semibold mb-2">Nom du pasteur</label>
                    <input
                        id="pastor-name"
                        name="pastorName"
                        type="text"
                        required
                        value={profile.pastorName}
                        onChange={handleChange}
                        disabled={!loaded || saving}
                        className="w-full bg-[#1E293B]/50 border border-white/5 rounded-xl py-3.5 px-4 text-text-main text-[0.95rem] outline-none focus:border-accent-green transition-colors disabled:opacity-60"
                    />
                </div>

                <div className="mb-6">
                    <label htmlFor="church-welcome-message" className="block text-[0.85rem] font-semibold mb-2">Message de bienvenue WhatsApp</label>
                    <textarea
                        id="church-welcome-message"
                        name="welcomeSmsMessage"
                        value={profile.welcomeSmsMessage}
                        onChange={handleChange}
                        disabled={!loaded || saving}
                        className="w-full h-[120px] resize-none bg-[#1E293B]/50 border border-white/5 rounded-xl py-3.5 px-4 text-text-main text-[0.95rem] outline-none focus:border-accent-green transition-colors disabled:opacity-60"
                        placeholder="Écrivez le message de bienvenue pour vos visiteurs..."
                    />
                    <p className="text-[0.75rem] text-text-muted mt-2 leading-[1.4]">
                        Ce texte accompagne l’accueil automatique. Il est envoyé seulement si le visiteur a donné son accord et si le bot de test est actif.
                    </p>
                </div>

                {success && <p role="status" className="text-accent-green text-sm mb-3">{success}</p>}
                <button type="submit" disabled={!loaded || saving} className="bg-accent-green text-[#070D0A] font-semibold p-4 rounded-xl w-full h-[60px] flex items-center justify-center gap-2 mt-6 disabled:opacity-60 disabled:cursor-not-allowed">
                    <Save className="w-5 h-5" /> {saving ? 'Enregistrement...' : 'Sauvegarder les modifications'}
                </button>
            </form>

            <Link to="/parametres" className="flex items-center justify-between min-w-[30px] py-3 text-white border-t border-white/5 mt-6 hover:bg-white/5 rounded-lg px-2 transition-colors">
                <div className="flex items-center gap-4">
                    <SettingsIcon className="w-5 h-5 text-text-muted" />
                    <span className="font-medium text-[0.95rem]">Paramètres avancés</span>
                </div>
                <ChevronRight className="w-5 h-5 text-text-muted" />
            </Link>

            <Link to="/login" onClick={logout} className="bg-transparent border border-[#da4e4e67] text-text-danger font-semibold py-4 rounded-[182px] w-full text-center hover:bg-[#da4e4e67] transition-colors mt-6 mb-6">
                Déconnexion
            </Link>
        </div>
    );
};

export default Profile;
