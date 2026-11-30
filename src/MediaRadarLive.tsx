import { useEffect, useState } from 'react';
import './MediaRadarLive.css';

type Trend = { term: string; volume: number; growthPct: number | null; rankScore: number };
type TrendsData = { generatedAt: string | null; source: string; trends: Trend[] };

export function MediaRadarLive() {
  const [data, setData] = useState<TrendsData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/data/media-radar.json', { cache: 'no-store', signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then((payload: TrendsData) => {
        if (!Array.isArray(payload.trends)) throw new Error('Formato de tendencias no reconocido');
        setData(payload);
      })
      .catch((reason: unknown) => {
        if (reason && typeof reason === 'object' && 'name' in reason && reason.name === 'AbortError') return;
        setError('No se pudo consultar la última medición de tendencias.');
      });
    return () => controller.abort();
  }, []);

  const terms = data?.trends ?? [];
  const repeated = [...terms, ...terms];

  return <section className="media-radar trends-only" aria-label="Palabras y expresiones más tendencia en Argentina">
    <div className="trends-marquee">
      {error
        ? <span className="trends-status">{error}</span>
        : terms.length === 0
          ? <span className="trends-status">Esperando la primera medición de tendencias de Argentina</span>
          : <div className="trends-track" aria-label="Tendencias de Argentina ordenadas por volumen y crecimiento">
            {repeated.map((trend, index) => <span className="trends-term" key={index} aria-hidden={index >= terms.length}>
              {trend.term}
            </span>)}
          </div>}
    </div>
  </section>;
}
