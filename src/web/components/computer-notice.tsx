import { useEffect, useState } from 'react';
import { Button } from './ui';
import {
  chooseDesktopComputerFolder,
  desktopStatus,
  importDesktopRuntime,
  installDesktopWsl,
  retryDesktopComputer,
  subscribeDesktopStatus,
  type DesktopStatus,
} from '../lib/desktop';

export function ComputerNotice() {
  const [status, setStatus] = useState<DesktopStatus>();
  const [dismissed, setDismissed] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    let received = false;
    const unsubscribe = subscribeDesktopStatus((value) => {
      received = true;
      setStatus(value);
    });
    void desktopStatus()
      ?.then((value) => {
        if (!received) setStatus(value);
      })
      .catch(() => {});
    return unsubscribe;
  }, []);

  const runtime = status?.runtime;
  const message = runtime?.message ?? '';
  if (status?.phase !== 'ready' || runtime?.phase !== 'error' || dismissed === message) return null;

  const [label, action] = runtime.needsWsl
    ? ['Install WSL', installDesktopWsl]
    : runtime.needsStorage
      ? ['Choisir un dossier', chooseDesktopComputerFolder]
      : runtime.needsRuntimeArchive
        ? ['Choisir le pack d’exécution', importDesktopRuntime]
        : ['Réessayer', retryDesktopComputer];

  const act = (action: () => Promise<unknown>) => {
    setBusy(true);
    setFailed(undefined);
    void action()
      .catch((error: Error) => setFailed(error.message))
      .finally(() => setBusy(false));
  };

  return (
    <aside className="desktop-update-toast" role="status" aria-label="Private computer">
      <div className="desktop-update-toast-content">
        <strong>Le navigateur et l’espace de travail de Nod ne sont pas disponibles</strong>
        <p role="alert">{message}</p>
        <p>La discussion, vos applications et vos planifications continuent de fonctionner.</p>
        {failed && <p role="alert">{failed}</p>}
        <div className="desktop-update-toast-actions">
          <Button type="button" size="sm" disabled={busy} onClick={() => act(action)}>
            {busy ? 'Patientez…' : label}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => setDismissed(message)}
          >
            Pas maintenant
          </Button>
        </div>
      </div>
    </aside>
  );
}
