import { useEffect, useRef, type ComponentProps } from 'react';
import { ExternalLink } from './icons';
import { NodGlyph } from './motion';
import { ServiceLogo } from './service-logo';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from './ui';

export type AppSignIn = {
  service: string;
  name: string;
  logoUrl?: string;
  accountLabel?: string;
  url?: string;
  opened: boolean;
  reopened?: boolean;
  pairingConfirmed?: boolean;
  broker?: boolean;
  outcome?: 'connected' | 'cancelled' | 'failed' | 'unavailable';
};

export function AppConnectionDialog({
  signIn,
  opening,
  error,
  onClose,
  onOpened,
  onRetry,
  onCloseAutoFocus,
  fallbackOnly = false,
}: {
  signIn?: AppSignIn;
  opening: boolean;
  error?: string;
  onClose(): void;
  onOpened(): void;
  onRetry?(): void;
  onCloseAutoFocus?: ComponentProps<typeof DialogContent>['onCloseAutoFocus'];
  fallbackOnly?: boolean;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const outcome = signIn?.outcome ?? (error ? 'failed' : undefined);
  const connected = outcome === 'connected';
  const recovery = Boolean(outcome && !connected);
  const canOpen = !outcome && signIn?.url && !signIn.opened && !signIn.pairingConfirmed && !opening;
  useEffect(() => {
    if (connected) onClose();
  }, [connected, onClose]);
  const heading =
    outcome === 'unavailable'
      ? 'Use a new sign-in link'
      : outcome === 'cancelled'
        ? 'Connexion annulée'
        : outcome === 'failed'
          ? 'La connexion ne s’est pas terminée'
          : `Connect ${signIn?.name}`;
  const description =
    error ||
    (outcome === 'unavailable'
      ? onRetry
        ? 'Cette connexion n’est plus active. Réessayez pour ouvrir une nouvelle fenêtre.'
        : 'Ce lien n’est plus disponible. Demandez à Nod un nouveau lien de connexion.'
      : outcome === 'cancelled'
        ? 'Vous pourrez réessayer quand vous serez prêt à connecter ce compte.'
        : outcome === 'failed'
          ? onRetry
            ? 'La connexion n’a pas pu être confirmée. Réessayez avec une nouvelle fenêtre.'
            : 'Demandez à Nod un nouveau lien de connexion pour réessayer.'
          : signIn?.reopened && !onRetry
            ? 'La connexion est déjà ouverte dans votre navigateur. Si vous l’avez fermée, demandez à Nod un nouveau lien de connexion.'
            : signIn?.broker
              ? 'Terminez la connexion dans la fenêtre de connexion.'
              : opening || !signIn?.url
                ? 'Votre navigateur s’ouvrira lorsque la connexion sera prête.'
                : 'Vérifiez ce que Nod peut consulter dans votre navigateur.');
  return (
    <Dialog
      open={Boolean(
        signIn && !connected && (!fallbackOnly || (signIn.url && !signIn.opened && !opening)),
      )}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent
        className="app-connect-dialog"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          title.current?.focus();
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        {signIn && (
          <>
            <div className="app-connect-heading" role={recovery ? 'alert' : undefined}>
              <div className="app-connect-flow" aria-hidden="true">
                <span className="app-connect-logo">
                  <NodGlyph size={40} mode={!outcome && opening ? 'bounce' : 'still'} />
                </span>
                <span className="app-connect-route" data-pending={!outcome || undefined}>
                  <span />
                  <span />
                  <span />
                </span>
                <span className="app-connect-logo">
                  <ServiceLogo slug={signIn.service} logoUrl={signIn.logoUrl} size={36} />
                </span>
              </div>
              <DialogTitle ref={title} tabIndex={-1}>
                {heading}
              </DialogTitle>
              {(signIn.accountLabel || recovery) && (
                <p className="app-connect-account" data-analytics-private>
                  {recovery ? `${signIn.name}${signIn.accountLabel ? ' · ' : ''}` : ''}
                  {signIn.accountLabel}
                </p>
              )}
              <DialogDescription>{description}</DialogDescription>
            </div>
            {!outcome && (
              <p className="app-connect-waiting" role="status">
                {opening || !signIn.url
                  ? 'Preparing sign-in…'
                  : signIn.opened || signIn.pairingConfirmed
                    ? 'En attente de la connexion'
                    : 'Prêt à ouvrir la connexion'}
              </p>
            )}
            <div className="app-connect-actions">
              <Button variant="ghost" onClick={onClose}>
                {recovery ? 'Pas maintenant' : 'Fermer'}
              </Button>
              {recovery && onRetry ? (
                <Button onClick={onRetry}>Réessayer</Button>
              ) : canOpen ? (
                <Button asChild>
                  <a href={signIn.url} target="_blank" rel="noreferrer" onClick={onOpened}>
                    Open sign-in window <ExternalLink size={16} aria-hidden="true" />
                  </a>
                </Button>
              ) : !outcome && onRetry && !opening ? (
                <Button variant="outline" onClick={onRetry}>
                  Recommencer
                </Button>
              ) : null}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
