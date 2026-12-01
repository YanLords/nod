import { useState } from 'react';
import type { Connection } from '../../shared/contracts';
import { integrationServices } from '../../shared/integrations';
import { usePageData } from '../hooks/use-page-data';
import { ServiceLogo } from './service-logo';

type Idea = { title: string; when: string; app?: string };

const ideas: Idea[] = [
  { title: 'Rappelez-moi de planifier ma semaine', when: 'Le vendredi' },
  { title: 'Récapitulez le travail de la semaine', when: 'Le vendredi' },
  { title: 'Envoyez-moi un court briefing d’actualité de mon secteur', when: 'Jours ouvrés' },
  { title: 'Surveillez le prix d’un produit et prévenez-moi de la baisse', when: 'Chaque jour' },
  { title: 'Rappelez-moi d’envoyer mes factures', when: 'Chaque mois' },
  { title: 'Vérifiez les sites de mes concurrents pour les actualités', when: 'Chaque semaine' },
  { title: 'Brief me on my day', when: 'Weekday mornings', app: 'googlecalendar' },
  { title: 'Brief me on tomorrow’s meetings', when: 'Every evening', app: 'googlecalendar' },
  { title: 'Montrez-moi ma semaine et mon temps libre', when: 'Le lundi', app: 'googlecalendar' },
  {
    title: 'Préparez-moi pour mon prochain rendez-vous',
    when: 'Chaque heure',
    app: 'googlecalendar',
  },
  { title: 'Listez les e-mails qui attendent ma réponse', when: 'Jours ouvrés', app: 'gmail' },
  { title: 'Summarize today’s important email', when: 'Every evening', app: 'gmail' },
  { title: 'Résumez les fils Slack qui me mentionnent', when: 'Chaque soir', app: 'slack' },
  { title: 'Remind me what’s still open in Notion', when: 'Fridays', app: 'notion' },
  { title: 'Sum up what moved in my Linear issues', when: 'Weekdays', app: 'linear' },
  {
    title: 'Listez les e-mails Outlook qui attendent ma réponse',
    when: 'Jours ouvrés',
    app: 'outlook',
  },
];
const invitations = ['googlecalendar', 'gmail', 'slack', 'notion', 'linear'];

function shuffled<T>(items: T[]) {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [list[index], list[other]] = [list[other]!, list[index]!];
  }
  return list;
}

export function ScheduleIdeas({ first, onAsk }: { first: boolean; onAsk(text: string): void }) {
  const { data: connections } = usePageData<Connection[]>('/api/apps');
  const { data: personal, loading } = usePageData<{ ideas: Idea[] }>('/api/schedules/ideas');
  const [order] = useState(() => shuffled(ideas));
  const connected = new Set(
    (connections ?? []).filter((item) => item.status === 'connected').map((item) => item.slug),
  );
  const missing = connections && invitations.find((app) => !connected.has(app));
  const invite = missing ? order.find((idea) => idea.app === missing) : undefined;
  const mined = (personal?.ideas ?? [])
    .filter(
      (idea) =>
        (!idea.app || connected.has(idea.app)) &&
        idea.title.toLowerCase() !== invite?.title.toLowerCase(),
    )
    .slice(0, 2);
  const titles = new Set(mined.map((idea) => idea.title.toLowerCase()));
  const fixed = order.filter((idea) => !titles.has(idea.title.toLowerCase()));
  const shown = [
    ...mined,
    ...fixed
      .filter((idea) => !idea.app || connected.has(idea.app))
      .sort((a, b) => Number(Boolean(b.app)) - Number(Boolean(a.app)))
      .slice(0, (invite ? 2 : 3) - mined.length),
    ...(invite ? [invite] : []),
  ];
  if (loading && !personal) return null;
  return (
    <section className="schedule-ideas" aria-labelledby="schedule-ideas-title">
      <h2 id="schedule-ideas-title">
        {first ? 'Ou partez d’une idée' : 'Idées pour une autre planification'}
      </h2>
      <div className="task-cards">
        {shown.map((idea) => {
          const app = idea.app && !connected.has(idea.app) ? idea.app : undefined;
          const name = app ? (integrationServices[app]?.name ?? app) : '';
          return (
            <button
              key={idea.title}
              type="button"
              className="task-card"
              onClick={() =>
                onAsk(
                  `${app ? `Aidez-moi à connecter ${name} et à planifier ceci` : 'Aidez-moi à planifier ceci'} : ${idea.title}, ${idea.when.toLowerCase()}. Posez-moi une question à la fois pour tout ce dont vous avez besoin.`,
                )
              }
            >
              <span className="task-title">{idea.title}</span>
              <span className="task-meta">
                {idea.app && <ServiceLogo slug={idea.app} size={16} />}
                <span>{app ? `${idea.when} · Connect ${name}` : idea.when}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
