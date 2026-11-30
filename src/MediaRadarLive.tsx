import { useEffect, useState } from 'react';

type RadarItem = {
  title: string; url: string; source: string; sourceSite: string;
  sources: string[]; sourceCount: number; publishedAt: string;
};
type RadarSource = { name: string; site: string; ok: boolean; itemCount: number };
type RadarData = {
  schemaVersion: number; generatedAt: string | null; windowStart: string | null; windowEnd: string | null;
  windowHours: number; totalHeadlines: number; sources: RadarSource[];
  mainstream: RadarItem[]; conversation: RadarItem[];
};

function formatDate(value: string | null) {
  if (!value) return 'Pendiente';
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(value));
}

function RadarLane({ number, title, subtitle, items, kind }: {
  number: string; title: string; subtitle: string; items: RadarItem[]; kind: string;
}) {
  return <section className={'radar-lane ' + kind} aria-label={title}>
    <div className="radar-lane-title">
      <span className="radar-lane-number">{number}</span>
      <div><h3>{title}</h3><p>{subtitle}</p></div>
      <span className="radar-lane-count">{items.length} TEMAS</span>
    </div>
    {items.length === 0
      ? <p className="media-radar-method">Todavía no hay titulares suficientes en esta ventana.</p>
      : <div className="radar-marquee"><div className="radar-track">
        {[0, 1].map(copy => <div className="radar-track-group" key={copy} aria-hidden={copy === 1}>
          {items.map((item, index) => <a className="radar-term" key={String(copy) + item.url}
            href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={copy === 1 ? -1 : 0}
            style={{ color: 'inherit', textDecoration: 'none' }}
            title={'Abrir titular original en ' + item.source}>
            <b>{String(index + 1).padStart(2, '0')}</b>
            <strong>{item.title}</strong>
            <small>{item.sourceCount > 1 ? item.sourceCount + ' medios: ' + item.sources.join(' · ') : item.source}</small>
          </a>)}
        </div>)}
      </div></div>}
  </section>;
}

export function MediaRadarLive() {
  const [data, setData] = useState<RadarData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/data/media-radar.json', { cache: 'no-store', signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then((payload: RadarData) => {
        if (payload.schemaVersion !== 1 || !Array.isArray(payload.mainstream) || !Array.isArray(payload.conversation)) {
          throw new Error('Formato de radar no reconocido');
        }
        setData(payload);
        setError('');
      })
      .catch((reason: unknown) => {
        if (reason && typeof reason === 'object' && 'name' in reason && reason.name === 'AbortError') return;
        setError('No se pudo consultar la última actualización del radar.');
      });
    return () => controller.abort();
  }, []);

  const healthySources = data?.sources.filter(source => source.ok).length ?? 0;
  const sourcesLabel = data?.sources.map(source => source.name).join(' · ') || 'Fuentes RSS oficiales';

  return <section className="media-radar" aria-labelledby="media-radar-title">
    <div className="media-radar-frame">
      <div className="media-radar-header">
        <div className="media-radar-brandline"><span>VILANOVA AI SOLUTION</span><i>INTELIGENCIA MEDIÁTICA</i></div>
        <div className="media-radar-headrow">
          <div>
            <p className="media-radar-kicker">COMUNICADORES LIBRES · OBSERVATORIO DE AGENDA</p>
            <h2 id="media-radar-title">RADAR DE MEDIOS</h2>
            <p className="media-radar-subtitle">INICIATIVA DE VILANOVA GROUP</p>
          </div>
          <div className="media-radar-window">
            <span className="media-radar-live"><b></b> ACTUALIZACIÓN CADA 6 H</span>
            <strong>{data?.windowStart ? formatDate(data.windowStart) + ' — ' + formatDate(data.windowEnd) : 'Esperando primera actualización'}</strong>
            <small>{data?.generatedAt ? 'ACTUALIZADO ' + formatDate(data.generatedAt) : 'HORA ARGENTINA (UTC−3)'}</small>
          </div>
        </div>
      </div>
      <div className="media-radar-body">
        <div className="media-radar-tracked">
          <b>MEDIOS MONITOREADOS · {healthySources}/{data?.sources.length ?? 0} FUENTES ACTIVAS</b>
          <span>{sourcesLabel}</span>
        </div>
        {error
          ? <p className="media-radar-method" role="status">{error}</p>
          : data?.generatedAt
            ? <>
              <RadarLane number="01" title="GRANDES MEDIOS" subtitle="Titulares recientes de las fuentes observadas" items={data.mainstream} kind="radar-mainstream"/>
              <RadarLane number="02" title="AGENDA Y CONVERSACIÓN" subtitle="Temas políticos y sociales agrupados por similitud de titulares" items={data.conversation} kind="radar-streaming"/>
            </>
            : <p className="media-radar-method" role="status">El radar está esperando su primera recopilación automática.</p>}
        <div className="media-radar-footer">
          <span>OBSERVACIÓN EDITORIAL · NO ES UN RANKING DE AUDIENCIA</span>
          <div>{data?.sources.filter(source => source.ok).map(source =>
            <a key={source.name} href={source.site} target="_blank" rel="noreferrer">{source.name.toUpperCase()}</a>)}</div>
        </div>
        <p className="media-radar-method">Ventana móvil de 24 horas, actualizada cada seis horas mediante GitHub Actions. Se muestran titulares, fuente y enlace al medio original; no se reproducen artículos ni descripciones. Los temas se agrupan por similitud textual y no representan mediciones de audiencia ni tendencias estadísticas.</p>
      </div>
    </div>
  </section>;
}
