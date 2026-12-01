import { ArrowLeft, User, Home, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiPost } from '../api';

const SignUp = () => {
    const [showPwd1, setShowPwd1] = useState(false);
    const [showPwd2, setShowPwd2] = useState(false);
    const [name, setName] = useState('');
    const [pastorName, setPastorName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');

        if (password !== passwordConfirmation) {
            setError('Les mots de passe ne correspondent pas.');
            return;
        }

        setLoading(true);
        try {
            await apiPost('/api/auth/register', { name, pastorName, email, password });
            navigate('/login', { state: { registrationSuccess: true } });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : 'La création du compte a échoué.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-[100dvh] flex items-center py-10 justify-center bg-[#071912] px-4"
            style={{
                backgroundImage: 'radial-gradient(ellipse 80% 60% at 20% 20%, rgba(46,204,138,0.08) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(13,31,26,0.9) 0%, transparent 70%)'
            }}
        >
            <div className="w-full max-w-[380px] bg-[#0D1F1A] border border-[rgba(46,204,138,0.15)] rounded-[20px] p-[44px_36px_36px] shadow-[0_32px_64px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.03)] animate-fade-up">

                <header className="flex items-center gap-[35px] text-white text-[15px] mb-[30px]">
                    <Link to="/login" className="text-white hover:text-[#2ECC8A] transition-colors">
                        <ArrowLeft className="w-4 h-4 font-bold" />
                    </Link>
                    <h2 className="font-semibold m-0 text-base">Créer votre compte</h2>
                </header>

                <h1 className="font-sans text-[26px] text-white mb-1.5">Rejoignez SoulTrack</h1>
                <p className="text-[13px] text-[#7A9088] mb-7">Configurez votre profil de pasteur pour commencer votre mission.</p>

                <form onSubmit={handleSubmit}>
                    <label className="block text-[12px] font-medium text-[#A8B5B0] mb-2 tracking-[0.3px]">Nom du Pasteur</label>
                    <div className="flex items-center bg-[#162420] border border-[#2A3D36] rounded-xl px-3.5 h-12 gap-2.5 mb-4 focus-within:border-[rgba(46,204,138,0.5)] focus-within:shadow-[0_0_0_3px_rgba(46,204,138,0.08)] transition-all">
                        <User className="text-[#4A6B60] w-4 h-4 shrink-0" />
                        <input type="text" value={pastorName} onChange={(event) => setPastorName(event.target.value)} placeholder="Ex: Pasteur Jean Mponda" autoComplete="name" required className="flex-1 border-none bg-transparent text-[#E2EDE9] text-[14px] outline-none placeholder-[#4A6B60]" />
                    </div>

                    <label className="block text-[12px] font-medium text-[#A8B5B0] mb-2 tracking-[0.3px]">Nom de l'église</label>
                    <div className="flex items-center bg-[#162420] border border-[#2A3D36] rounded-xl px-3.5 h-12 gap-2.5 mb-4 focus-within:border-[rgba(46,204,138,0.5)] focus-within:shadow-[0_0_0_3px_rgba(46,204,138,0.08)] transition-all">
                        <Home className="text-[#4A6B60] w-4 h-4 shrink-0" />
                        <input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex: Eglise de la grace" required className="flex-1 border-none bg-transparent text-[#E2EDE9] text-[14px] outline-none placeholder-[#4A6B60]" />
                    </div>

                    <label className="block text-[12px] font-medium text-[#A8B5B0] mb-2 tracking-[0.3px]">Email</label>
                    <div className="flex items-center bg-[#162420] border border-[#2A3D36] rounded-xl px-3.5 h-12 gap-2.5 mb-4 focus-within:border-[rgba(46,204,138,0.5)] focus-within:shadow-[0_0_0_3px_rgba(46,204,138,0.08)] transition-all">
                        <Mail className="text-[#4A6B60] w-4 h-4 shrink-0" />
                        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="votre@email.com" autoComplete="email" required className="flex-1 border-none bg-transparent text-[#E2EDE9] text-[14px] outline-none placeholder-[#4A6B60]" />
                    </div>

                    <label className="block text-[12px] font-medium text-[#A8B5B0] mb-2 tracking-[0.3px]">Mot de passe</label>
                    <div className="flex items-center bg-[#162420] border border-[#2A3D36] rounded-xl px-3.5 h-12 gap-2.5 mb-4 focus-within:border-[rgba(46,204,138,0.5)] focus-within:shadow-[0_0_0_3px_rgba(46,204,138,0.08)] transition-all">
                        <Lock className="text-[#4A6B60] w-4 h-4 shrink-0" />
                        <input type={showPwd1 ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" autoComplete="new-password" required className="flex-1 border-none bg-transparent text-[#E2EDE9] text-[14px] outline-none placeholder-[#4A6B60]" />
                        <button type="button" onClick={() => setShowPwd1(!showPwd1)} aria-label={showPwd1 ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="text-[#4A6B60] hover:text-[#2ECC8A] transition-colors shrink-0">
                            {showPwd1 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>

                    <label className="block text-[12px] font-medium text-[#A8B5B0] mb-2 tracking-[0.3px]">Confirmation mot de passe</label>
                    <div className="flex items-center bg-[#162420] border border-[#2A3D36] rounded-xl px-3.5 h-12 gap-2.5 mb-4 focus-within:border-[rgba(46,204,138,0.5)] focus-within:shadow-[0_0_0_3px_rgba(46,204,138,0.08)] transition-all">
                        <Lock className="text-[#4A6B60] w-4 h-4 shrink-0" />
                        <input type={showPwd2 ? 'text' : 'password'} value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} placeholder="••••••••" autoComplete="new-password" required className="flex-1 border-none bg-transparent text-[#E2EDE9] text-[14px] outline-none placeholder-[#4A6B60]" />
                        <button type="button" onClick={() => setShowPwd2(!showPwd2)} aria-label={showPwd2 ? 'Masquer la confirmation' : 'Afficher la confirmation'} className="text-[#4A6B60] hover:text-[#2ECC8A] transition-colors shrink-0">
                            {showPwd2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>

                    {error && <p role="alert" className="text-sm text-red-400 mb-4">{error}</p>}

                    <button type="submit" disabled={loading} className="w-full h-12 bg-[#2ECC8A] text-[#071912] rounded-xl font-semibold text-[15px] hover:bg-[#35aa77] transition-all tracking-[0.2px] mb-[15px] shadow-[0_0_10px_0_rgba(46,204,138,0.25)] active:scale-[0.98] mt-2 border-0 disabled:opacity-60">
                        {loading ? 'Création du compte...' : 'Créer mon compte'}
                    </button>
                </form>

                <p className="text-center text-[13px] text-[#7A9088] mt-6">
                    Les conditions d’utilisation et la politique de confidentialité devront être publiées avant le lancement.
                </p>

            </div>
        </div>
    );
};

export default SignUp;
