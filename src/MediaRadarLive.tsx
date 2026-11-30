import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { getLatestTrendSnapshot } from './lib/trend-snapshot.js';
import './MediaRadarLive.css';

type Trend = { term: string; volume: number; growthPct: number | null; rankScore: number };
type TrendsData = { generatedAt: string; source: string; trends: Trend[] };

export function MediaRadarLive() {
  const [data, setData] = useState<TrendsData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const snapshot = await getLatestTrendSnapshot(() =>
          supabase
            .from('trend_snapshots')
            .select('captured_at, source, trends')
            .order('captured_at', { ascending: false })
            .limit(1)
            .maybeSingle()
        );
        if (!active) return;
        if (!snapshot) {
          setError('Esperando la primera medición de tendencias de Argentina');
          return;
        }
        if (!Array.isArray(snapshot.trends)) throw new Error('Formato de tendencias no reconocido');
        setData({
          generatedAt: snapshot.captured_at,
          source: snapshot.source,
          trends: snapshot.trends as Trend[]
        });
      } catch {
        if (active) setError('No se pudo consultar la última medición de tendencias.');
      }
    })();
    return () => { active = false; };
  }, []);

  const terms = data?.trends ?? [];
  const repeated = [...terms, ...terms];

  return <section className="media-radar trends-only" aria-label="Palabras y expresiones más tendencia en Argentina">
    <div className="trends-marquee">
      {error
        ? <span className="trends-status">{error}</span>
        : terms.length === 0
          ? <span className="trends-status">Cargando tendencias de Argentina</span>
          : <div className="trends-track" aria-label="Tendencias de Argentina ordenadas por volumen y crecimiento">
            {repeated.map((trend, index) => <span className="trends-term" key={index} aria-hidden={index >= terms.length}>
              {trend.term}
            </span>)}
          </div>}
    </div>
  </section>;
}
