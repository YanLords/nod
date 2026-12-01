import { useState, type FormEvent } from 'react';
import { apiResponse, responseError } from '../lib/api';
import { shorten } from '../../shared/text.ts';
import { NodGlyph } from './motion';
import { Button, Field, Input, Notice } from './ui';

export function ServerAccess({ onConnected }: { onConnected(): Promise<boolean> }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !key.trim()) return;
    setBusy(true);
    setError('');
    try {
      const response = await apiResponse('/api/access', {
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify({ key: key.trim() }),
      });
      if (!response.ok) {
        const { message } = await responseError(response);
        setError(
          response.status === 401
            ? 'Vérifiez votre jeton et réessayez.'
            : `Could not connect (HTTP ${response.status}): ${shorten(message, 200)}`,
        );
        return;
      }
      if (!(await onConnected())) throw new Error('La session du serveur n’a pas pu être ouverte.');
      setKey('');
    } catch {
      setError('Connexion impossible. Réessayez.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="server-access-page">
      <form
        className="server-access"
        aria-labelledby="server-access-title"
        onSubmit={(event) => void connect(event)}
      >
        <header className="server-access-header">
          <NodGlyph size={72} mode="still" />
          <h1 id="server-access-title">Se connecter à Nod</h1>
          <p>
            Ce serveur fait fonctionner votre assistant. Chaque navigateur et application que vous y
            connectez partage le même chats, files and connected apps.
          </p>
        </header>
        <Field
          label="Authentication token"
          hint="Sur un serveur auto-hébergé, trouvez NOD_AUTH_TOKEN dans son fichier .env. Pour une installation locale depuis les sources, utilisez le lien d’accès affiché au démarrage de Nod."
        >
          <Input
            type="password"
            autoComplete="current-password"
            name="token"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            required
            disabled={busy}
          />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" disabled={busy || !key.trim()}>
          {busy ? 'Connexion…' : 'Connecter'}
        </Button>
        <p className="server-access-note">
          Keep this token private. It gives full access to your assistant.{' '}
          <a
            className="ob-link"
            href="https://nod.n8n.io/docs/deploy/self-host/"
            target="_blank"
            rel="noreferrer"
          >
            Lire le guide d’auto-hébergement
          </a>
        </p>
      </form>
    </main>
  );
}
