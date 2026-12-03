'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { isLessonMessage, type HostMessage, type ProgressEvent } from '@curiosia/contracts';
import { recordProgressAction } from '@/app/student/actions';
import { IconCheck, IconExit, IconStar } from './Icons';
import { Bipo, BipoMark } from './Bipo';

export interface Phase {
  title: string;
  state: 'done' | 'now' | 'locked';
}

interface Props {
  courseId: string;
  courseTitle: string;
  /** Every lesson of the course, in order: the phases of the mission. */
  phases: Phase[];
  phaseNumber: number;
  lessonId: string;
  lessonTitle: string;
  src: string;
  found: string[];
  discoveryTitles: Record<string, string>;
  mapHref: string;
  nextHref: string | null;
}

/**
 * Hosts a lesson in a sandboxed iframe and relays its progress to the API.
 * Only messages from the courses origin, about this course, are accepted.
 */
export function LessonPlayer(props: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [found, setFound] = useState(props.found);
  const [done, setDone] = useState(false);

  const report = useCallback(async (event: ProgressEvent) => {
    await recordProgressAction(event).catch(() => undefined);
  }, []);

  useEffect(() => {
    const origin = new URL(props.src, window.location.href).origin;
    function onMessage(e: MessageEvent) {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (!isLessonMessage(m) || m.course !== props.courseId) return;
      if (m.type === 'ready') {
        const start: HostMessage = { type: 'start', discoveries: found };
        frame.current?.contentWindow?.postMessage(start, origin);
      } else if (m.type === 'discovery' && m.lesson === props.lessonId) {
        if (!found.includes(m.discovery) && props.discoveryTitles[m.discovery]) {
          // the lesson shows its own discovery card; the portal updates its counter
          setFound((f) => [...f, m.discovery]);
          report({ type: 'discovery', courseId: props.courseId, lessonId: props.lessonId, discovery: m.discovery });
        }
      } else if (m.type === 'save' && m.lesson === props.lessonId) {
        report({ type: 'save', courseId: props.courseId, lessonId: props.lessonId, state: m.state });
      } else if (m.type === 'completed' && m.lesson === props.lessonId) {
        report({ type: 'completed', courseId: props.courseId, lessonId: props.lessonId });
        setDone(true);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [props, found, report]);



  const lessonDiscoveries = Object.keys(props.discoveryTitles);
  const foundHere = lessonDiscoveries.filter((d) => found.includes(d)).length;

  const total = props.phases.length;
  const foundTitles = lessonDiscoveries.filter((d) => found.includes(d)).map((d) => props.discoveryTitles[d]);

  return (
    <div className="player">
      <header className="player-bar">
        <Link href={props.mapHref} className="player-mission" aria-label={`Voltar à missão ${props.courseTitle}`}>
          <BipoMark size={40} variant="light" />
          <span>
            Fase {props.phaseNumber} de {total}
            <small>{props.lessonTitle}</small>
          </span>
        </Link>
        <ol className="player-phases" aria-label="Fases da missão">
          {props.phases.map((p, i) => {
            const state = done && i === props.phaseNumber - 1 ? 'done' : p.state;
            return (
              <li
                key={p.title}
                className={`phase-bubble ${state}`}
                aria-label={`Fase ${i + 1}: ${p.title}${state === 'done' ? ', feita' : state === 'now' ? ', atual' : ''}`}
                aria-current={p.state === 'now' ? 'step' : undefined}
              >
                {state === 'done' ? <IconCheck size={16} /> : i + 1}
              </li>
            );
          })}
        </ol>
        <span className="found" aria-label={`${foundHere} de ${lessonDiscoveries.length} descobertas desta fase`}>
          <span key={foundHere} className="pop row" style={{ gap: 8 }}>
            <IconStar size={20} /> {foundHere}/{lessonDiscoveries.length}
          </span>
        </span>
        <Link href={props.mapHref} className="btn player-exit">
          <IconExit size={22} /> Sair
        </Link>
      </header>
      {done ? (
        <div className="phase-won">
          <div className="phase-won-copy">
            <span className="mission-tag">
              FASE {props.phaseNumber} DE {total}
            </span>
            <h1>
              Fase
              <br />
              <span>vencida!</span>
            </h1>
            {foundTitles.length > 0 && (
              <ul className="won-discoveries" aria-label="Descobertas desta fase">
                {foundTitles.map((t) => (
                  <li key={t}>
                    <span className="won-star">
                      <IconStar size={26} />
                    </span>
                    <span>
                      <small>DESCOBERTA · GUARDADA NO CADERNO</small>
                      {t}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="row">
              {props.nextHref ? (
                <Link href={props.nextHref} className="btn btn-big mission-cta">
                  Próxima fase →
                </Link>
              ) : (
                <Link href={props.mapHref} className="btn btn-big mission-cta">
                  Missão cumprida →
                </Link>
              )}
              <Link href={props.mapHref} className="btn btn-big phase-won-secondary">
                Ver a missão
              </Link>
            </div>
          </div>
          <div className="phase-won-bipo" aria-hidden>
            <span className="bubble">Bate aqui! Você ensina muito bem.</span>
            <Bipo size={300} mood="celebrating" bob />
          </div>
        </div>
      ) : (
        <iframe
          ref={frame}
          src={props.src}
          title={`Fase ${props.phaseNumber}: ${props.lessonTitle}`}
          // The lesson runs on its own origin (CloudFront), so allow-same-origin only grants it its own storage.
          sandbox="allow-scripts allow-same-origin"
          allow="fullscreen"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
