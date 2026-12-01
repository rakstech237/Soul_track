import { ChevronRight, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiGet } from '../api';

const MetricCard = ({ title, value }) => (
    <div className="bg-[#1E293B]/80 backdrop-blur-[12px] border border-[#334155] rounded-[24px] p-3.5 md:p-6 flex flex-col justify-between min-h-[70px] md:min-h-[120px] transition-all duration-[400ms] hover:-translate-y-1.5 hover:shadow-[0_12px_32px_rgba(0,219,122,0.08)] hover:border-accent-green/30">
        <h3 className="text-text-muted text-[0.65rem] md:text-xs font-semibold uppercase tracking-wide mb-1.5 md:mb-4">
            {title}
        </h3>
        <span className="text-[1.4rem] md:text-4xl font-bold leading-none">{value}</span>
    </div>
);

const AlertCard = ({ title, desc }) => (
    <div className="bg-[#1E293B] border border-accent-green/40 rounded-2xl p-2 md:px-5 md:py-4 shrink-0 flex items-center gap-4 transition-all hover:bg-white/5 hover:shadow-lg">
        <div className="w-9 md:w-12 h-9 md:h-12 rounded-full flex items-center justify-center shrink-0 bg-accent-green-dim text-accent-green">
            <UserPlus className="w-4 md:w-5 h-4 md:h-5" />
        </div>
        <div className="flex-1 min-w-0">
            <h4 className="text-[0.85rem] md:text-[0.95rem] font-semibold mb-1">{title}</h4>
            <p className="text-[0.8rem] text-text-muted">{desc}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-text-muted" />
    </div>
);

function formatDay(date) {
    const parsedDate = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsedDate.getTime())
        ? date
        : new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(parsedDate);
}

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState('');
    const [alerts, setAlerts] = useState([]);
    const [alertsLoading, setAlertsLoading] = useState(true);
    const [alertsError, setAlertsError] = useState('');

    useEffect(() => {
        let active = true;
        apiGet('/api/dashboard/stats')
            .then((data) => {
                if (active) setStats(data);
            })
            .catch((error) => {
                if (active) setStatsError(error.message);
            })
            .finally(() => {
                if (active) setStatsLoading(false);
            });

        return () => { active = false; };
    }, []);

    useEffect(() => {
        let active = true;
        apiGet('/api/dashboard/alerts')
            .then((data) => {
                if (active) setAlerts(data.pendingFollowUps || []);
            })
            .catch((error) => {
                if (active) setAlertsError(error.message);
            })
            .finally(() => {
                if (active) setAlertsLoading(false);
            });

        return () => { active = false; };
    }, []);

    const growth = stats?.last7DaysGrowth || [];
    const maxCount = Math.max(1, ...growth.map(({ count }) => Number(count) || 0));
    const points = growth.map(({ date, count }, index) => ({
        date,
        count: Number(count) || 0,
        x: growth.length > 1 ? (600 * index) / (growth.length - 1) : 300,
        y: 130 - ((Number(count) || 0) / maxCount) * 100,
    }));
    const linePath = points.map(({ x, y }, index) => `${index ? 'L' : 'M'}${x},${y}`).join(' ');
    const areaPath = points.length
        ? `${linePath} L${points[points.length - 1].x},160 L${points[0].x},160 Z`
        : '';

    return (
        <div className="flex flex-col gap-3 md:gap-8 flex-1 overflow-hidden h-full">
            <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-5 shrink-0">
                {statsLoading ? (
                    <p className="col-span-2 md:col-span-4 text-text-muted p-4">Chargement des statistiques...</p>
                ) : statsError ? (
                    <p role="alert" className="col-span-2 md:col-span-4 text-text-danger p-4">Erreur de chargement : {statsError}</p>
                ) : (
                    <>
                        <MetricCard title="Visiteurs (semaine)" value={stats?.visitorsThisWeek ?? 0} />
                        <MetricCard title="Visiteurs (mois)" value={stats?.visitorsThisMonth ?? 0} />
                        <MetricCard title="Membres" value={stats?.totalMembers ?? 0} />
                        <MetricCard title="Taux de conversion" value={`${stats?.conversionRate ?? 0}%`} />
                    </>
                )}
            </section>

            <div className="flex flex-col md:grid md:grid-cols-[2fr_1fr] flex-1 gap-3 md:gap-7 overflow-hidden h-full min-h-0">
                <div className="flex-[0.8] md:flex-auto min-h-0 bg-[#1E293B]/60 backdrop-blur-[12px] border border-white/5 rounded-3xl p-3 md:p-6 flex flex-col transition-transform hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(0,0,0,0.3)]">
                    <div className="flex justify-between items-center mb-1 md:mb-6">
                        <h2 className="text-[1.15rem] font-semibold">Croissance — 7 derniers jours</h2>
                    </div>
                    {statsLoading ? (
                        <p className="text-text-muted m-auto">Chargement...</p>
                    ) : statsError ? (
                        <p role="alert" className="text-text-danger m-auto">Graphique indisponible.</p>
                    ) : growth.length === 0 ? (
                        <p className="text-text-muted m-auto">Aucune donnée de croissance disponible.</p>
                    ) : (
                        <div className="w-full flex-1 min-h-[100px]">
                            <svg className="w-full h-full overflow-visible" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Nombre de visiteurs par jour sur les sept derniers jours">
                                <defs>
                                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#1fdb7a" stopOpacity="0.3" />
                                        <stop offset="100%" stopColor="#1fdb7a" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                                {[40, 80, 120].map((y) => (
                                    <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#2a3f32" strokeWidth="1" />
                                ))}
                                <path d={areaPath} fill="url(#chartGrad)" />
                                <path d={linePath} fill="none" stroke="#1fdb7a" strokeWidth="2.5" strokeLinecap="round" />
                                {points.map(({ x, y, count, date }, index) => (
                                    <g key={`${date}-${index}`}>
                                        <circle cx={x} cy={y} r={index === points.length - 1 ? 5 : 4} fill="#1fdb7a" />
                                        <text x={x} y="155" textAnchor="middle" fill="#5a7a65" fontSize="11" fontFamily="inherit">
                                            {formatDay(date)}
                                        </text>
                                        <title>{`${date}: ${count} visiteur${count === 1 ? '' : 's'}`}</title>
                                    </g>
                                ))}
                            </svg>
                        </div>
                    )}
                </div>

                <section className="flex-1 flex flex-col min-h-0">
                    <div className="flex justify-between items-center mb-2 md:mb-5 shrink-0">
                        <h2 className="text-[1.15rem] font-semibold">Suivis à effectuer</h2>
                    </div>
                    <div className="flex flex-col gap-2 md:gap-4 overflow-y-auto pb-2 flex-1">
                        {alertsLoading ? (
                            <p className="text-text-muted">Chargement des suivis...</p>
                        ) : alertsError ? (
                            <p role="alert" className="text-text-danger">Erreur de chargement : {alertsError}</p>
                        ) : alerts.length === 0 ? (
                            <p className="text-text-muted">Aucun suivi en attente.</p>
                        ) : alerts.map((visitor) => (
                            <AlertCard
                                key={visitor.id}
                                title={`${visitor.prenom || ''} ${visitor.nom || ''}`.trim()}
                                desc={visitor.telephone || 'Téléphone non renseigné'}
                            />
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Dashboard;
