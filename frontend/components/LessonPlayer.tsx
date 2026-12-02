'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { isLessonMessage, type HostMessage, type ProgressEvent } from '@curiosia/contracts';
import { recordProgressAction } from '@/app/student/actions';
import { IconExit, IconStar } from './Icons';
import { Bipo } from './Bipo';

interface Props {
  courseId: string;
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

  return (
    <div className="player">
      <header className="player-bar">
        <Link href={props.mapHref} className="btn btn-light player-exit">
          <IconExit size={22} /> Sair
        </Link>
        <span className="title">{props.lessonTitle}</span>
        <span className="found" aria-label={`${foundHere} de ${lessonDiscoveries.length} descobertas desta aula`}>
          <span key={foundHere} className="pop row" style={{ gap: 8 }}>
            <IconStar size={20} /> {foundHere}/{lessonDiscoveries.length}
          </span>
        </span>
      </header>
      {done ? (
        <div className="lost" style={{ minHeight: 0, background: 'var(--lilac)' }}>
          <div>
            <Bipo size={170} mood="celebrating" bob />
            <h1>Aula concluída!</h1>
            <p className="muted">Suas descobertas foram para o caderno.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              {props.nextHref && (
                <Link href={props.nextHref} className="btn btn-orange btn-big">
                  Próxima aula
                </Link>
              )}
              <Link href={props.mapHref} className="btn btn-light btn-big">
                Voltar ao mapa
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <iframe
          ref={frame}
          src={props.src}
          title={`Aula: ${props.lessonTitle}`}
          // The lesson runs on its own origin (CloudFront), so allow-same-origin only grants it its own storage.
          sandbox="allow-scripts allow-same-origin"
          allow="fullscreen"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
