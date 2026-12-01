import { Search, SlidersHorizontal, UserPlus, Trash2, ClipboardList } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiDelete, apiGet, apiPatch, apiPost } from '../api';

const filters = [
    { label: 'Tous', value: 'all' },
    { label: 'Actifs', value: 'actif' },
    { label: 'Nouveaux', value: 'nouveau' },
    { label: 'Inactifs', value: 'inactif' },
];

const Chip = ({ text, active, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`border px-4 py-2 rounded-full text-[0.85rem] whitespace-nowrap transition-all ${
            active ? 'bg-accent-green text-white border-accent-green font-semibold' : 'bg-bg-dark border-[#10563f] text-accent-green hover:bg-white/5'
        }`}
    >
        {text}
    </button>
);

const MemberCard = ({ member, onStatusChange, onDelete }) => {
    const status = (member.status || '').toLowerCase();
    const badgeClasses = {
        actif: 'bg-accent-green/15 text-accent-green',
        nouveau: 'bg-blue-500/15 text-blue-500',
        inactif: 'bg-white/10 text-text-muted',
    };
    const name = member.nom || 'Membre sans nom';
    const initials = name.trim().slice(0, 2).toLocaleUpperCase('fr-FR') || '?';

    return (
        <div className="bg-[#1E293B]/50 border border-white/5 rounded-[28px] py-3 px-4 flex items-center gap-4 transition-colors hover:bg-white/5">
            {member.photo ? (
                <img src={member.photo} alt="" className="w-12 h-12 rounded-full object-cover bg-[#222]" />
            ) : (
                <div className="w-12 h-12 rounded-full bg-accent-green/20 text-accent-green flex items-center justify-center font-semibold text-[1.1rem]">
                    {initials}
                </div>
            )}
            <div className="flex-1 min-w-0">
                <h4 className="text-[0.95rem] font-semibold mb-1 flex items-center gap-2">
                    <span className="truncate">{name}</span>
                    {status && (
                        <span className={`text-[0.65rem] px-2 py-0.5 rounded-[23px] font-bold tracking-wider ${badgeClasses[status] || badgeClasses.inactif}`}>
                            {status.toLocaleUpperCase('fr-FR')}
                        </span>
                    )}
                </h4>
                <p className="text-[0.8rem] text-text-muted">{member.telephone || 'Téléphone non renseigné'}</p>
            </div>
            <label className="sr-only" htmlFor={`member-status-${member.id}`}>Statut de {name}</label>
            <select
                id={`member-status-${member.id}`}
                value={status || 'nouveau'}
                onChange={(event) => onStatusChange(member, event.target.value)}
                className="max-w-28 rounded-lg border border-white/10 bg-[#1E293B] px-2 py-2 text-xs text-text-main"
            >
                <option value="nouveau">Nouveau</option>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
            </select>
            <button type="button" onClick={() => onDelete(member)} aria-label={`Supprimer ${name}`} className="rounded-lg p-2 text-text-danger hover:bg-white/5">
                <Trash2 className="h-4 w-4" />
            </button>
        </div>
    );
};

const Members = () => {
    const [members, setMembers] = useState([]);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newMember, setNewMember] = useState({ nom: '', telephone: '', status: 'nouveau' });
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let active = true;
        apiGet('/api/members')
            .then((data) => {
                if (active) setMembers(data.members || []);
            })
            .catch((requestError) => {
                if (active) setError(requestError.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, []);

    const createMember = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            const result = await apiPost('/api/members', newMember);
            setMembers((current) => [result.member, ...current]);
            setNewMember({ nom: '', telephone: '', status: 'nouveau' });
            setShowCreateForm(false);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSaving(false);
        }
    };

    const updateStatus = async (member, status) => {
        setError('');
        try {
            const result = await apiPatch(`/api/members/${member.id}`, { status });
            setMembers((current) => current.map((item) => item.id === member.id ? result.member : item));
        } catch (requestError) {
            setError(requestError.message);
        }
    };

    const deleteMember = async (member) => {
        if (!window.confirm(`Supprimer ${member.nom} de la liste des membres ?`)) return;
        setError('');
        try {
            await apiDelete(`/api/members/${member.id}`);
            setMembers((current) => current.filter((item) => item.id !== member.id));
        } catch (requestError) {
            setError(requestError.message);
        }
    };

    const visibleMembers = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('fr-FR');
        return members.filter((member) => {
            const matchesFilter = filter === 'all' || (member.status || '').toLowerCase() === filter;
            const matchesSearch = !query || `${member.nom || ''} ${member.telephone || ''}`.toLocaleLowerCase('fr-FR').includes(query);
            return matchesFilter && matchesSearch;
        });
    }, [members, search, filter]);

    return (
        <div className="flex flex-col relative min-h-full">
            <div className="flex items-center justify-between gap-3 mb-5">
                <h2 className="text-xl font-semibold">Membres</h2>
                <button
                    type="button"
                    onClick={() => setShowCreateForm((current) => !current)}
                    aria-expanded={showCreateForm}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent-green px-4 py-2.5 text-sm font-semibold text-[#070D0A]"
                >
                    <UserPlus className="h-4 w-4" />
                    {showCreateForm ? 'Fermer' : 'Ajouter'}
                </button>
            </div>

            {showCreateForm && (
                <form onSubmit={createMember} className="mb-5 grid gap-3 rounded-2xl border border-white/10 bg-[#1E293B]/50 p-4 sm:grid-cols-3">
                    <label className="text-sm text-text-muted">
                        Nom complet
                        <input
                            required
                            value={newMember.nom}
                            onChange={(event) => setNewMember((current) => ({ ...current, nom: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#10221C] px-3 py-2 text-text-main"
                        />
                    </label>
                    <label className="text-sm text-text-muted">
                        Téléphone
                        <input
                            required
                            type="tel"
                            value={newMember.telephone}
                            onChange={(event) => setNewMember((current) => ({ ...current, telephone: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#10221C] px-3 py-2 text-text-main"
                        />
                    </label>
                    <label className="text-sm text-text-muted">
                        Statut
                        <select
                            value={newMember.status}
                            onChange={(event) => setNewMember((current) => ({ ...current, status: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#10221C] px-3 py-2 text-text-main"
                        >
                            <option value="nouveau">Nouveau</option>
                            <option value="actif">Actif</option>
                            <option value="inactif">Inactif</option>
                        </select>
                    </label>
                    <button type="submit" disabled={saving} className="rounded-xl bg-accent-green px-4 py-2 font-semibold text-[#070D0A] disabled:opacity-60 sm:col-span-3">
                        {saving ? 'Enregistrement...' : 'Enregistrer le membre'}
                    </button>
                </form>
            )}

            <div className="bg-accent-green/5 border border-white/5 rounded-[20px] flex items-center px-4 h-12 mb-6 shrink-0">
                <Search className="text-accent-green/60 w-5 h-5 mr-2" />
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="bg-transparent border-none text-text-main flex-1 text-[0.95rem] outline-none placeholder-text-muted"
                    placeholder="Rechercher un membre"
                    aria-label="Rechercher un membre"
                />
                <SlidersHorizontal aria-hidden="true" className="ml-3 p-1 w-7 h-7 bg-accent-green/10 rounded-lg text-accent-green" />
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2 mb-4 shrink-0 no-scrollbar" style={{ scrollbarWidth: 'none' }}>
                {filters.map(({ label, value }) => (
                    <Chip key={value} text={label} active={filter === value} onClick={() => setFilter(value)} />
                ))}
            </div>

            <div className="flex flex-col gap-2.5 pb-[90px]">
                {loading ? (
                    <p className="text-text-muted p-4">Chargement des membres...</p>
                ) : error ? (
                    <p role="alert" className="text-text-danger p-4">Impossible de charger les membres : {error}</p>
                ) : visibleMembers.length === 0 ? (
                    <p className="text-text-muted p-4">
                        {members.length ? 'Aucun membre ne correspond à votre recherche.' : 'Aucun membre enregistré pour le moment.'}
                    </p>
                ) : visibleMembers.map((member) => (
                    <MemberCard key={member.id} member={member} onStatusChange={updateStatus} onDelete={deleteMember} />
                ))}
            </div>

            <Link to="/visiteurs" aria-label="Afficher les visiteurs" className="fixed bottom-[90px] md:bottom-10 md:right-14 right-5 w-14 h-14 bg-accent-green rounded-full flex items-center justify-center z-50 text-white shadow-[0_4px_20px_rgba(16,185,129,0.4)] hover:scale-105 transition-transform">
                <ClipboardList className="w-6 h-6" />
            </Link>
        </div>
    );
};

export default Members;
