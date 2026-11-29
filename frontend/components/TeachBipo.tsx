'use client';

import { useState } from 'react';
import { Bipo, type BipoMood } from './Bipo';

// A one-minute taste of the first lesson: the visitor labels examples and Bipo
// guesses new ones by similarity (nearest neighbour). Label something wrong and
// Bipo learns it wrong, which is exactly lesson 2.

type Label = 'fruit' | 'other';
interface Thing {
  id: string;
  emoji: string;
  name: string;
  /** edible, sweet, round, has wheels, worn on the body */
  features: number[];
}

const TRAINING: Thing[] = [
  { id: 'apple', emoji: '🍎', name: 'Maçã', features: [1, 1, 1, 0, 0] },
  { id: 'car', emoji: '🚗', name: 'Carro', features: [0, 0, 0, 1, 0] },
  { id: 'banana', emoji: '🍌', name: 'Banana', features: [1, 1, 0, 0, 0] },
  { id: 'sneaker', emoji: '👟', name: 'Tênis', features: [0, 0, 0, 0, 1] },
];

const TESTS: Thing[] = [
  { id: 'grape', emoji: '🍇', name: 'Uva', features: [1, 1, 1, 0, 0] },
  { id: 'skate', emoji: '🛹', name: 'Skate', features: [0, 0, 0, 1, 1] },
  { id: 'strawberry', emoji: '🍓', name: 'Morango', features: [1, 1, 0, 0, 0] },
];

const LABEL_TEXT: Record<Label, string> = { fruit: 'É fruta', other: 'Não é fruta' };

function guess(thing: Thing, labels: Record<string, Label>): Label {
  let best: { distance: number; label: Label } | null = null;
  for (const t of TRAINING) {
    const label = labels[t.id];
    if (!label) continue;
    const distance = t.features.reduce((sum, v, i) => sum + (v - thing.features[i]) ** 2, 0);
    if (!best || distance < best.distance) best = { distance, label };
  }
  return best?.label ?? 'other';
}

const isFruit = (id: string) => ['apple', 'banana', 'grape', 'strawberry'].includes(id);

export function TeachBipo() {
  const [labels, setLabels] = useState<Record<string, Label>>({});
  const [testing, setTesting] = useState(false);

  const labelled = Object.keys(labels).length;
  const taughtWrong = TRAINING.some((t) => labels[t.id] && (labels[t.id] === 'fruit') !== isFruit(t.id));
  const guesses = TESTS.map((t) => ({ thing: t, label: guess(t, labels) }));
  const mistakes = guesses.filter((g) => (g.label === 'fruit') !== isFruit(g.thing.id)).length;

  let mood: BipoMood = 'thinking';
  let speech = 'Oi! Eu não sei o que é fruta. Me ensina? Diga o que é cada coisa.';
  if (labelled > 0 && labelled < TRAINING.length) speech = `Hmm, anotado! Faltam ${TRAINING.length - labelled}.`;
  if (labelled === TRAINING.length && !testing) {
    mood = 'happy';
    speech = 'Pronto, aprendi! Agora me testa com coisas que eu nunca vi.';
  }
  if (testing) {
    mood = mistakes ? 'sad' : 'wow';
    speech = mistakes
      ? `Errei ${mistakes === 1 ? 'uma' : mistakes}… mas eu só repeti o que você me ensinou!`
      : 'Acertei tudo! Eu aprendi com os seus exemplos.';
  }

  function teach(id: string, label: Label) {
    setLabels((prev) => ({ ...prev, [id]: label }));
    setTesting(false);
  }

  return (
    <section className="game" aria-label="Mini-aula: ensine o Bipo">
      <div className="game-top">
        <Bipo size={96} mood={mood} bob={!testing} />
        <p className="bubble" aria-live="polite" key={speech}>
          <span className="pop">{speech}</span>
        </p>
      </div>

      {!testing ? (
        <div className="items">
          {TRAINING.map((t) => {
            const label = labels[t.id];
            return (
              <div key={t.id} className={`item${label ? ` item-${label}` : ''}`}>
                <span className="emoji" aria-hidden="true">
                  {t.emoji}
                </span>
                <span className="name">{t.name}</span>
                <div className="choices" role="group" aria-label={`O que é ${t.name}?`}>
                  {(['fruit', 'other'] as Label[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={`btn btn-small ${label === l ? (l === 'fruit' ? 'btn-green' : 'btn-orange') : 'btn-light'}`}
                      aria-pressed={label === l}
                      onClick={() => teach(t.id, l)}
                    >
                      {LABEL_TEXT[l]}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="items items-3">
          {guesses.map(({ thing, label }) => {
            const right = (label === 'fruit') === isFruit(thing.id);
            return (
              <div key={thing.id} className={`item item-${label} pop`}>
                <span className="emoji" aria-hidden="true">
                  {thing.emoji}
                </span>
                <span className="name">{thing.name}</span>
                <span className="verdict">
                  Bipo diz: {LABEL_TEXT[label].toLowerCase()}
                  <br />
                  {right ? 'Acertou' : 'Errou'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="game-foot">
        {!testing ? (
          <button type="button" className="btn btn-orange" disabled={labelled < TRAINING.length} onClick={() => setTesting(true)}>
            Testar o Bipo
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-light" onClick={() => setTesting(false)}>
              Ensinar de novo
            </button>
            <button type="button" className="btn-link" onClick={() => (setLabels({}), setTesting(false))}>
              Recomeçar
            </button>
          </>
        )}
        {testing && (
          <p className="muted" style={{ flexBasis: '100%' }}>
            {taughtWrong || mistakes
              ? 'Você acabou de ver a segunda aula: exemplos errados ensinam errado.'
              : 'Você acabou de dar a primeira aula: uma IA aprende com exemplos. Experimente ensinar algo errado.'}
          </p>
        )}
      </div>
    </section>
  );
}
