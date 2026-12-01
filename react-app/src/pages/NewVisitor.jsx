import { Phone, ChevronDown, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { apiPost } from '../api';

const initialForm = {
    nom: '',
    prenom: '',
    telephone: '',
    sexe: '',
    quartier: '',
    sujetPriere: '',
    wantsToStay: true,
    whatsappOptIn: false,
};

const inputClass = 'w-full bg-[#1E293B]/50 border border-white/5 rounded-xl py-3.5 px-4 text-text-main text-[0.95rem] outline-none focus:border-accent-green transition-colors';

const NewVisitor = () => {
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [whatsappNotice, setWhatsappNotice] = useState('');

    const updateField = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
        setError('');
        setSuccess('');
        setWhatsappNotice('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');
        setWhatsappNotice('');

        try {
            const response = await apiPost('/api/visitors', {
                ...form,
                sexe: form.sexe || null,
                quartier: form.quartier.trim() || null,
                sujetPriere: form.sujetPriere.trim() || null,
            });
            setSuccess('Le visiteur a été enregistré avec succès.');
            if (response.whatsapp?.status === 'sent') {
                setWhatsappNotice('Le message de bienvenue WhatsApp a été envoyé. Une relance est prévue après 3 jours sans réponse.');
            } else if (response.whatsapp?.status === 'skipped') {
                setWhatsappNotice('Aucun message WhatsApp envoyé : le visiteur n’a pas donné son accord.');
            } else if (response.whatsapp?.message) {
                setWhatsappNotice(`Le visiteur est enregistré, mais le message WhatsApp n’a pas été envoyé : ${response.whatsapp.message}`);
            }
            setForm(initialForm);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col max-w-xl mx-auto w-full md:pt-4">
            <div className="grid grid-cols-2 gap-3 mb-6">
                <div>
                    <label htmlFor="visitor-nom" className="block text-[0.85rem] font-semibold mb-2">Nom</label>
                    <input id="visitor-nom" name="nom" value={form.nom} onChange={updateField} required className={inputClass} placeholder="Ex: Diop" />
                </div>
                <div>
                    <label htmlFor="visitor-prenom" className="block text-[0.85rem] font-semibold mb-2">Prénom</label>
                    <input id="visitor-prenom" name="prenom" value={form.prenom} onChange={updateField} required className={inputClass} placeholder="Ex: Jean" />
                </div>
            </div>

            <div className="mb-6">
                <label htmlFor="visitor-telephone" className="block text-[0.85rem] font-semibold mb-2">Téléphone</label>
                <div className="relative flex items-center">
                    <Phone className="absolute left-4 text-text-muted w-5 h-5" />
                    <input id="visitor-telephone" name="telephone" type="tel" value={form.telephone} onChange={updateField} required className={`${inputClass} pl-12`} placeholder="Ex: +237 620 154 897" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
                <div>
                    <label htmlFor="visitor-sexe" className="block text-[0.85rem] font-semibold mb-2">Sexe</label>
                    <div className="relative flex items-center">
                        <select id="visitor-sexe" name="sexe" value={form.sexe} onChange={updateField} className={`${inputClass} pr-10 appearance-none`}>
                            <option value="">Choisir...</option>
                            <option value="H">Homme</option>
                            <option value="F">Femme</option>
                        </select>
                        <ChevronDown className="absolute right-4 text-text-muted w-5 h-5 pointer-events-none" />
                    </div>
                </div>
                <div>
                    <label htmlFor="visitor-quartier" className="block text-[0.85rem] font-semibold mb-2">Quartier</label>
                    <input id="visitor-quartier" name="quartier" value={form.quartier} onChange={updateField} className={inputClass} placeholder="Ex: Odza" />
                </div>
            </div>

            <div className="mb-6">
                <label htmlFor="visitor-prayer" className="block text-[0.85rem] font-semibold mb-2">Sujet de prière</label>
                <textarea id="visitor-prayer" name="sujetPriere" value={form.sujetPriere} onChange={updateField} className={`${inputClass} h-[120px] resize-none`} placeholder="Comment pouvons-nous prier pour vous ?" />
            </div>

            <label className="bg-[#1E293B] border border-accent-green/10 rounded-2xl p-4 flex items-center gap-3 cursor-pointer mt-2 mb-4 w-full">
                <input
                    type="checkbox"
                    name="wantsToStay"
                    checked={form.wantsToStay}
                    onChange={updateField}
                    className="sr-only"
                />
                <div aria-hidden="true" className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${form.wantsToStay ? 'bg-white border-white' : 'border-text-muted bg-transparent'}`}>
                    {form.wantsToStay && <span className="w-2.5 h-2.5 bg-[#1E293B] rounded-full shrink-0 block" />}
                </div>
                <span className="text-[0.95rem] font-medium">Souhaite être recontacté(e)</span>
            </label>

            <label htmlFor="visitor-whatsapp-opt-in" className="bg-[#1E293B] border border-white/10 rounded-2xl p-4 flex items-start gap-3 cursor-pointer mb-4 w-full">
                <input
                    id="visitor-whatsapp-opt-in"
                    type="checkbox"
                    name="whatsappOptIn"
                    checked={form.whatsappOptIn}
                    onChange={updateField}
                    className="mt-1 accent-accent-green"
                />
                <span className="text-[0.9rem]">
                    Le visiteur a donné son accord pour recevoir sur WhatsApp un message de bienvenue et, sans réponse, une seule relance après 3 jours.
                </span>
            </label>

            {error && <p role="alert" className="text-text-danger text-sm mb-3">{error}</p>}
            {success && <p role="status" className="text-accent-green text-sm mb-3">{success}</p>}
            {whatsappNotice && <p role="status" className="text-text-muted text-sm mb-3">{whatsappNotice}</p>}

            <button type="submit" disabled={saving} className="bg-accent-green text-[#070D0A] font-semibold p-4 rounded-xl w-full h-[60px] flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed">
                <UserPlus className="w-5 h-5" /> {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
        </form>
    );
};

export default NewVisitor;
