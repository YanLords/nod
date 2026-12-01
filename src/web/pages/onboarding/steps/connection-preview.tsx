import type { RevealStep } from '../motion';

export const connectionSequence: RevealStep[] = [{ typing: 500 }, { wait: 200 }, { wait: 200 }];

export const emailCopy = {
  introduction:
    'Je suis là pour vous décharger de certaines tâches. Connectez votre e-mail et je parcourrai vos messages récents pour vous proposer quelques tâches que je peux prendre en charge.',
  action: 'Se connecter via Composio',
  note: 'Google ou Microsoft vous demanderont d’autoriser Composio, le service que Nod utilise pour connecter vos applications.',
};

export function ComposioMark({ src = '/logos/composio.svg' }: { src?: string }) {
  return (
    <span
      className="ob-composio"
      aria-hidden="true"
      style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }}
    />
  );
}
