'use client';

import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import Link from 'next/link';
import { Lume, type LumePose } from './Lume';
import { IconSound } from './Icons';

/**
 * "Aula zero": three short missions for children who have never used a computer.
 * Move the mouse, click, and carry a star into a box. Carrying works by dragging or
 * by clicking the star and then the box, so it also works on tablets.
 */

type Step = 0 | 1 | 2 | 3;

const MISSIONS = ['Mover', 'Clicar', 'Levar'] as const;

const SPEECH: Record<Step, string> = {
  0: 'Passe o mouse em cima de mim, sem clicar.',
  1: 'Agora aperte o botão da esquerda em cima da estrela.',
  2: 'Leve a estrela até a caixa.',
  3: 'Você conseguiu! Agora já pode começar as aulas.',
};

function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR';
  u.rate = 0.95;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('pt'));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

function Star({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 1.5 L15 8.4 L22.5 9 L16.8 14 L18.6 21.5 L12 17.5 L5.4 21.5 L7.2 14 L1.5 9 L9 8.4 Z"
        fill="#FFC93D"
        stroke="#24204A"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MouseWarmup() {
  const [step, setStep] = useState<Step>(0);
  const [holding, setHolding] = useState(false);
  // browsers only let a page talk after the first click or touch
  const interacted = useRef(false);

  const advance = useCallback((to: Step) => {
    interacted.current = true;
    setHolding(false);
    setStep(to);
  }, []);

  useEffect(() => {
    if (interacted.current) speak(SPEECH[step]);
  }, [step]);

  const pose: LumePose = step === 3 ? 'amiga' : holding ? 'analisando' : step === 0 ? 'principal' : 'pesquisando';
  const message =
    step === 3
      ? 'Treino completo!'
      : holding
        ? 'Você pegou a estrela! Agora clique na caixa.'
        : `Missão ${step + 1} de 3. Sem pressa: tente quantas vezes quiser.`;

  function drop(e?: DragEvent) {
    e?.preventDefault();
    if (step === 2 && (holding || e)) advance(3);
  }

  return (
    <div className="lesson-frame">
      <div className="lesson-top">
        <Link href="/student" className="btn btn-light player-exit">
          Já sei usar o mouse
        </Link>
        <ol className="lesson-steps" aria-label="Missões do treino">
          {MISSIONS.map((m, i) => (
            <li key={m} className={i < step ? 'done' : i === step ? 'current' : ''} aria-current={i === step ? 'step' : undefined}>
              <span>{i < step ? '✓' : i + 1}</span>
              {m}
            </li>
          ))}
        </ol>
      </div>

      <div className="lesson-stage">
        <div className="lesson-say">
          <Lume size={130} pose={pose} />
          <div className="bubble">
            <p>{SPEECH[step]}</p>
            <button
              type="button"
              className="btn listen"
              onClick={() => {
                interacted.current = true;
                speak(SPEECH[step]);
              }}
            >
              <IconSound size={24} /> Ouvir
            </button>
          </div>
        </div>

        <div className="warmup-area">
          {step === 0 && (
            <button
              type="button"
              className="warmup-target"
              onPointerEnter={() => advance(1)}
              onClick={() => advance(1)}
              aria-label="Passe o mouse aqui"
            >
              <span className="warmup-mouse" aria-hidden>
                <svg width="90" height="128" viewBox="0 0 120 170">
                  <rect x="10" y="10" width="100" height="150" rx="50" fill="#fff" stroke="#24204A" strokeWidth="5" />
                  <path d="M60 10 V70 M10 70 H110" stroke="#24204A" strokeWidth="4" />
                </svg>
              </span>
              Passe aqui em cima
            </button>
          )}
          {step === 1 && (
            <>
              <div className="warmup-hint" aria-hidden>
                <svg width="72" height="102" viewBox="0 0 120 170">
                  <rect x="10" y="10" width="100" height="150" rx="50" fill="#fff" stroke="#24204A" strokeWidth="5" />
                  <path d="M60 10 V70 M10 70 H110" stroke="#24204A" strokeWidth="4" />
                  <path d="M12.5 68 V60 A47.5 47.5 0 0 1 57.5 12.5 V68 Z" fill="#FFC93D" />
                </svg>
                <span>
                  Botão da <b>esquerda</b>
                </span>
              </div>
              <button type="button" className="warmup-target star" onClick={() => advance(2)} aria-label="Estrela">
                <Star size={110} />
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <button
                type="button"
                className={`warmup-target star${holding ? ' holding' : ''}`}
                draggable
                onDragStart={() => setHolding(true)}
                onClick={() => {
                  interacted.current = true;
                  setHolding((h) => !h);
                }}
                aria-pressed={holding}
                aria-label="Estrela"
              >
                <Star size={110} />
              </button>
              <span className="warmup-arrow" aria-hidden>
                →
              </span>
              <button
                type="button"
                className={`warmup-target box${holding ? ' ready' : ''}`}
                onClick={() => drop()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={drop}
              >
                Caixa
              </button>
            </>
          )}
          {step === 3 && (
            <div className="warmup-target box done" aria-label="Estrela dentro da caixa">
              <Star size={90} />
              Caixa
            </div>
          )}
        </div>
        {step === 2 && <p className="muted center">No tablet, ou se arrastar for difícil: clique na estrela e depois na caixa.</p>}
      </div>

      <div className="lesson-bottom">
        <p className={`lesson-msg${step === 3 ? ' ok' : ''}`}>{message}</p>
        {step === 3 ? (
          <Link href="/student" className="btn btn-big lesson-main">
            Começar as aulas →
          </Link>
        ) : (
          <span className="btn btn-big lesson-main" aria-disabled="true">
            {step === 2 ? 'Leve a estrela à caixa' : 'Complete a missão'}
          </span>
        )}
      </div>
    </div>
  );
}
