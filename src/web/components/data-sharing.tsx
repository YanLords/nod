import type { ReactNode } from 'react';
import {
  ArrowUpRight,
  ChartColumn,
  Globe2,
  LockKeyhole,
  MessageSquareText,
  type IconComponent,
} from './icons';
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from './ui';

const detailsUrl = 'https://nod.n8n.io/docs/trust/privacy/';

function Item({
  icon: Icon,
  title,
  state,
  children,
}: {
  icon: IconComponent;
  title: string;
  state?: string;
  children: ReactNode;
}) {
  return (
    <li>
      <Icon size={20} aria-hidden="true" />
      <div>
        <p className="data-sharing-title">
          <strong>{title}</strong>
          {state && <span>{state}</span>}
        </p>
        <p>{children}</p>
      </div>
    </li>
  );
}

const state = (on: boolean) => (on ? 'On' : 'Off');

export function DataSharing({
  usage,
  traces,
  className,
}: {
  usage?: boolean;
  traces?: boolean;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={className}>
          Comment Nod utilise vos données
        </button>
      </DialogTrigger>
      <DialogContent className="data-sharing">
        <DialogTitle>Comment Nod utilise vos données</DialogTitle>
        <DialogDescription>
          Ces interrupteurs contrôlent les données d’utilisation et les traces de conversation. Les
          services connectés reçoivent les données dont ils ont besoin pour accomplir votre travail.
        </DialogDescription>
        <ul>
          {usage !== undefined && (
            <Item icon={ChartColumn} title="Données d’utilisation" state={state(usage)}>
              Activées par défaut pour les nouveaux propriétaires. Votre choix enregistré reste
              inchangé. Utilisation des fonctions, types de tâches, échecs, choix fixes de « Vous »
              et réponses aux enquêtes. Les réponses aux enquêtes sont envoyées telles que saisies
              et peuvent contenir des données personnelles. Les messages de discussion et la mémoire
              en sont exclus. Les données d’utilisation comprennent aussi des détails du navigateur,
              la taille des écrans et des identifiants de session et de fenêtre d’analyse. Elles ne
              contiennent ni enregistrements d’écran ni rejeux de session. Votre e-mail nécessite un
              consentement distinct.
            </Item>
          )}
          {traces !== undefined && (
            <Item icon={MessageSquareText} title="Traces de conversation" state={state(traces)}>
              Désactivées par défaut pour les nouveaux propriétaires. Avec le service de traces par
              défaut de n8n, l’équipe Nod peut consulter les conversations et les résultats des
              applications. Un service de traces personnalisé les envoie à son exploitant. Nod
              supprime les données personnelles qu’il reconnaît. Les traces peuvent tout de même
              vous identifier. Les traces incluent un identifiant d’analyse stable dès que le
              partage des traces est activé, même si le partage d’utilisation est désactivé. Il
              relie les traces entre elles d’une conversation à l’autre. Il peut aussi les relier
              aux données d’utilisation enregistrées, aux choix « Vous » et à un e-mail donné avec
              consentement pour recevoir des mises à jour. Le service par défaut de n8n les conserve
              pendant 14 jours et ne les utilise jamais pour entraîner des modèles d’IA.
            </Item>
          )}
          <Item icon={Globe2} title="Vos modèles et applications connectées">
            Vos services de modèles reçoivent votre conversation et ce que Nod lit. Par défaut, les
            appels d’applications gérés passent par le service de connexion de n8n et par Composio,
            y compris le contenu des e-mails.
          </Item>
          <Item icon={LockKeyhole} title="Mots de passe et cartes enregistrés">
            Chiffrés dans le coffre sur votre ordinateur ou serveur Nod. Nod saisit les valeurs
            secrètes sur les sites pour les connexions et les paiements que vous autorisez. Les
            outils qui saisissent des valeurs enregistrées ne les renvoient pas au modèle. Le
            contenu privé visible dans les captures d’écran peut tout de même atteindre vos services
            de modèles.
          </Item>
        </ul>
        <p>
          Lorsque la rétention zéro donnée de Composio est activée, elle limite les journaux
          d’exécution couverts. Les applications de connexion de Composio elles-mêmes exigent une
          offre Composio Enterprise pour cette couverture. Composio traite toujours les appels et
          conserve des métadonnées. Les requêtes de recherche d’outils, les fichiers et les
          événements déclencheurs suivent des règles distinctes.
        </p>
        <p>
          Les services par défaut de n8n stockent les données d’utilisation et les traces dans l’UE.
          Les services de traces personnalisés suivent les règles de stockage et de conservation de
          leur exploitant.
        </p>
        <p>
          Lorsque le partage d’utilisation est activé et que vous avez consenti aux mises à jour,
          les services par défaut de n8n relient votre adresse e-mail et votre trace de consentement
          aux données d’utilisation dans PostHog (UE). Le service d’inscription par défaut envoie
          aussi l’adresse et les données d’inscription à Customer.io, aux États-Unis. L’inscription
          comprend aussi les choix fixes « Vous » seulement si vous les avez partagés avec succès.
          Une inscription échouée peut laisser des données dans l’un ou l’autre service.
        </p>
        <p>
          Désactiver un interrupteur arrête les nouveaux envois pour ce réglage. Un envoi déjà en
          cours peut se terminer. Demandez à n8n de supprimer les données envoyées à ses services.
          Pour un service de traces personnalisé, contactez son exploitant.
        </p>
        <div className="data-sharing-actions">
          <a href={detailsUrl} target="_blank" rel="noreferrer">
            Full details <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <DialogClose asChild>
            <Button>Got it</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
