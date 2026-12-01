import { Check, Search, UserRoundCheck, UserRoundPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiPost } from '../api';

const visitorFilters = [
    { label: 'Tous', value: 'all' },
    { label: 'À suivre', value: 'pending' },
    { label: 'Devenus membres', value: 'converted' },
];

const Visitors = () => {
    const [visitors, setVisitors] = useState([]);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [convertingId, setConvertingId] = useState(null);

    useEffect(() => {
        let active = true;
        apiGet('/api/visitors')
            .then((data) => {
                if (active) setVisitors(data.visitors || []);
            })
            .catch((requestError) => {
                if (active) setError(requestError.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, []);

    const visibleVisitors = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('fr-FR');
        return visitors.filter((visitor) => {
            const isConverted = Boolean(visitor.converted);
            const matchesFilter = filter === 'all'
                || (filter === 'converted' && isConverted)
                || (filter === 'pending' && !isConverted);
            const fullName = `${visitor.prenom || ''} ${visitor.nom || ''}`.toLocaleLowerCase('fr-FR');
            const matchesSearch = !query
                || fullName.includes(query)
                || (visitor.telephone || '').toLocaleLowerCase('fr-FR').includes(query);
            return matchesFilter && matchesSearch;
        });
    }, [visitors, search, filter]);

    const convertVisitor = async (visitor) => {
        setConvertingId(visitor.id);
        setError('');
        try {
            const result = await apiPost(`/api/visitors/${visitor.id}/convert`, {});
            setVisitors((current) => current.map((item) => (
                item.id === visitor.id ? result.visitor : item
            )));
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setConvertingId(null);
        }
    };

    return (
        <div className="flex flex-col relative min-h-full">
            <div className="flex items-center justify-between gap-3 mb-5">
                <h2 className="text-xl font-semibold">Visiteurs</h2>
                <Link to="/nouveau-visiteur" className="inline-flex items-center gap-2 rounded-xl bg-accent-green px-4 py-2.5 text-sm font-semibold text-[#070D0A]">
                    <UserRoundPlus className="h-4 w-4" />
                    Ajouter
                </Link>
            </div>

            <div className="bg-accent-green/5 border border-white/5 rounded-[20px] flex items-center px-4 h-12 mb-4 shrink-0">
                <Search aria-hidden="true" className="text-accent-green/60 w-5 h-5 mr-2" />
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="bg-transparent border-none text-text-main flex-1 text-[0.95rem] outline-none placeholder-text-muted"
                    placeholder="Rechercher un visiteur"
                    aria-label="Rechercher un visiteur"
                />
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2 mb-4 shrink-0">
                {visitorFilters.map(({ label, value }) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={filter === value}
                        onClick={() => setFilter(value)}
                        className={`border px-4 py-2 rounded-full text-[0.85rem] whitespace-nowrap transition-all ${
                            filter === value
                                ? 'bg-accent-green text-white border-accent-green font-semibold'
                                : 'bg-bg-dark border-[#10563f] text-accent-green hover:bg-white/5'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {error && <p role="alert" className="text-text-danger text-sm mb-3">{error}</p>}

            <div className="flex flex-col gap-3 pb-8">
                {loading ? (
                    <p className="text-text-muted p-4">Chargement des visiteurs...</p>
                ) : visibleVisitors.length === 0 ? (
                    <p className="text-text-muted p-4">
                        {visitors.length ? 'Aucun visiteur ne correspond à votre recherche.' : 'Aucun visiteur enregistré pour le moment.'}
                    </p>
                ) : visibleVisitors.map((visitor) => (
                    <article key={visitor.id} className="bg-[#1E293B]/50 border border-white/5 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate">{[visitor.prenom, visitor.nom].filter(Boolean).join(' ')}</h3>
                            <p className="text-sm text-text-muted">{visitor.telephone}</p>
                            {visitor.wantsToStay && !visitor.converted && (
                                <span className="inline-block mt-2 rounded-full bg-accent-green/15 px-2.5 py-1 text-xs text-accent-green">
                                    À recontacter
                                </span>
                            )}
                        </div>
                        {visitor.converted ? (
                            <span className="inline-flex items-center gap-2 text-sm text-accent-green">
                                <UserRoundCheck className="h-4 w-4" />
                                Membre
                            </span>
                        ) : (
                            <button
                                type="button"
                                disabled={convertingId === visitor.id}
                                onClick={() => convertVisitor(visitor)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-green/40 px-3 py-2 text-sm text-accent-green disabled:opacity-60"
                            >
                                <Check className="h-4 w-4" />
                                {convertingId === visitor.id ? 'Conversion...' : 'Convertir en membre'}
                            </button>
                        )}
                    </article>
                ))}
            </div>
        </div>
    );
};

export default Visitors;
