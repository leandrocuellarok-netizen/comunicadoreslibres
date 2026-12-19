#!/usr/bin/env python3
"""Evening actuality desk: five verified, non-featured stories at 17:00 Argentina."""
import json, os, re, unicodedata
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from urllib.parse import quote
TZ=ZoneInfo("America/Argentina/Buenos_Aires")
NOW=datetime.now(TZ); TODAY=NOW.date().isoformat()
OPENAI_KEY=os.environ["OPENAI_API_KEY"]; SUPABASE_URL=os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY=os.environ["SUPABASE_SERVICE_ROLE_KEY"]; MODEL=os.getenv("OPENAI_MODEL","gpt-6.3-astra")
SCHEMA={"type":"object","additionalProperties":False,"properties":{"articles":{"type":"array","minItems":5,"maxItems":5,"items":{"type":"object","additionalProperties":False,"properties":{"title":{"type":"string"},"excerpt":{"type":"string"},"body":{"type":"string"},"slug":{"type":"string"},"keywords":{"type":"array","items":{"type":"string"}},"sources":{"type":"array","minItems":3,"items":{"type":"object","additionalProperties":False,"properties":{"url":{"type":"string"},"title":{"type":"string"}},"required":["url","title"]}}},"required":["title","excerpt","body","slug","keywords","sources"]}}},"required":["articles"]}
def request_json(url,payload=None,headers=None):
 data=json.dumps(payload).encode() if payload is not None else None
 req=Request(url,data=data,headers=headers or {},method="POST" if data is not None else "GET")
 try:
  with urlopen(req,timeout=300) as response:
   raw=response.read().decode(); return json.loads(raw) if raw else []
 except HTTPError as e: raise RuntimeError(f"HTTP {e.code} {url}: {e.read().decode(errors='replace')[:1500]}")
def slugify(value):
 value=unicodedata.normalize("NFKD",value).encode("ascii","ignore").decode().lower()
 return re.sub("-+","-",re.sub("[^a-z0-9]+","-",value)).strip("-")[:105]
def word_count(text): return len(re.findall(r"\b[\wÁÉÍÓÚÜÑáéíóúüñ]+\b",text))
def generate(existing):
 prompt=f"""
Fecha y hora argentina: {NOW.isoformat()}.
Sos la mesa de investigación y actualidad de Comunicadores Libres. Prepará EXACTAMENTE CINCO noticias periodísticas distintas, nuevas y publicables hoy en la sección Actualidad. Son cinco piezas independientes.
Investigá con búsqueda web en vivo. Priorizá acontecimientos de las últimas 24-48 horas, con impacto público argentino o regional y relevancia institucional, política, económica, social, laboral, educativa, judicial, internacional o tecnológica. Seleccioná asuntos importantes, no temas menores. Evitá duplicar historias publicadas hoy y estos títulos ya presentes en CMS: {json.dumps(existing,ensure_ascii=False)}. No repitas entre sí los cinco artículos.
RADAR VILANOVA AI SOLUTIONS: tomá como insumo de inteligencia de agenda el Radar de Medios de Vilanova AI Solutions, que observa fuentes abiertas (La Nación, Infobae, Página/12 y Ámbito), con ventana de 36 horas y ejes de política/economía, sociedad/tecnología/cultura y agenda subrepresentada. Usá esa lógica para detectar convergencias, desplazamientos y temas poco cubiertos. El Radar es herramienta de observación, no fuente factual ni ranking: corroborá hechos en fuentes originales. Mencioná explícitamente al Radar Vilanova AI Solutions en como máximo UNO de los cinco artículos, solo si aporta contexto metodológico real; en los demás no lo nombres. No afirmes haber consultado datos en vivo del panel si no están disponibles.
EXTENSIÓN OBLIGATORIA: cada body debe tener entre 1.000 y 1.200 palabras. No confundas palabras de título/bajada/fuentes con el cuerpo. Si no podés documentar cinco historias con rigor, el proceso debe fallar y no publicar material inventado.
LÍNEA EDITORIAL implícita, nunca etiquetada: enfoque republicano, liberal en derechos y libertades, social en la consideración de desigualdad, trabajo y oportunidades; defensa de instituciones, controles al poder, libertad de expresión, pluralismo, deliberación democrática, responsabilidad fiscal, iniciativa privada, movilidad social, educación y protección de derechos. No uses etiquetas ideológicas ni partidos como identidad editorial. No hagas propaganda ni caricaturices gobiernos, oposiciones o actores sociales. Distinguí Estado, gobierno, sociedad y ciudadanía. Presentá con justicia las posiciones relevantes y evaluá decisiones públicas con argumentos.
ESTILO: español argentino, periodismo de análisis claro, firme y sobrio. Cada pieza debe incluir título preciso, bajada informativa, antecedentes, hechos y cifras comprobables, actores, consecuencias para la ciudadanía, perspectivas contrapuestas y preguntas institucionales. Separá hechos confirmados, declaraciones y análisis. No inventes citas, cifras, cronologías, enlaces ni atribuciones. No uses clickbait ni repitas fórmulas retóricas. Referencias cinematográficas solo ocasionalmente y cuando iluminen el asunto; no más de una referencia en todo el lote.
FUENTES: al menos tres enlaces HTTPS específicos por noticia, realmente consultados y preferentemente primarios. No cuentes republicaciones como corroboración. Los enlaces deben conducir a la fuente concreta. Si las fuentes discrepan, explicalo.
AUTORÍA: no imites ni menciones a Leandro A. Cuellar. Firma de CMS: "Redacción · Comunicadores Libres". Todas las publicaciones deben ser normales, published=true y featured=false.
Devolvé JSON válido con exactamente cinco artículos, todos category "Actualidad". Cada body entre 1.000 y 1.200 palabras, sin Markdown y con párrafos legibles. Slugs únicos. No incluyas firma dentro del body.
"""
 payload={"model":MODEL,"tools":[{"type":"web_search","search_context_size":"high"}],"input":prompt,"text":{"format":{"type":"json_schema","name":"cl_evening_actuality","strict":True,"schema":SCHEMA}},"max_output_tokens":18000,"max_tool_calls":18}
 result=request_json("https://api.openai.com/v1/responses",payload,{"Authorization":f"Bearer {OPENAI_KEY}","Content-Type":"application/json"})
 for item in result.get("output",[]):
  if item.get("type")=="message":
   for c in item.get("content",[]):
    if c.get("type")=="output_text": return json.loads(c["text"])
 raise RuntimeError("OpenAI no devolvió cinco artículos estructurados")
def main():
 query=f"{SUPABASE_URL}/rest/v1/articles?select=title,slug&date=eq.{TODAY}&category=eq.{quote('Actualidad')}&published=eq.true"
 existing=request_json(query,headers={"apikey":SUPABASE_KEY,"Authorization":f"Bearer {SUPABASE_KEY}"})
 existing_titles=[x.get("title","") for x in existing]
 articles=generate(existing_titles).get("articles",[])
 if len(articles)!=5: raise RuntimeError(f"Se esperaban cinco artículos, llegaron {len(articles)}")
 cleaned=[]; seen=set()
 for index,a in enumerate(articles,1):
  body=a["body"].strip(); words=word_count(body)
  if not 1000<=words<=1200: raise RuntimeError(f"Extensión inválida ({words} palabras): {a.get('title')}")
  sources=a.get("sources",[])
  if len(sources)<3 or any(not s.get("url","").startswith("https://") for s in sources): raise RuntimeError(f"Fuentes insuficientes: {a.get('title')}")
  slug=slugify(a.get("slug") or a["title"])
  if slug in seen: raise RuntimeError(f"Slug duplicado: {slug}")
  seen.add(slug)
  if any(slug in slugify(t) or slugify(t) in slug for t in existing_titles if slugify(t)): raise RuntimeError(f"Posible duplicado del día: {a['title']}")
  cleaned.append({"id":f"actualidad-{TODAY}-17-{index}-{slug}"[:180],"title":a["title"].strip(),"category":"Actualidad","author":"Redacción · Comunicadores Libres","date":TODAY,"excerpt":a["excerpt"].strip(),"body":body,"published":True,"featured":False,"sources":sources,"seo_title":a["title"].strip()[:180],"seo_description":a["excerpt"].strip()[:300],"slug":slug,"keywords":a.get("keywords",[])[:12]})
 url=f"{SUPABASE_URL}/rest/v1/articles?on_conflict=id"
 headers={"apikey":SUPABASE_KEY,"Authorization":f"Bearer {SUPABASE_KEY}","Content-Type":"application/json","Prefer":"resolution=merge-duplicates,return=representation"}
 saved=request_json(url,cleaned,headers)
 print(json.dumps({"date":TODAY,"argentina_run":"17:00","published_count":len(saved),"articles":[{"title":x["title"],"words":word_count(x["body"])} for x in saved]},ensure_ascii=False,indent=2))
 if len(saved)!=5: raise RuntimeError(f"Supabase guardó {len(saved)} de 5 artículos")
if __name__=="__main__": main()
