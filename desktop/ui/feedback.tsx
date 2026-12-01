import { useEffect, useRef, useState } from 'react';
import type { FeedbackReceipt, StartupFeedbackContext } from '../../src/shared/feedback';
import { feedbackLimits } from '../../src/shared/feedback';
import { Button, Dialog, DialogContent, DialogTitle } from '../../src/web/components/ui';
import './feedback.css';

export type StartupFeedbackDesktop = {
  openStartupFeedback(): Promise<void>;
  closeStartupFeedback(): Promise<void>;
  startupFeedback(action: string, input?: unknown): Promise<unknown>;
  onStartupFeedback(listener: () => void): (() => void) | undefined;
};

type Review = {
  reviewId: string;
  feedback: string;
  content: string | null;
  recipient: string | null;
};
type Context = StartupFeedbackContext;

export function StartupFeedback({
  desktop,
  onClose,
}: {
  desktop: StartupFeedbackDesktop;
  onClose(): void;
}) {
  const [context, setContext] = useState<Context>();
  const [feedback, setFeedback] = useState('');
  const [includeReport, setIncludeReport] = useState(true);
  const [review, setReview] = useState<Review>();
  const [receipt, setReceipt] = useState<FeedbackReceipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const active = useRef(true);
  const httpStatus = receipt?.httpStatus ? ` (HTTP ${receipt.httpStatus})` : '';

  useEffect(() => {
    void run(loadContext);
    return () => {
      active.current = false;
    };
  }, []);

  async function loadContext() {
    const value = (await desktop.startupFeedback('context')) as Context;
    if (active.current) {
      setContext(value);
      setReceipt(value.pending);
      setReview(undefined);
    }
  }

  async function reconcileAttempt(id: string) {
    const value = (await desktop.startupFeedback('context')) as Context;
    if (!active.current) return false;
    setContext(value);
    if (value.notSentSubmissionId === id) {
      setReceipt(null);
      setReview(undefined);
      return true;
    }
    if (value.pending?.submissionId === id) {
      setReceipt(value.pending);
      return true;
    }
    return false;
  }

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      if (active.current)
        setError(cause instanceof Error ? cause.message : 'L’action sur le rapport a échoué.');
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }

  const close = () => {
    if (pending.current) return;
    void run(async () => {
      await desktop.closeStartupFeedback();
      onClose();
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="startup-feedback" aria-describedby={undefined} aria-busy={busy}>
        <DialogTitle>Signaler un bug au démarrage</DialogTitle>
        <p>Nod peut envoyer ce rapport pendant que son service en arrière-plan est arrêté.</p>
        {context && (
          <p>
            Recipient:{' '}
            <strong>
              {context.recipient === 'n8n'
                ? 'L’équipe Nod chez n8n'
                : context.recipient || 'Les rapports sont désactivés'}
            </strong>
            .
          </p>
        )}
        {context?.recovery && (
          <p role="alert">
            {context.recovery.message}{' '}
            {context.recovery.canPreserve &&
              'The previous report may already have been sent. Starting a new report can create a duplicate. Nod will first keep a local copy of the unreadable saved status.'}
          </p>
        )}
        {!receipt && (
          <>
            <label htmlFor="startup-feedback-text">Que s’est-il passé ?</label>
            <textarea
              id="startup-feedback-text"
              rows={4}
              maxLength={feedbackLimits.text}
              value={feedback}
              disabled={busy}
              onChange={(event) => {
                setFeedback(event.target.value);
                setReview(undefined);
              }}
            />
            <label className="startup-feedback-choice">
              <input
                type="checkbox"
                checked={includeReport}
                disabled={busy}
                onChange={(event) => {
                  setIncludeReport(event.target.checked);
                  setReview(undefined);
                }}
              />
              Inclure le rapport de démarrage
            </label>
            <p>
              The startup report includes technical states, counts and error codes. It omits log
              text and personal details. Review it before sending. Chat and app content are not
              collected.
            </p>
            {review?.content && (
              <>
                <label htmlFor="startup-feedback-report">Pièce jointe du rapport exact</label>
                <textarea id="startup-feedback-report" rows={12} readOnly value={review.content} />
              </>
            )}
            {review && (
              <p>
                {review.content
                  ? 'Vérifiez votre description et le rapport.'
                  : 'Vérifiez votre description.'}{' '}
                Seul <strong>Envoyer le rapport</strong>{' '}
                {review.content ? 'les envoie' : 'l’envoie'}.
              </p>
            )}
          </>
        )}
        {receipt && (
          <p role="status">
            {receipt.status === 'submitted'
              ? 'Votre rapport a été envoyé.'
              : receipt.status === 'partial'
                ? 'Envoyé sans le rapport de diagnostic.'
                : receipt.status === 'rejected'
                  ? `Le collecteur a refusé le rapport${httpStatus}. ${receipt.message || 'Vous pouvez le modifier et réessayer.'}`
                  : `Le résultat de l’envoi est inconnu${httpStatus}. Vérifiez son état avant d’envoyer un autre rapport.`}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="startup-feedback-actions">
          <Button type="button" variant="outline" disabled={busy} onClick={close}>
            Fermer
          </Button>
          {(!context || context.recovery) && !busy && (
            <Button type="button" onClick={() => void run(loadContext)}>
              {context?.recovery ? 'Réessayer l’état enregistré' : 'Réessayer'}
            </Button>
          )}
          {context?.recovery?.canPreserve && (
            <Button
              type="button"
              disabled={busy || !context.enabled}
              onClick={() =>
                void run(async () => {
                  await desktop.startupFeedback('recover', { confirm: true });
                  await loadContext();
                })
              }
            >
              Commencer un nouveau rapport
            </Button>
          )}
          {receipt?.status === 'partial' && receipt.canRetryAttachments && (
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const id = receipt.submissionId;
                  setReceipt({ ...receipt, status: 'unknown', canRetryAttachments: false });
                  try {
                    const value = (await desktop.startupFeedback('repair', id)) as FeedbackReceipt;
                    if (active.current) setReceipt(value);
                  } catch (cause) {
                    try {
                      await reconcileAttempt(id);
                    } catch {}
                    throw cause;
                  }
                })
              }
            >
              Envoyer à nouveau le rapport
            </Button>
          )}
          {(receipt?.status === 'unknown' || receipt?.status === 'partial') && (
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const id = receipt.submissionId;
                  const value = (await desktop.startupFeedback('status')) as FeedbackReceipt;
                  if (value?.submissionId === id) {
                    if (active.current) setReceipt(value);
                  } else if (!(await reconcileAttempt(id))) {
                    throw new Error(
                      'L’état enregistré appartient à un autre rapport. Ce rapport reste inconnu.',
                    );
                  }
                })
              }
            >
              Vérifier l’état
            </Button>
          )}
          {receipt?.status === 'rejected' && (
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                setReceipt(null);
                setReview(undefined);
              }}
            >
              Modifier le rapport
            </Button>
          )}
          {(receipt?.status === 'submitted' || receipt?.status === 'partial') && (
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                setReceipt(null);
                setReview(undefined);
                setFeedback('');
              }}
            >
              Nouveau rapport
            </Button>
          )}
          {!receipt && !review && (
            <Button
              type="button"
              disabled={busy || !context?.enabled || Boolean(context.recovery) || !feedback.trim()}
              onClick={() =>
                void run(async () => {
                  const value = (await desktop.startupFeedback('review', {
                    feedback,
                    includeReport,
                  })) as Review;
                  if (active.current) setReview(value);
                })
              }
            >
              {busy ? 'Préparation…' : 'Relire'}
            </Button>
          )}
          {!receipt && review && (
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const id = review.reviewId;
                  try {
                    const value = (await desktop.startupFeedback('send', id)) as FeedbackReceipt;
                    if (active.current) setReceipt(value);
                  } catch (cause) {
                    if (active.current) setReceipt({ submissionId: id, status: 'unknown' });
                    try {
                      await reconcileAttempt(id);
                    } catch {}
                    throw cause;
                  }
                })
              }
            >
              {busy ? 'Envoi…' : 'Envoyer le rapport'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
