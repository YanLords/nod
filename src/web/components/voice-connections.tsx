import { useLayoutEffect, useState } from 'react';
import type { SpeechVoice } from '../../shared/speech';
import { useModelSignIn, useModels } from '../hooks/use-models';
import { Check, ExternalLink, LoaderCircle, RefreshCw } from './icons';
import { modelProviderNames } from '../../shared/models';
import { ModelKeyHelp } from './models';
import { useSettingsDraft } from './settings-drafts';
import { navigate } from '../lib/navigation';
import type { ModelConnection } from '../../shared/models';
import { Button, Dialog, DialogContent, DialogTitle, Field, Input, Notice } from './ui';

export function VoiceConnections({
  voices,
  provider,
  onRefresh,
  onConnected,
  onBusyChange,
  onDirtyChange,
  disabled = false,
}: {
  voices: readonly SpeechVoice[];
  provider: 'elevenlabs' | 'openrouter' | 'openai';
  onRefresh(): Promise<void>;
  onConnected(): void;
  onBusyChange(busy: boolean): void;
  onDirtyChange(dirty: boolean): void;
  disabled?: boolean;
}) {
  const models = useModels();
  const [keyProvider, setKeyProvider] = useState<'elevenlabs' | 'openrouter' | 'openai' | null>(
    null,
  );
  const [key, setKey] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [callback, setCallback] = useState('');
  const [disconnecting, setDisconnecting] = useState<ModelConnection | null>(null);
  const flow = useModelSignIn(models, () => {
    setKey('');
    setCallback('');
    setKeyProvider(null);
    onConnected();
  });
  const busy = models.busy || flow.pending || !!flow.signIn || refreshing;
  const dirty = Boolean(key.trim() || callback.trim());
  useLayoutEffect(() => {
    onBusyChange(busy);
    return () => onBusyChange(false);
  }, [busy, onBusyChange]);
  useLayoutEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
  async function saveKey() {
    if (disabled || busy || !key.trim()) return false;
    const saved = await models.change('/api/models/keys', 'POST', { provider, key: key.trim() });
    if (saved) {
      setKey('');
      setKeyProvider(null);
      onConnected();
    }
    return saved;
  }
  async function completeCallback() {
    if (disabled || flow.pending || models.busy || !callback.trim()) return false;
    const saved = await flow.complete(callback.trim());
    if (saved) setCallback('');
    return saved;
  }
  useSettingsDraft('voice-connection', {
    changes: dirty
      ? [
          {
            label: `${modelProviderNames[provider]} voice connection`,
            before: 'Not saved',
            after: 'Connection details entered',
          },
        ]
      : [],
    busy,
    save: () => (keyProvider ? saveKey() : completeCallback()),
    discard: () => {
      setKey('');
      setCallback('');
      setKeyProvider(null);
      models.setError('');
    },
  });
  function addKey(provider: 'elevenlabs' | 'openrouter' | 'openai') {
    setKey('');
    setCallback('');
    models.setError('');
    setKeyProvider(provider);
  }
  const directConnections =
    models.data?.connections.filter(
      (connection) => connection.provider === provider && connection.method !== 'subscription',
    ) ?? [];
  const eligibleConnections = directConnections.filter(
    (connection) => connection.status === 'connected',
  );
  const selectedConnection = eligibleConnections.find(
    (connection) => connection.id === models.data?.selection?.connectionId,
  );
  const ambiguous = eligibleConnections.length > 1 && !selectedConnection;
  const available = voices.some(
    (voice) =>
      voice.source === provider ||
      (!voice.source &&
        (provider === 'openrouter'
          ? /^(elevenlabs|kokoro):/.test(voice.id)
          : voice.id.startsWith(provider === 'elevenlabs' ? 'elevenlabs-direct:' : 'openai:'))),
  );
  const connected =
    available ||
    models.data?.connections.some(
      (connection) =>
        connection.provider === provider &&
        connection.status === 'connected' &&
        connection.method !== 'subscription',
    );
  return (
    <div className="voice-connections">
      {!models.data && models.loading && !available ? (
        <p className="field-hint" role="status">
          Chargement de la connexion…
        </p>
      ) : (
        (models.data || available) && (
          <section className="voice-connect-option" key={provider}>
            {!connected && (
              <p className="field-hint">
                {provider === 'elevenlabs'
                  ? 'Connectez votre compte ElevenLabs pour utiliser ses voix.'
                  : provider === 'openrouter'
                    ? 'ElevenLabs et d’autres, avec vos crédits OpenRouter.'
                    : 'Connectez-vous avec une clé API OpenAI. Distinct d’une offre ChatGPT.'}
              </p>
            )}
            {connected && keyProvider !== provider && (
              <>
                <p className="voice-connection-status">
                  {available && <Check size={14} aria-hidden="true" />}
                  {available
                    ? `Uses your ${modelProviderNames[provider]} connection`
                    : `No voices are available from your ${modelProviderNames[provider]} connection.`}
                </p>
                {provider === 'elevenlabs' && (
                  <div className="voice-connect-actions">
                    <a
                      className="voice-library-link"
                      href="https://elevenlabs.io/app/voice-library"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Browse voices <ExternalLink size={13} />
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled || (busy && !refreshing) || Boolean(key.trim())}
                      aria-disabled={refreshing || undefined}
                      onClick={() => {
                        if (refreshing) return;
                        setRefreshing(true);
                        void onRefresh().finally(() => setRefreshing(false));
                      }}
                    >
                      <RefreshCw
                        size={14}
                        className={refreshing ? 'voice-preview-loading' : undefined}
                      />
                      Refresh voices
                    </Button>
                  </div>
                )}
              </>
            )}
            {keyProvider !== provider && flow.signIn?.provider !== provider && (
              <div className="voice-connect-actions">
                {provider === 'openrouter' && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={disabled || busy || Boolean(key.trim())}
                    onClick={() => {
                      setKey('');
                      setKeyProvider(null);
                      setCallback('');
                      void flow.connect('openrouter');
                    }}
                  >
                    {flow.pending && !flow.signIn ? (
                      <>
                        <LoaderCircle size={14} className="voice-preview-loading" />
                        Ouverture de la connexion…
                      </>
                    ) : connected ? (
                      'Connecter un autre compte'
                    ) : (
                      'Se connecter avec OpenRouter'
                    )}
                  </Button>
                )}
                <Button
                  type="button"
                  variant={provider === 'openrouter' ? 'ghost' : 'outline'}
                  size="sm"
                  disabled={disabled || busy || Boolean(key.trim())}
                  onClick={() => addKey(provider)}
                >
                  {provider === 'openrouter'
                    ? 'Use API key'
                    : connected
                      ? 'Add API key'
                      : 'Connecter'}
                </Button>
              </div>
            )}
            {directConnections.length > 0 && (
              <div className="voice-connect-manage">
                {directConnections.map((connection) => (
                  <div className="voice-connection-entry" key={connection.id}>
                    <span className="voice-connection-identity" data-analytics-private>
                      <span>
                        {connection.managed
                          ? 'Configurer sur cet appareil'
                          : connection.method === 'oauth'
                            ? connection.label
                            : connection.keyEnding
                              ? `Key …${connection.keyEnding}`
                              : 'Saved key'}
                      </span>
                      <small>
                        {connection.status === 'reconnect'
                          ? 'Reconnectez-vous pour continuer'
                          : connection.status === 'loading'
                            ? 'Chargement de la connexion…'
                            : connection.id === selectedConnection?.id
                              ? 'Selected model connection'
                              : 'Connected'}
                      </small>
                    </span>
                    {!connection.managed && (
                      <div className="voice-connect-actions">
                        {provider === 'openrouter' &&
                          connection.method === 'oauth' &&
                          connection.status === 'reconnect' && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={disabled || busy || Boolean(key.trim())}
                              onClick={() => void flow.connect('openrouter', connection.id)}
                            >
                              Reconnect
                            </Button>
                          )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={disabled || busy || Boolean(key.trim())}
                          onClick={() => setDisconnecting(connection)}
                        >
                          Disconnect
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
                {ambiguous && (
                  <p className="field-hint">
                    {provider === 'elevenlabs' ? (
                      'Gardez une connexion ElevenLabs pour utiliser ses voix.'
                    ) : (
                      <>
                        Choose a {modelProviderNames[provider]} model connection in{' '}
                        <a
                          href="/settings/models"
                          onClick={(event) => {
                            if (
                              event.button ||
                              event.metaKey ||
                              event.ctrlKey ||
                              event.shiftKey ||
                              event.altKey
                            )
                              return;
                            event.preventDefault();
                            navigate('/settings/models');
                          }}
                        >
                          Models
                        </a>
                        , or disconnect extra accounts.
                      </>
                    )}
                  </p>
                )}
              </div>
            )}
            {keyProvider === provider && (
              <form
                className="voice-connect-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveKey();
                }}
              >
                <Field label={`${modelProviderNames[provider]} API key`}>
                  <Input
                    type="password"
                    data-analytics-private
                    value={key}
                    required
                    minLength={8}
                    maxLength={32000}
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                    disabled={disabled || busy}
                    onChange={(event) => setKey(event.target.value)}
                  />
                </Field>
                <ModelKeyHelp provider={provider} />
                {provider === 'elevenlabs' && (
                  <p className="field-hint">
                    Autorisez la lecture Synthèse vocale, Reconnaissance vocale et Voix. Vous pouvez
                    définir une limite de crédit.
                  </p>
                )}
                <div className="voice-connect-actions">
                  <Button type="submit" size="sm" disabled={disabled || busy || !key.trim()}>
                    {models.busy ? 'Connecting…' : 'Connecter'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled || busy}
                    onClick={() => {
                      setKey('');
                      setKeyProvider(null);
                      models.setError('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
            {flow.signIn?.provider === provider && (
              <div className="voice-connect-form">
                <p role="status">Terminez la connexion avec OpenRouter, puis revenez ici.</p>
                <div className="voice-connect-actions">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled || flow.pending || models.busy}
                    onClick={flow.reopen}
                  >
                    Open sign-in <ExternalLink size={14} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled || flow.pending || models.busy}
                    onClick={() => {
                      setCallback('');
                      void flow.cancel();
                    }}
                  >
                    Annuler la connexion
                  </Button>
                </div>
                <details>
                  <summary>Having trouble?</summary>
                  <p className="field-hint">
                    Si le navigateur termine sur une page qui ne se charge pas, collez son adresse
                    complète.
                  </p>
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void completeCallback();
                    }}
                  >
                    <Field label="Callback URL">
                      <Input
                        type="url"
                        data-analytics-private
                        value={callback}
                        required
                        autoComplete="off"
                        spellCheck={false}
                        disabled={disabled || flow.pending || models.busy}
                        onChange={(event) => setCallback(event.target.value)}
                      />
                    </Field>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={disabled || flow.pending || models.busy || !callback.trim()}
                    >
                      {models.busy ? 'Connecting…' : 'Complete sign-in'}
                    </Button>
                  </form>
                </details>
              </div>
            )}
          </section>
        )
      )}
      {models.error && (
        <Notice>
          {models.error}
          {!models.data && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={models.refreshing}
              onClick={() => {
                models.setError('');
                void models.refresh();
              }}
            >
              Réessayer
            </Button>
          )}
        </Notice>
      )}
      <Dialog
        open={disconnecting !== null}
        onOpenChange={(open) => {
          if (!open && !models.busy) setDisconnecting(null);
        }}
      >
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Disconnect {modelProviderNames[provider]}?</DialogTitle>
          <p className="field-hint">
            Les voix et les modèles utilisant cette connexion nécessiteront un autre compte.
          </p>
          {models.error && <Notice>{models.error}</Notice>}
          <div className="dialog-actions">
            <Button
              type="button"
              variant="ghost"
              disabled={models.busy}
              onClick={() => setDisconnecting(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={models.busy}
              onClick={() => {
                if (!disconnecting) return;
                void models
                  .change(`/api/models/connections/${disconnecting.id}`, 'DELETE')
                  .then((removed) => {
                    if (removed) {
                      setDisconnecting(null);
                      void onRefresh();
                    }
                  });
              }}
            >
              Disconnect
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
