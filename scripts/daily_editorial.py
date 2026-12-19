#!/usr/bin/env python3
"""Daily editorial pipeline for Comunicadores Libres. Runs only in GitHub Actions."""
import json, os, re, sys, unicodedata
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.request import Request, urlopen
from urllib.error import HTTPError

TZ = ZoneInfo("America/Argentina/Buenos_Aires")
TODAY = datetime.now(TZ).date().isoformat()
OPENAI_KEY = os.environ["OPENAI_API_KEY"]
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
MODEL = os.getenv("OPENAI_MODEL", "gpt-6.3-astra")

SCHEMA = {
  "type":"object","additionalProperties":False,
  "properties":{"articles":{"type":"array","items":{
    "type":"object","additionalProperties":False,
    "properties":{
      "title":{"type":"string"},"category":{"type":"string"},
      "author":{"type":"string"},"excerpt":{"type":"string"},
      "body":{"type":"string"},"slug":{"type":"string"},
      "keywords":{"type":"array","items":{"type":"string"}},
      "sources":{"type":"array","items":{"type":"object","additionalProperties":False,
        "properties":{"url":{"type":"string"},"title":{"type":"string"}},
        "required":["url","title"]}}
    },
    "required":["title","category","author","excerpt","body","slug","keywords","sources"]
  }}},
  "required":["articles"]
}

def request_json(url, payload=None, headers=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = Request(url, data=data, headers=headers or {}, method="POST" if data else "GET")
    try:
        with urlopen(req, timeout=240) as response:
            return json.loads(response.read().decode())
    except HTTPError as e:
        detail=e.read().decode(errors="replace")
        raise RuntimeError(f"HTTP {e.code} {url}: {detail[:1200]}")

def slugify(value):
    value=unicodedata.normalize("NFKD", value).encode("ascii","ignore").decode().lower()
    return re.sub(r"-+","-",re.sub(r"[^a-z0-9]+","-",value)).strip("-")[:105]

def generate():
    prompt=f"""
Fecha de hoy en Argentina: {TODAY}. Actuás como editor/a de investigación de Comunicadores Libres.
Prepará EXACTAMENTE seis borradores periodísticos originales, actuales y verificables para publicar HOY.
No inventes hechos, premios, montos, fechas, elegibilidad, lanzamientos, libros, títulos ni enlaces.
Usá búsqueda web en vivo. Cada artículo debe incluir al menos dos fuentes fiables cuando existan; priorizá organismos convocantes, editoriales, autores y sitios oficiales. URLs completas y específicas, no páginas inventadas.
PRIORIDAD EDITORIAL PERMANENTE PARA CULTURA, LIBROS Y ECONOMÍA DEL SECTOR: monitoreá y priorizá noticias, anuncios, convocatorias, informes, actividades, lanzamientos y oportunidades vinculadas con: Cámara Argentina del Libro; Fundación El Libro; Feria Internacional del Libro de Buenos Aires; Feria Internacional del Libro de Guadalajara; Feria Internacional del Libro de Bogotá; editoriales independientes; universidades y bibliotecas; revistas literarias y organizaciones culturales; agentes literarios y profesionales del sector audiovisual. Consultá primero sus sitios y canales oficiales cuando sean pertinentes, y complementá con medios especializados y fuentes primarias. No fuerces una noticia de cada institución todos los días: seleccioná lo más reciente, relevante y verificable, y evitá duplicados o anuncios vencidos. Esta prioridad debe orientar especialmente las noticias culturales/editoriales, los lanzamientos de libros y la búsqueda de convocatorias, sin desplazar la distribución general de seis artículos.\nNo copies textos de fuentes ni reproduzcas cuentos, letras o fragmentos extensos protegidos. Escribí resúmenes periodísticos propios, claros y útiles.
No escribas como Leandro A. Cuellar ni imites su voz. Autor: "Redacción · Comunicadores Libres".
Todos deben quedar como publicaciones recientes normales (el programa los insertará con featured=false).
Categorías permitidas: "Agenda política", "Cultura y literatura", "Economía y finanzas", "Empresas y negocios", "Comunicación e IA", "IA y comunicación", "Libres", "Lifestyle Bs. As.".

Distribución obligatoria:
A) 2 noticias actuales de interés público para Argentina o argentinos. Priorizar hechos de las últimas 24-72 horas; evitar rumores, opinión o contenido meramente promocional.
B) 2 convocatorias, concursos, becas o premios vigentes que admitan participantes argentinos y entreguen premio en dinero (ARS o moneda extranjera). Para cada una explicar quién puede postularse, país/nacionalidad admitida, monto exacto, moneda, fecha límite, requisitos esenciales y enlace a bases oficiales. Si no encontrás dos convocatorias que cumplan TODO y sigan abiertas, no inventes: devolvé solo las que puedas verificar.
C) 1 lanzamiento editorial de un libro reciente o anunciado oficialmente: título, autor, editorial, fecha/mercado y fuente oficial.
D) 1 publicación sobre un material real de Rondanini Publishing: libro, cuento, poesía o música de Luigi Pascal Rondanini / catálogo de Rondanini Publishing. Investigar en https://rondanini.com/, https://rondanini.com/books/ y https://rondanini.uk/; no atribuir obras ni datos sin verificar. Si no hay material nuevo verificable, elegir un título/material existente del catálogo y presentarlo como recomendación editorial contextualizada, no fingir lanzamiento reciente.

La respuesta debe ser JSON válido conforme al esquema. Devuelve de 4 a 6 artículos según la evidencia; nunca rellenes cupos con datos dudosos. Cada body debe tener 3-6 párrafos breves y contener contexto, datos concretos y utilidad para el lector. No uses Markdown en body. Cada slug único, en minúsculas y con guiones, sin fecha si no hace falta. Cada fuente debe ser una URL directa realmente consultada.
"""
    payload={
      "model":MODEL,
      "tools":[{"type":"web_search","search_context_size":"high"}],
      "input":prompt,
      "text":{"format":{"type":"json_schema","name":"cl_daily_editorial","strict":True,"schema":SCHEMA}},
      "max_tool_calls":12
    }
    result=request_json("https://api.openai.com/v1/responses",payload,{
      "Authorization":f"Bearer {OPENAI_KEY}","Content-Type":"application/json"
    })
    for item in result.get("output",[]):
        if item.get("type")=="message":
            for c in item.get("content",[]):
                if c.get("type")=="output_text":
                    return json.loads(c["text"])
    raise RuntimeError("OpenAI did not return structured article JSON")

def main():
    data=generate()
    articles=data.get("articles",[])
    if not 4 <= len(articles) <= 6:
        raise RuntimeError(f"Expected 4-6 evidence-backed articles, got {len(articles)}")
    # Never silently accept missing or malformed sources.
    cleaned=[]
    for a in articles:
        sources=a.get("sources",[])
        if len(sources)<1 or any(not s.get("url","").startswith("https://") for s in sources):
            raise RuntimeError(f"Missing verifiable https source for: {a.get('title')}")
        category=a.get("category","")
        if category not in {"Agenda política","Cultura y literatura","Economía y finanzas","Empresas y negocios","Comunicación e IA","IA y comunicación","Libres","Lifestyle Bs. As."}:
            raise RuntimeError(f"Invalid category: {category}")
        slug=slugify(a.get("slug") or a["title"])
        article_id=f"auto-{TODAY}-{slug}"[:180]
        cleaned.append({
          "id":article_id,"title":a["title"].strip(),"category":category,
          "author":"Redacción · Comunicadores Libres","date":TODAY,
          "excerpt":a["excerpt"].strip(),"body":a["body"].strip(),
          "published":True,"featured":False,"sources":sources,
          "seo_title":a["title"].strip()[:180],
          "seo_description":a["excerpt"].strip()[:300],
          "slug":slug,"keywords":a.get("keywords",[])[:12]
        })
    # Upsert is idempotent for a rerun on the same day.
    url=f"{SUPABASE_URL}/rest/v1/articles?on_conflict=id"
    headers={
      "apikey":SUPABASE_KEY,"Authorization":f"Bearer {SUPABASE_KEY}",
      "Content-Type":"application/json",
      "Prefer":"resolution=merge-duplicates,return=representation"
    }
    saved=request_json(url,cleaned,headers)
    print(json.dumps({"date":TODAY,"published_count":len(saved),"titles":[x["title"] for x in saved]},ensure_ascii=False,indent=2))
    if len(saved)!=len(cleaned):
        raise RuntimeError(f"Supabase returned {len(saved)} rows for {len(cleaned)} articles")

if __name__=="__main__":
    main()
