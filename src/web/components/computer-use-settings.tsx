import { useState } from 'react';
import { KeepOutList } from './keep-out-list';
import { Button, Notice, Switch } from './ui';
import { api, errorMessage, post } from '../lib/api';
import { usePageData } from '../hooks/use-page-data';

type Permission = 'granted' | 'denied' | 'not_required' | 'unknown';
type Status = {
  available: boolean;
  platform: string;
  enabled: boolean;
  keptOut: string[];
  permissions: {
    accessibility: Permission;
    screen: Permission;
    ready: boolean;
    sandboxed: boolean;
  };
};
const path = '/api/computer-use';
const permissionText = {
  accessibility: {
    label: 'Accessibility',
    hint: 'Permet à Nod de lire les fenêtres des applications et d’appuyer sur leurs commandes.',
  },
  screen: {
    label: 'Screen Recording',
    hint: 'Permet à Nod de capturer une fenêtre d’application lorsque ses commandes ne suffisent pas.',
  },
} as const;

export function ComputerUseSettings() {
  const { data, error: loadError, update, refresh } = usePageData<Status>(path);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!data)
    return loadError ? (
      <section className="account-region">
        <Notice>{loadError}</Notice>
        <Button variant="secondary" size="sm" onClick={() => void refresh()}>
          Réessayer
        </Button>
      </section>
    ) : null;
  if (!data.available)
    return (
      <section className="account-region">
        <p className="field-hint">
          L’usage de l’ordinateur fonctionne dans l’application de bureau Nod.
        </p>
      </section>
    );

  async function save(request: () => Promise<Status>) {
    setBusy(true);
    setError('');
    try {
      const saved = await request();
      update(() => saved);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const mac = data.platform === 'darwin';
  const label = mac
    ? 'Autoriser Nod à utiliser les applications sur ce Mac'
    : 'Autoriser Nod à utiliser les applications sur cet ordinateur';
  const fileManager = mac
    ? 'Finder'
    : data.platform === 'win32'
      ? 'File Explorer'
      : 'file managers';
  const permissions = (['accessibility', 'screen'] as const).filter(
    (which) => data.permissions[which] !== 'not_required' && (mac || which === 'accessibility'),
  );

  return (
    <>
      <section className="account-region">
        <div className="account-preference-row">
          <span>{label}</span>
          <Switch
            checked={data.enabled}
            disabled={busy}
            aria-label={label}
            onCheckedChange={(enabled) =>
              void save(() =>
                api<Status>(path, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
              )
            }
          />
        </div>
        <p className="field-hint">
          Expérimental. Nod ouvre une application uniquement lorsque votre demande la nomme ou en a
          besoin, et demande avant une étape qui envoie, écrase, supprime ou achète quoi que ce
          soit. Les navigateurs et les éditeurs de code stay view-only; known terminals, system
          settings, {fileManager} and password managers are never used. To keep Nod out of any other
          app, tell Nod.
        </p>
      </section>
      {data.enabled && data.platform === 'linux' && !data.permissions.ready && (
        <section className="account-region">
          <p className="field-hint">
            {data.permissions.sandboxed
              ? 'L’usage de l’ordinateur ne fonctionne pas encore dans l’application Flatpak : son bac à sable ne peut pas atteindre les autres applications.'
              : 'Nod ne peut pas joindre le service d’accessibilité de cet ordinateur. Sous Linux, installez at-spi2-core, activez les technologies d’assistance dans les réglages d’accessibilité de votre bureau, puis déconnectez-vous et reconnectez-vous.'}
          </p>
        </section>
      )}
      {data.enabled &&
        permissions.map((which) => (
          <section key={which} className="account-region">
            <div className="account-preference-row">
              <span>{permissionText[which].label}</span>
              {data.permissions[which] === 'granted' ? (
                <span className="field-hint">Allowed</span>
              ) : !mac ? (
                <span className="field-hint">Not available</span>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void save(() => post<Status>(`${path}/permission`, { which }))}
                >
                  Allow
                </Button>
              )}
            </div>
            <p className="field-hint">
              {permissionText[which].hint}
              {mac && data.permissions[which] !== 'granted' && (
                <>
                  {
                    ' macOS ouvre Réglages Système, Confidentialité et sécurité ; activez Nod ici, puis revenez.'
                  }
                  {which === 'screen' &&
                    ' Si vous l’avez déjà activé, quittez et rouvrez Nod ; macOS ne l’applique qu’après un redémarrage.'}
                </>
              )}
            </p>
          </section>
        ))}
      {data.keptOut.length > 0 && (
        <section className="account-region">
          <KeepOutList
            title="Kept out of computer use"
            hint="Nod n’utilise jamais ces applications. Demandez à Nod d’en ajouter une ; vous seul pouvez la retirer ici."
            items={data.keptOut}
            removeLabel={(bundle) => `Let Nod use ${bundle} again`}
            disabled={busy}
            onRemove={(bundle) =>
              void save(() =>
                api<Status>(`${path}/keep-out`, {
                  method: 'DELETE',
                  body: JSON.stringify({ bundle }),
                }),
              )
            }
          />
        </section>
      )}
      {error && <Notice onDismiss={() => setError('')}>{error}</Notice>}
    </>
  );
}
