import { PageTitle } from '../components/page-title';
import { useEffect, useId, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CircleCheck,
  ExternalLink,
  Settings,
  Unlink,
  UserRound,
} from '../components/icons';
import { IntegrationCard } from '../components/integration-card';
import { TelegramLink, TelegramSetup } from '../components/telegram-setup';
import { WhatsAppSetup } from '../components/whatsapp-setup';
import type { ChannelProvider, ChannelSetupSummary } from '../../shared/contracts';
import { telegramState, useChannelSettings } from '../hooks/use-channel-settings';
import { channelSetupBody, telegramBotUrl } from '../lib/secondary-pages';
import { formatDateTime } from '../lib/date-format';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Loading,
  Notice,
} from '../components/ui';

const providers = [
  {
    id: 'telegram' as const,
    name: 'Telegram',
    description: 'Écrivez à Nod dans une conversation privée avec votre bot.',
  },
  {
    id: 'whatsapp' as const,
    name: 'WhatsApp',
    description: 'Discutez avec Nod dans WhatsApp.',
  },
];
const channelStatus = {
  'needs-setup': 'À configurer',
  'coming-soon': 'Bientôt disponible',
  'connection-failed': 'Échec de la connexion',
  connecting: 'Connexion en cours',
};
const whatsappSteps = [
  'Avant de commencer',
  'Choisir les numéros',
  'Vérifier votre application professionnelle',
  'Configurer la livraison des messages',
];

function ExternalLinkText({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="channel-external-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ExternalLink size={16} />
    </a>
  );
}

function TelegramChat({ url }: { url: string }) {
  const [phone, setPhone] = useState(false);
  const id = useId();
  return (
    <section className="channel-chat" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>Discuter depuis Telegram</h3>
      <div className="channel-chat-actions">
        <Button asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            Ouvrir sur cet ordinateur
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        </Button>
        <Button
          variant="outline"
          aria-expanded={phone}
          aria-controls={`${id}-phone`}
          onClick={() => setPhone((value) => !value)}
        >
          Scanner avec le téléphone
        </Button>
      </div>
      <div className="channel-chat-phone" id={`${id}-phone`} hidden={!phone}>
        <div className="channel-chat-qr" data-analytics-private>
          <QRCodeSVG
            value={url}
            size={160}
            marginSize={4}
            level="M"
            role="img"
            title="Ouvrir votre bot Telegram sur votre téléphone"
          />
        </div>
        <p>Scannez avec l’appareil photo de votre téléphone pour ouvrir ce bot dans Telegram.</p>
      </div>
    </section>
  );
}

function ChannelSetupStep({
  step,
  fields,
  onField,
  policy,
  onPolicy,
}: {
  step: number;
  fields: Record<string, string>;
  onField(name: string, value: string): void;
  policy: boolean;
  onPolicy(value: boolean): void;
}) {
  const field = (name: string) => ({
    value: fields[name] ?? '',
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onField(name, event.target.value),
  });
  if (step === 0)
    return (
      <>
        <p>
          Utilisez un numéro professionnel avec l’API Cloud WhatsApp de Meta. Cela ne connecte pas
          votre personal WhatsApp inbox.
        </p>
        <ul className="channel-requirements">
          <li>Une application Meta avec WhatsApp activé</li>
          <li>Un numéro d’envoi professionnel et ses identifiants</li>
          <li>Un rappel HTTPS public pour les messages</li>
        </ul>
        <p>
          Les réponses sont possibles pendant 24 heures après votre message. Les messages proactifs
          différés ne sont pas supported.
        </p>
        <label className="channel-policy">
          <Checkbox
            checked={policy}
            required
            onChange={(event) => onPolicy(event.target.checked)}
          />
          <span>
            I have checked that my use is allowed under the{' '}
            <ExternalLinkText href="https://www.whatsapp.com/legal/business-solution-terms">
              current WhatsApp terms
            </ExternalLinkText>
            .
          </span>
        </label>
      </>
    );
  if (step === 1)
    return (
      <>
        <Field
          label="Identifiant du numéro professionnel"
          hint="Retrouvez l’identifiant d’envoi dans la configuration de l’API WhatsApp de Meta. Ce n’est pas le numéro lui-même."
        >
          <Input
            inputMode="numeric"
            pattern="[0-9]+"
            required
            autoFocus
            {...field('phoneNumberId')}
          />
        </Field>
        <Field
          label="Votre numéro WhatsApp"
          hint="Chiffres au format international, sans +. Seuls les messages de ce numéro sont acceptés."
        >
          <Input
            inputMode="tel"
            pattern="[0-9]{7,15}"
            placeholder="351910000000"
            required
            {...field('allowedNumber')}
          />
        </Field>
      </>
    );
  if (step === 2)
    return (
      <>
        <p>
          Copiez-les depuis votre application Meta. Ils restent hors de la discussion et sont
          chiffrés à l’enregistrement.
        </p>
        <Field label="Jeton d’accès professionnel">
          <Input type="password" autoComplete="off" required autoFocus {...field('accessToken')} />
        </Field>
        <Field label="Secret de l’application Meta">
          <Input type="password" autoComplete="off" required {...field('appSecret')} />
        </Field>
      </>
    );
  return (
    <>
      <p>
        Utilisez ces mêmes réglages de rappel dans Meta, puis abonnez l’application aux messages.
        Exposez uniquement this route; keep the rest of Nod private.
      </p>
      <Field
        label="Rappel HTTPS public"
        hint="Vous pouvez laisser ce champ vide et terminer la configuration plus tard."
      >
        <Input
          type="url"
          pattern="https://.*"
          placeholder="https://your-domain.example/api/webhooks/whatsapp"
          autoFocus
          {...field('webhookUrl')}
        />
      </Field>
      <Field
        label="Jeton de vérification du webhook"
        hint="Choisissez 16 à 256 lettres, chiffres, tirets bas ou tirets. Utilisez le même jeton dans Meta ; il ne sera plus affiché."
      >
        <Input
          type="password"
          autoComplete="off"
          minLength={16}
          maxLength={256}
          pattern="[A-Za-z0-9_-]{16,256}"
          required
          {...field('verifyToken')}
        />
      </Field>
    </>
  );
}

function ChannelCard({
  provider,
  setup,
  configured,
  connected,
  busy,
  onConnect,
  onPair,
  onReconnect,
  available,
  error,
  lastMessageAt,
}: {
  provider: (typeof providers)[number];
  setup?: ChannelSetupSummary;
  configured: boolean;
  connected: boolean;
  busy: boolean;
  onConnect(): void;
  onPair(): void;
  onReconnect(): void;
  available?: boolean;
  error?: string;
  lastMessageAt?: string | null;
}) {
  const comingSoon = 'comingSoon' in provider;
  const needsDelivery = Boolean(
    setup?.enabled &&
    (setup.webhookStatus === 'registration_pending' ||
      (setup.mode === 'webhook' && setup.webhookStatus !== 'registered')),
  );
  const needsPairing = Boolean(
    setup?.enabled &&
    ((provider.id === 'telegram' && !setup.allowedUserId) ||
      (setup.mode === 'linked' && setup.connectionState !== 'connected')),
  );
  const retrying =
    setup?.mode === 'linked' &&
    (setup.connectionState === 'connecting' || setup.connectionState === 'disconnected');
  const status: keyof typeof channelStatus | null = connected
    ? retrying
      ? 'connecting'
      : setup?.connectionState === 'awaiting_scan'
        ? 'needs-setup'
        : available === false
          ? 'connection-failed'
          : needsDelivery || needsPairing || !configured
            ? 'needs-setup'
            : null
    : comingSoon
      ? 'coming-soon'
      : null;
  const reconnect = setup?.enabled ? (
    <Button
      variant="outline"
      size="sm"
      aria-label={`Reconnect ${provider.name}`}
      disabled={busy}
      onClick={onReconnect}
    >
      Reconnecter
    </Button>
  ) : null;
  return (
    <IntegrationCard
      id={`channel-${provider.id}`}
      className="channel-option"
      name={provider.name}
      logo={<img src={`/logos/${provider.id}.svg`} alt="" width={24} height={24} />}
      description={provider.description}
      detail={
        [
          setup?.managed ? 'Géré par votre serveur.' : '',
          error ||
            (connected && !needsDelivery && !needsPairing && lastMessageAt !== undefined
              ? lastMessageAt
                ? `Last message from you: ${formatDateTime(lastMessageAt)}.`
                : 'Aucun message de votre part pour l’instant.'
              : ''),
        ]
          .filter(Boolean)
          .join(' ') || undefined
      }
      badge={
        status && (
          <span className="channel-chip" data-status={status}>
            {channelStatus[status]}
          </span>
        )
      }
      actions={
        setup?.managed ? (
          reconnect
        ) : connected ? (
          <div className="channel-account-actions">
            {reconnect}
            {provider.id === 'telegram' && (needsDelivery || needsPairing) ? (
              <Button variant="outline" size="sm" disabled={busy} onClick={onPair}>
                {needsDelivery ? 'Réessayer la connexion' : 'Terminer la configuration'}
                <ArrowRight size={16} />
              </Button>
            ) : needsDelivery ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={busy}>
                    Terminer la configuration
                    <ArrowRight size={16} />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogTitle>Finish {provider.name} setup</DialogTitle>
                  <DialogDescription>
                    {setup?.webhookStatus === 'registration_pending'
                      ? 'Redémarrez Nod pour réessayer la configuration enregistrée.'
                      : 'Terminez le rappel dans Meta et abonnez-vous aux messages.'}
                  </DialogDescription>
                  {setup?.webhookUrl && (
                    <div className="channel-delivery-address">
                      <span>URL de rappel</span>
                      <code>{setup.webhookUrl}</code>
                    </div>
                  )}
                  {setup?.webhookStatus !== 'registration_pending' && (
                    <p>
                      Utilisez le jeton de vérification enregistré lors de la connexion de ce canal.
                    </p>
                  )}
                </DialogContent>
              </Dialog>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              data-manage-channel={provider.id}
              title={`Manage ${provider.name}`}
              aria-label={`Manage ${provider.name}`}
              disabled={busy}
              onClick={onConnect}
            >
              <Settings size={16} aria-hidden="true" />
            </Button>
          </div>
        ) : (
          !comingSoon && (
            <Button
              variant="outline"
              size="sm"
              className="channel-connect"
              aria-label={`Connect ${provider.name}`}
              data-connect-channel={provider.id}
              disabled={busy}
              onClick={onConnect}
            >
              Connecter
            </Button>
          )
        )
      }
    />
  );
}

export function Channels() {
  const [editing, setEditing] = useState<ChannelProvider | null>(null);
  const {
    data,
    settings,
    error,
    setError,
    loadError,
    loading,
    busy,
    pairingUrl,
    setPairingUrl,
    load,
    save,
    pairingLink,
    remove,
    reconnect,
  } = useChannelSettings({
    watchTelegram: editing === 'telegram',
    watchWhatsApp: editing === 'whatsapp',
  });
  const [step, setStep] = useState(0);
  const [fields, setFields] = useState<Record<string, string>>({});
  const whatsappCloud = fields.connection === 'cloud';
  const [policy, setPolicy] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [removing, setRemoving] = useState<ChannelProvider | null>(null);
  const [removeError, setRemoveError] = useState('');
  const page = useRef<HTMLDivElement>(null);
  const removeTrigger = useRef<HTMLButtonElement | null>(null);
  const setupTrigger = useRef<HTMLButtonElement | null>(null);
  const manageTitle = useRef<HTMLHeadingElement>(null);
  const removeProvider = useRef<ChannelProvider | null>(null);
  const channels = providers.map((provider) => {
    const setup = settings?.channels.find((item) => item.provider === provider.id);
    const live = data?.channels.find((item) => item.provider === provider.id);
    const configured = Boolean(
      data?.channels.some((item) => item.provider === provider.id && item.status === 'configured'),
    );
    return {
      provider,
      setup,
      configured,
      connected: Boolean(setup?.enabled || configured),
      available: live?.available,
      error: live?.error,
      lastMessageAt: live?.lastMessageAt,
    };
  });
  const telegramSetup = channels[0].setup;
  const telegramStatus = telegramState(telegramSetup);
  const telegramUrl = telegramBotUrl(telegramSetup?.accountHandle);
  const telegramWaiting = editing === 'telegram' && telegramStatus.waiting;
  const telegramStage =
    editing !== 'telegram'
      ? ''
      : [
          telegramSetup?.enabled,
          telegramSetup?.webhookStatus,
          telegramSetup?.allowedUserId,
          telegramWaiting,
          pairingUrl,
        ].join(':');
  const connected = channels.filter((channel) => channel.connected);
  const available = channels.filter((channel) => !channel.connected);
  useEffect(() => {
    if (telegramStage)
      document
        .querySelector<HTMLElement>('[role="dialog"] [data-telegram-primary]')
        ?.focus({ preventScroll: true });
  }, [telegramStage]);
  function close() {
    setEditing(null);
    setFields({});
    setPolicy(false);
    setStep(0);
    setError('');
    setPairingUrl(null);
  }
  useEffect(() => {
    if (!settings?.ready) return;
    const openRequested = () => {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('connect')) return;
      const requested = providers.find(({ id }) => id === url.searchParams.get('connect'))?.id;
      url.searchParams.delete('connect');
      window.history.replaceState(
        window.history.state,
        '',
        `${url.pathname}${url.search}${url.hash}`,
      );
      if (requested) open(requested);
    };
    openRequested();
    window.addEventListener('popstate', openRequested);
    return () => window.removeEventListener('popstate', openRequested);
  }, [settings?.ready]);
  function open(provider: ChannelProvider) {
    setupTrigger.current =
      document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    setFields({});
    setPolicy(false);
    setError('');
    setStep(0);
    setEditing(provider);
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || busy || !settings?.ready) return;
    if (editing === 'whatsapp' && whatsappCloud && step < whatsappSteps.length - 1) {
      setStep((value) => value + 1);
      return;
    }
    const provider = editing;
    const result = await save(provider, channelSetupBody(provider, fields, policy));
    if (provider === 'telegram') {
      if (result.ok && telegramState(result.channel).paired) close();
      else if (result.ok || result.channel?.enabled) setFields({});
    } else if (result.ok) close();
  }
  async function newTelegramLink() {
    if (busy || !settings?.ready) return;
    if (!(await pairingLink('telegram'))) return;
    setFields({});
    setEditing('telegram');
  }
  async function resumeTelegram() {
    if (busy || resuming) return;
    setupTrigger.current =
      document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    setError('');
    setEditing('telegram');
    setResuming(true);
    try {
      const latest = await load();
      if (!latest?.ready) return;
      const state = telegramState(
        latest.channels.find((channel) => channel.provider === 'telegram'),
      );
      if (state.saved && !state.paired && !state.waiting) await newTelegramLink();
    } finally {
      setResuming(false);
    }
  }
  async function disconnect() {
    const provider = removing;
    if (!provider || busy) return;
    setRemoveError('');
    const failure = await remove(provider);
    if (failure === '') {
      setRemoving(null);
      close();
    } else if (failure) setRemoveError(failure);
  }
  function confirmDisconnect(provider: ChannelProvider) {
    removeTrigger.current =
      document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    removeProvider.current = provider;
    setRemoveError('');
    setRemoving(provider);
  }
  const selected = channels.find((channel) => channel.provider.id === editing);
  const managing = Boolean(
    selected?.setup?.enabled &&
    !whatsappCloud &&
    (editing === 'telegram' ? telegramStatus.paired : selected.setup.mode !== 'linked'),
  );
  function cards(items: typeof channels) {
    return (
      <div className="channel-options">
        {items.map((channel) => (
          <ChannelCard
            key={channel.provider.id}
            {...channel}
            busy={busy || resuming || (!settings?.ready && !channel.setup?.managed)}
            onConnect={() => open(channel.provider.id)}
            onPair={() =>
              channel.provider.id === 'whatsapp' ? open('whatsapp') : void resumeTelegram()
            }
            onReconnect={async () => {
              if ((await reconnect(channel.provider.id)) && channel.setup?.mode === 'linked')
                open('whatsapp');
            }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="content-page secondary-page channels-page" ref={page}>
      <header className="page-heading secondary-heading">
        <PageTitle path="/channels" />
        <p className="channel-runtime-note">
          Nod doit être lancé pour recevoir des messages. Si Nod tourne sur cet ordinateur,
          gardez-le éveillé.
        </p>
      </header>
      {(error || loadError) && !editing && <Notice>{error || loadError}</Notice>}
      {loadError && !editing && (
        <Button variant="outline" size="sm" disabled={loading || busy} onClick={() => void load()}>
          {loading ? 'Nouvel essai…' : 'Réessayer le chargement'}
        </Button>
      )}
      {data?.error && !data.channels.some((channel) => channel.error === data.error) && (
        <Notice>{data.error}</Notice>
      )}
      {settings && !settings.ready && (
        <Notice>
          Le coffre de clés sécurisé doit être configuré localement avant d’enregistrer un canal.
        </Notice>
      )}
      {!data || !settings ? (
        loading ? (
          <Loading label="Vérification des canaux…" />
        ) : null
      ) : (
        <>
          {connected.length > 0 && (
            <section className="channels-group" aria-labelledby="channels-connected">
              <h2 id="channels-connected">Vos canaux</h2>
              {cards(connected)}
            </section>
          )}
          {available.length > 0 && (
            <section className="channels-group" aria-labelledby="channels-available">
              <h2 id="channels-available">{connected.length ? 'More' : 'Available'}</h2>
              {cards(available)}
            </section>
          )}
        </>
      )}
      <Dialog
        open={Boolean(removing)}
        onOpenChange={(value) => {
          if (!value && !busy) setRemoving(null);
        }}
      >
        <DialogContent
          className="channel-remove-dialog"
          aria-busy={busy}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document
              .querySelector<HTMLButtonElement>('[data-keep-channel]')
              ?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const trigger = removeTrigger.current;
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
            else
              (
                document.querySelector<HTMLButtonElement>('[data-channel-disconnect]') ??
                page.current?.querySelector<HTMLButtonElement>(
                  `[data-connect-channel="${removeProvider.current}"]`,
                ) ??
                document.querySelector<HTMLElement>('#workspace')
              )?.focus({ preventScroll: true });
          }}
        >
          <DialogTitle>
            Déconnecter {removing === 'whatsapp' ? 'WhatsApp' : 'Telegram'} ?
          </DialogTitle>
          <DialogDescription>
            Nod ne recevra plus de messages ici. Vous pourrez vous reconnecter plus tard.
          </DialogDescription>
          {removeError && <Notice>{removeError}</Notice>}
          <div className="channel-remove-actions">
            <Button
              data-keep-channel
              variant="outline"
              disabled={busy}
              onClick={() => setRemoving(null)}
            >
              Rester connecté
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void disconnect()}>
              {busy ? 'Déconnexion…' : 'Déconnecter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(editing) && !removing}
        onOpenChange={(value) => {
          if (!value && !busy && !resuming) close();
        }}
      >
        <DialogContent
          className={
            managing ? 'channel-wizard app-manage-dialog channel-manage-dialog' : 'channel-wizard'
          }
          {...(managing ? { 'aria-describedby': undefined } : {})}
          onOpenAutoFocus={(event) => {
            if (!managing) return;
            event.preventDefault();
            manageTitle.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (removing) return;
            const trigger = setupTrigger.current;
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
            else
              (
                page.current?.querySelector<HTMLElement>(
                  '[data-manage-channel], [data-connect-channel]',
                ) ?? document.querySelector<HTMLElement>('#workspace')
              )?.focus({ preventScroll: true });
          }}
        >
          {managing ? (
            <>
              <div className="dialog-heading app-manage-heading">
                <img src={`/logos/${editing}.svg`} alt="" width={28} height={28} />
                <DialogTitle ref={manageTitle} tabIndex={-1}>
                  {selected?.provider.name}
                </DialogTitle>
              </div>
              <div className="compact-account" data-analytics-private>
                <span className="app-account-avatar" aria-hidden="true">
                  {editing === 'telegram' ? <Bot size={18} /> : <UserRound size={18} />}
                </span>
                <div className="compact-account-details">
                  <span className="compact-account-name">
                    {selected?.setup?.accountName ||
                      selected?.setup?.accountHandle ||
                      'Votre compte'}
                  </span>
                  {selected?.setup?.accountName && selected.setup.accountHandle && (
                    <span className="compact-account-email">{selected.setup.accountHandle}</span>
                  )}
                  <span className="app-account-status">
                    <CircleCheck size={12} aria-hidden="true" />
                    Connecté
                  </span>
                </div>
                <div className="app-account-actions">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="account-disconnect"
                    data-channel-disconnect
                    aria-label={`Disconnect ${selected?.provider.name}`}
                    title={`Disconnect ${selected?.provider.name}`}
                    disabled={busy}
                    onClick={() => confirmDisconnect(editing!)}
                  >
                    <Unlink size={16} aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {editing === 'telegram' && (
                <div className="channel-authorized-account" data-analytics-private>
                  <span className="app-account-avatar" aria-hidden="true">
                    <UserRound size={18} />
                  </span>
                  <div className="compact-account-details">
                    <span className="channel-identity-label">Allowed account</span>
                    <span className="compact-account-name">
                      {telegramSetup?.pairedUser || 'Votre compte Telegram'}
                    </span>
                    {telegramSetup?.pairedUsername && (
                      <span className="compact-account-email">
                        @{telegramSetup.pairedUsername.replace(/^@/, '')}
                      </span>
                    )}
                  </div>
                </div>
              )}
              {editing === 'telegram' &&
                !telegramSetup?.managed &&
                (telegramStatus.waiting && pairingUrl ? (
                  <TelegramLink url={pairingUrl} title="Scanner pour lier un autre compte Telegram">
                    Ouvrez le bot depuis le compte que vous voulez utiliser et appuyez sur{' '}
                    <strong>Démarrer</strong>. Il remplace le compte actuel. Le code est valable 15
                    minutes.
                  </TelegramLink>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void pairingLink('telegram')}
                  >
                    Lier un autre compte
                  </Button>
                ))}
              {editing === 'telegram' && telegramUrl ? (
                <TelegramChat key={telegramUrl} url={telegramUrl} />
              ) : editing === 'whatsapp' ? (
                <div className="dialog-actions app-manage-actions">
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      setFields({ connection: 'cloud' });
                      setStep(0);
                      setPolicy(false);
                    }}
                  >
                    Mettre à jour la connexion
                  </Button>
                </div>
              ) : null}
            </>
          ) : editing === 'telegram' ? (
            <>
              <DialogTitle className="channel-wizard-title">
                <img src="/logos/telegram.svg" alt="" width={24} height={24} />
                {telegramStatus.paired ? 'Telegram' : 'Connecter Telegram'}
              </DialogTitle>
              <DialogDescription>
                Nod ne répond que dans votre conversation privée avec le bot, pas dans les groupes.
              </DialogDescription>
              <TelegramSetup
                setup={telegramSetup}
                pairingUrl={pairingUrl}
                fields={fields}
                busy={busy || resuming}
                error={error || loadError}
                unavailable={!settings?.ready}
                onField={(name, value) => setFields((current) => ({ ...current, [name]: value }))}
                onVerify={(event) => void submit(event)}
                onNewLink={() => void newTelegramLink()}
              />
              <div className="channel-wizard-actions">
                {telegramSetup?.enabled && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy || resuming}
                    onClick={() => confirmDisconnect('telegram')}
                  >
                    Disconnect
                  </Button>
                )}
                {loadError && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loading || busy || resuming}
                    onClick={() => void load()}
                  >
                    {loading ? 'Nouvel essai…' : 'Réessayer le chargement'}
                  </Button>
                )}
              </div>
            </>
          ) : !whatsappCloud ? (
            <>
              <DialogTitle className="channel-wizard-title">
                <img src="/logos/whatsapp.svg" alt="" width={24} height={24} />
                {selected?.setup?.connectionState === 'connected'
                  ? 'WhatsApp'
                  : 'Connecter WhatsApp'}
              </DialogTitle>
              <DialogDescription>
                {selected?.setup?.connectionState === 'connected'
                  ? 'Gardez Nod lancé pour recevoir des messages.'
                  : 'Associez un compte avec un code QR.'}
              </DialogDescription>
              <WhatsAppSetup
                setup={channels.find((item) => item.provider.id === 'whatsapp')?.setup}
                busy={busy}
                ready={Boolean(settings?.ready)}
                error={error}
                onSave={async (input) => (await save('whatsapp', input)).ok}
                onRefresh={load}
                onDisconnect={
                  selected?.setup?.managed ? undefined : () => confirmDisconnect('whatsapp')
                }
                onCloud={() => {
                  setFields({ connection: 'cloud' });
                  setPolicy(false);
                  setStep(0);
                }}
                onDone={close}
                onPhone={selected?.setup?.managed ? undefined : () => pairingLink('whatsapp')}
              />
            </>
          ) : (
            <>
              <div className="channel-wizard-heading">
                <img src="/logos/whatsapp.svg" alt="" width={24} height={24} />
                <span>WhatsApp</span>
                <small>
                  Step {step + 1} of {whatsappSteps.length}
                </small>
              </div>
              <DialogTitle>{whatsappSteps[step]}</DialogTitle>
              <DialogDescription>
                {step === 0
                  ? 'Connectez-vous en quelques étapes. Nod vérifie vos identifiants avant l’enregistrement.'
                  : 'Les identifiants restent dans ce formulaire sécurisé, hors de la conversation.'}
              </DialogDescription>
              {error && <Notice>{error}</Notice>}
              <form onSubmit={(event) => void submit(event)}>
                <div className="channel-wizard-step" key={`${editing}:${step}`}>
                  <ChannelSetupStep
                    step={step}
                    fields={fields}
                    onField={(name, value) =>
                      setFields((current) => ({ ...current, [name]: value }))
                    }
                    policy={policy}
                    onPolicy={setPolicy}
                  />
                </div>
                <div className="channel-wizard-actions">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => (step ? setStep((value) => value - 1) : close())}
                  >
                    {step ? <ArrowLeft size={16} /> : null}
                    {step ? 'Retour' : 'Annuler'}
                  </Button>
                  <Button type="submit" disabled={busy}>
                    {busy
                      ? 'Vérification…'
                      : step === whatsappSteps.length - 1
                        ? 'Vérifier et enregistrer'
                        : 'Continuer'}
                    {!busy && step < whatsappSteps.length - 1 && <ArrowRight size={16} />}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
