#!/usr/bin/env python3
"""Hourly Argentina actuality desk for Comunicadores Libres."""
import json, os, re, unicodedata
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.request import Request, urlopen
from urllib.error import HTTPError

TZ = ZoneInfo("America/Argentina/Buenos_Aires")
NOW = datetime.now(TZ)
TODAY = NOW.date().isoformat()
HOUR = NOW.hour
OPENAI_KEY = os.environ["OPENAI_API_KEY"]
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
MODEL = os.getenv("OPENAI_MODEL", "gpt-6.3-astra")

SCHEMA = {
 "type":"object","additionalProperties":False,
 "properties":{
  "title":{"type":"string"},"excerpt":{"type":"string"},"body":{"type":"string"},
  "slug":{"type":"string"},"keywords":{"type":"array","items":{"type":"string"}},
  "sources":{"type":"array","items":{"type":"object","additionalProperties":False,
   "properties":{"url":{"type":"string"},"title":{"type":"string"}},
   "required":["url","title"]}}
 },
 "required":["title","excerpt","body","slug","keywords","sources"]
}

def request_json(url,payload=None,headers=None):
 data=json.dumps(payload).encode() if payload is not None else None
 req=Request(url,data=data,headers=headers or {},method="POST" if data else "GET")
 try:
  with urlopen(req,timeout=240) as response: return json.loads(response.read().decode())
 except HTTPError as e:
  raise RuntimeError(f"HTTP {e.code} {url}: {e.read().decode(errors='replace')[:1200]}")

def slugify(value):
 value=unicodedata.normalize("NFKD",value).encode("ascii","ignore").decode().lower()
 return re.sub("-+","-",re.sub("[^a-z0-9]+","-",value)).strip("-")[:105]

def generate():
 prompt=f"""
Fecha y hora argentina: {NOW.isoformat()}.
Sos la mesa de actualidad de Comunicadores Libres. Producí UNA noticia de actualidad argentina, publicable ahora, basada en un hecho verificable y de interés público que esté moviendo o pueda sacudir la agenda periodística nacional.
Investigá con búsqueda web en vivo. Priorizá hechos de las últimas 24-48 horas; si el tema es estructural, explicá con precisión por qué vuelve a la agenda hoy. Elegí el asunto más relevante disponible, no una noticia menor por completar horario. No repitas historias ya publicadas hoy si podés detectarlo en la búsqueda.
La nota debe tener entre 1.000 y 1.400 palabras (aprox. 1.200), en español argentino, con título periodístico preciso y bajada informativa. Debe incluir datos concretos, antecedentes, actores, consecuencias para la ciudadanía, posiciones contrapuestas y preguntas institucionales pertinentes. Separá hechos confirmados, declaraciones y análisis. Nunca inventes citas, datos, cronologías ni atribuciones. Si las fuentes discrepan, explicalo. Incluí al menos tres fuentes directas y confiables, con enlaces HTTPS específicos; priorizá documentos oficiales, estadísticas, expedientes, declaraciones y medios con trayectoria. Evitá editorializar como si el análisis fuera un hecho.
LÍNEA EDITORIAL INSTITUCIONAL (no atribuir a una persona): voz ensayística-periodística reconocible, filosófica y pluralista; democrática y deliberativa; defensa de la libertad individual y de expresión, la igualdad de oportunidades, la cohesión social, el trabajo, la educación pública de calidad, la responsabilidad fiscal y la eficacia institucional. Examinar al Estado como institución y distinguirlo de los pueblos y sociedades. Inspiración en la tradición de John Stuart Mill sobre libertad, discusión pública y límites del poder; en experiencias reformistas que combinan mercado, protección social y responsabilidad; y en la tradición republicana entendida como límites, controles y ciudadanía. No nombrar ni presentar como adhesión partidaria a Tony Blair, la Tercera Vía ni corrientes partidarias. No usar consignas partidarias ni escribir propaganda.
Incorporá referencias cinematográficas de modo ocasional, pertinente y breve (una escena, una película o una imagen narrativa que ilumine el asunto; no usar siempre la misma). No fuerces referencias culturales. La prosa debe ser sobria, incisiva, con ritmo, argumentos y pluralidad real: exponer con justicia la mejor versión de posiciones distintas antes de evaluarlas. No simular la voz ni la escritura personal de Leandro A. Cuellar. No mencionar a Leandro. Firma obligatoria: "Redacción · Comunicadores Libres".
No confundir crítica a gobiernos, decisiones estatales o políticas de un país con hostilidad hacia su población, cultura o ciudadanía. En asuntos internacionales, distinguir gobierno, Estado, sociedad y nación.
No inventar hechos locales ni llenar con noticias internacionales sin efecto argentino. No usar clickbait, insultos, adjetivos deshumanizantes ni falsa equivalencia.
Devolvé JSON válido. El cuerpo debe tener 1.000-1.400 palabras, párrafos legibles, sin Markdown. No incluyas la firma en body; se agrega como autor en el CMS. Categoría única: Actualidad.
"""
 payload={"model":MODEL,"tools":[{"type":"web_search","search_context_size":"high"}],
  "input":prompt,"text":{"format":{"type":"json_schema","name":"cl_actuality_story","strict":True,"schema":SCHEMA}},
  "max_tool_calls":10}
 result=request_json("https://api.openai.com/v1/responses",payload,{"Authorization":f"Bearer {OPENAI_KEY}","Content-Type":"application/json"})
 for item in result.get("output",[]):
  if item.get("type")=="message":
   for c in item.get("content",[]):
    if c.get("type")=="output_text": return json.loads(c["text"])
 raise RuntimeError("OpenAI did not return structured article JSON")

def main():
 a=generate()
 body=a["body"].strip()
 words=len(re.findall(r"\b[\wÁÉÍÓÚÜÑáéíóúüñ]+\b",body))
 if not 900 <= words <= 1450: raise RuntimeError(f"Article length outside editorial range: {words} words")
 sources=a.get("sources",[])
 if len(sources)<3 or any(not s.get("url","").startswith("https://") for s in sources):
  raise RuntimeError("At least three direct HTTPS sources are required")
 slug=slugify(a.get("slug") or a["title"])
 article_id=f"actualidad-{TODAY}-{HOUR:02d}-{slug}"[:180]
 article={"id":article_id,"title":a["title"].strip(),"category":"Actualidad",
  "author":"Redacción · Comunicadores Libres","date":TODAY,"excerpt":a["excerpt"].strip(),
  "body":body,"published":True,"featured":False,"sources":sources,
  "seo_title":a["title"].strip()[:180],"seo_description":a["excerpt"].strip()[:300],
  "slug":slug,"keywords":a.get("keywords",[])[:12]}
 url=f"{SUPABASE_URL}/rest/v1/articles?on_conflict=id"
 headers={"apikey":SUPABASE_KEY,"Authorization":f"Bearer {SUPABASE_KEY}",
  "Content-Type":"application/json","Prefer":"resolution=merge-duplicates,return=representation"}
 saved=request_json(url,[article],headers)
 print(json.dumps({"date":TODAY,"hour":HOUR,"words":words,"published":len(saved),"title":a["title"]},ensure_ascii=False))
 if len(saved)!=1: raise RuntimeError(f"Supabase returned {len(saved)} rows")
if __name__=="__main__": main()
