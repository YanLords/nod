import { useEffect, useId, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import type { Activity } from '../../shared/contracts';
import { Check, ChevronDown } from './icons';

const quietMinutes = (since: string) => Math.floor((Date.now() - Date.parse(since)) / 60_000);

const idleWords = [
  'Je suis le fil…',
  'Je réfléchis…',
  'Je relie les points…',
  'Je branche tout…',
  'Je démêle les fils…',
  'Je branche…',
  'Je déroule le flux…',
  'Je suis le cheminement…',
  'Je suis le fil…',
  'Je relie les points…',
  'J’aligne les dominos…',
  'J’aligne les éléments…',
  'J’esquisse un plan…',
  'Je griffonne sur une serviette…',
  'Je dresse la carte…',
  'Je choisis un chemin…',
  'Je fouille…',
  'Je trie la pile…',
  'Je mélange les cartes…',
  'J’examine les détails…',
  'Je lis entre les lignes…',
  'Je retourne la question…',
  'Je pèse le pour et le contre…',
  'Je suis une intuition…',
  'Je fais le lien…',
  'Je compte sur mes doigts…',
  'Je retrousse mes manches…',
  'Je regarde sous le capot…',
  'Je dépoussière la boîte à outils…',
  'Je chauffe les rouages…',
  'Je graisse les engrenages…',
  'Je tourne les interrupteurs…',
  'Je me mets en place…',
  'Je travaille en silence…',
  'Je dénoue les nœuds…',
  'Je déplace les pièces…',
  'Je peaufine le plan…',
  'Je rassemble les fils…',
  'Je cherche le bon tiroir…',
  'J’assemble le puzzle…',
];

function useQuietMinutes(since: string, enabled: boolean) {
  const [minutes, setMinutes] = useState(() => quietMinutes(since));
  useEffect(() => {
    setMinutes(quietMinutes(since));
    if (!enabled) return;
    const timer = setInterval(() => setMinutes(quietMinutes(since)), 15_000);
    return () => clearInterval(timer);
  }, [since, enabled]);
  return enabled && minutes > 0 ? minutes : 0;
}

function useIdleWord(enabled: boolean) {
  const [order] = useState(() => {
    const words = [...idleWords];
    for (let index = words.length - 1; index > 0; index--) {
      const pick = Math.floor(Math.random() * (index + 1));
      [words[index], words[pick]] = [words[pick]!, words[index]!];
    }
    return words;
  });
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % order.length), 2500);
    return () => clearInterval(timer);
  }, [enabled, order]);
  return order[index]!;
}

export function LiveLine({
  item,
  quiet = true,
  history = true,
  clipped = false,
}: {
  item?: Activity;
  quiet?: boolean;
  history?: boolean;
  clipped?: boolean;
}) {
  const labelId = useId();
  const label = useRef<HTMLSpanElement>(null);
  const step = item?.step?.trim();
  const site = item?.doing === 'tool' ? item.site : null;
  const minutes = useQuietMinutes(item?.quietSince ?? '', quiet && Boolean(item));
  const work =
    item?.doing === 'tool'
      ? item.tool
      : item?.doing === 'model' && minutes && item.model
        ? `Waiting for ${item.model}`
        : undefined;
  const described = step || (site && `Using ${site}`) || work;
  const queued = item?.doing === 'queued';
  const word = useIdleWord(!described && !queued);
  const meta = [step ? site || work : null, minutes ? `${minutes} min` : null]
    .filter(Boolean)
    .join(' · ');
  useEffect(() => {
    if (label.current) label.current.title = described ? (label.current.textContent ?? '') : '';
  }, [described, meta]);
  const current = (
    <span className="live-line-current" id={labelId} role="status" ref={label}>
      {described ? (
        <Markdown allowedElements={[]} unwrapDisallowed>
          {described}
        </Markdown>
      ) : queued ? (
        'Travail en cours…'
      ) : (
        <>
          <span className="sr-only">Working…</span>
          <span aria-hidden="true">{word}</span>
        </>
      )}
      {meta && ` · ${meta}`}
    </span>
  );
  const recent = item?.recent ?? [];
  if (!history || !item || !(recent.length || (clipped && described))) return current;
  return (
    <details className="live-line" key={item.turnId}>
      <summary aria-labelledby={labelId}>
        {current}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      {recent.length > 0 && (
        <ol aria-label="Activité terminée récemment">
          {recent.map((entry) => (
            <li key={entry.id}>
              <Check size={12} aria-hidden="true" />
              <span>
                <Markdown allowedElements={[]} unwrapDisallowed>
                  {entry.summary}
                </Markdown>
                {entry.site && <span className="live-line-site"> · {entry.site}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
