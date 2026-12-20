#!/usr/bin/env python3
"""Publish three rotating, verified Argentina news stories for Comunicadores Libres."""
import json, os, re, unicodedata
from datetime import datetime, timedelta
from difflib import SequenceMatcher
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from zoneinfo import ZoneInfo

TZ = ZoneInfo("America/Argentina/Buenos_Aires")
NOW = datetime.now(TZ)
TODAY = NOW.date()
TODAY_STR = TODAY.isoformat()
OPENAI_KEY = os.getenv("OPENAI_API_KEY", "").strip()
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
MODEL = os.getenv("OPENAI_MODEL", "gpt-6.3-astra")
AREAS = [("Sociedad", "sociedad"), ("Política", "politica"), ("Cultura", "cultura"), ("Geopolítica", "geopolitica"), ("Cine", "cine")]

def request_json(url, payload=None, headers=None):
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    req = Request(url, data=data, headers=headers or {}, method="POST" if data is not None else "GET")
    try:
        with urlopen(req, timeout=300) as response:
            raw = response.read().decode("utf-8")
            return json.loads(raw) if raw else []
    except HTTPError as exc:
        raise RuntimeError(f"HTTP {exc.code} {url}: {exc.read().decode(errors='replace')[:1500]}") from exc

def slugify(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", value)).strip("-")[:105]

def word_count(value):
    return len(re.findall(r"\b[\wÁÉÍÓÚÜÑáéíóúüñ]+\b", value))

def area_slug(area):
    for label, slug in AREAS:
        if area == label:
            return slug
    raise RuntimeError(f"Área editorial no permitida: {area}")

def daily_areas():
    start = TODAY.toordinal() % len(AREAS)
    return [AREAS[(start + offset) % len(AREAS)][0] for offset in range(3)]

def supabase_headers():
    return {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}"}

def recent_articles():
    cutoff = (TODAY - timedelta(days=14)).isoformat()
    query = urlencode({"select":"id,title,slug,keywords,date","category":"eq.Actualidad","published":"eq.true","date":f"gte.{cutoff}","order":"date.desc","limit":"250"})
    return request_json(f"{SUPABASE_URL}/rest/v1/articles?{query}", headers=supabase_headers())

def generate(areas, recent_titles):
    item_schema = {
        "type":"object","additionalProperties":False,
        "properties":{
            "title":{"type":"string"},"area":{"type":"string","enum":areas},
            "excerpt":{"type":"string"},"body":{"type":"string"},"slug":{"type":"string"},
            "keywords":{"type":"array","items":{"type":"string"}},
            "sources":{"type":"array","minItems":2,"items":{
                "type":"object","additionalProperties":False,
                "properties":{"url":{"type":"string"},"title":{"type":"string"}},
                "required":["url","title"]}}
        },
        "required":["title","area","excerpt","body","slug","keywords","sources"]
    }
    schema={"type":"object","additionalProperties":False,"properties":{"articles":{"type":"array","minItems":len(areas),"maxItems":len(areas),"items":item_schema}},"required":["articles"]}
    prompt=f"""
Fecha y hora local de Argentina: {NOW.isoformat()}.
Actuás como mesa periodística de investigación de Comunicadores Libres. Prepará EXACTAMENTE {len(areas)} noticias nuevas, importantes y publicables hoy, una por cada área asignada: {json.dumps(areas, ensure_ascii=False)}.
La sección CMS siempre es "Actualidad". El área temática debe quedar en el primer keyword y coincidir exactamente con el campo area.
ÁREAS:
- Sociedad: empleo, educación, salud pública, derechos, seguridad, ciencia con impacto social, conflictos y transformaciones comunitarias.
- Política: decisiones de gobierno, Congreso, justicia, elecciones, partidos, instituciones y políticas públicas.
- Cultura: libros, artes, patrimonio, música, pensamiento, industria cultural y debates argentinos.
- Geopolítica: relaciones internacionales, conflictos, diplomacia, comercio, energía y seguridad global, siempre explicando consecuencias para Argentina o la región.
- Cine: cine argentino y latinoamericano, industria audiovisual, estrenos, festivales, premios, políticas de producción, plataformas y representación.
Actualidad: investigá con búsqueda web en vivo. Priorizá hechos de las últimas 24-72 horas; podés ampliar hasta siete días si el tema sigue teniendo consecuencias actuales y explicás por qué. No inventes novedades para completar un área: si no hay una noticia importante y verificable, el proceso debe fallar y no publicar. Cada pieza debe tener un hecho central distinto.
No repitas ni recicles estas noticias recientes del CMS: {json.dumps(recent_titles, ensure_ascii=False)}. Evitá duplicados entre las piezas.
EXTENSIÓN: cada nota debe tener entre 330 y 400 palabras, con un total de entre 1.000 y 1.200 palabras para las tres. Título y bajada informativos, sin clickbait.
FORMA DE ESCRITURA: periodismo de análisis con contexto histórico, precisión conceptual y atención a cómo el lenguaje construye legitimidad, autoridad, conflicto y memoria. Prosa sobria, firme, clara y con ritmo; párrafos breves; argumentos antes que adjetivos. Hacer visibles las tensiones institucionales y humanas sin convertir la nota en ensayo académico. Referencias a filosofía implícitas, integradas en preguntas sobre libertad, justicia, poder, responsabilidad, memoria, verdad o vida común. Referencias cinematográficas sutiles y pertinentes, como imagen narrativa que ilumina el hecho; no forzar títulos ni repetir películas. No imites literalmente la voz de ningún autor o periodista.
CONTENIDO: qué pasó, cuándo, quiénes intervienen, antecedentes, qué está confirmado y qué sigue en discusión, datos concretos, posiciones relevantes, consecuencias ciudadanas y por qué importa ahora. Distinguir hechos, declaraciones, denuncias, hipótesis y análisis. No presentar denuncia como condena, promesa como resultado ni encuesta como elección.
FUENTES: mínimo dos fuentes específicas y realmente consultadas por nota; preferir documentos oficiales, estadísticas, expedientes, comunicados originales y medios confiables e independientes. Usar dominios distintos cuando sea posible. URLs HTTPS específicas, no portadas genéricas. No inventar enlaces, citas, cifras ni fechas. No copiar textos protegidos.
ENFOQUE: pluralismo, instituciones republicanas, libertad de expresión, derechos, oportunidades, trabajo, educación y responsabilidad pública. No hacer propaganda partidaria ni caricaturizar oficialismo u oposición. Distinguir gobierno, Estado, sociedad y ciudadanía.
Autor fijo en CMS: "Redacción · Comunicadores Libres". No mencionar a Leandro A. Cuellar ni atribuirle estas notas.
Devolvé únicamente JSON válido según el esquema. Cada cuerpo sin Markdown, 330-400 palabras. Los tres cuerpos juntos deben sumar 1.000-1.200 palabras.
"""
    payload={"model":MODEL,"tools":[{"type":"web_search","search_context_size":"high"}],"input":prompt,
      "text":{"format":{"type":"json_schema","name":"cl_three_argentina_news","strict":True,"schema":schema}},
      "max_output_tokens":12000,"max_tool_calls":18}
    result=request_json("https://api.openai.com/v1/responses",payload,{"Authorization":f"Bearer {OPENAI_KEY}","Content-Type":"application/json"})
    for item in result.get("output",[]):
        if item.get("type")=="message":
            for content in item.get("content",[]):
                if content.get("type")=="output_text": return json.loads(content["text"])
    raise RuntimeError("OpenAI no devolvió las noticias estructuradas.")

def main():
    if not OPENAI_KEY: raise RuntimeError("Falta configurar el secreto OPENAI_API_KEY en GitHub.")
    if not SUPABASE_URL or not SUPABASE_KEY: raise RuntimeError("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.")
    areas=daily_areas()
    recent=recent_articles()
    existing_ids={row.get("id") for row in recent}
    existing_titles=[row.get("title","") for row in recent]
    missing=[area for area in areas if f"actualidad-{TODAY_STR}-{area_slug(area)}" not in existing_ids]
    if not missing:
        print(json.dumps({"date":TODAY_STR,"status":"already_published","areas":areas},ensure_ascii=False))
        return
    generated=generate(missing,existing_titles).get("articles",[])
    if len(generated)!=len(missing): raise RuntimeError(f"Se esperaban {len(missing)} noticias y llegaron {len(generated)}.")
    cleaned=[]; seen_titles=[]; total_words=0
    for article in generated:
        area=article.get("area","")
        if area not in missing or any(item["area"]==area for item in cleaned): raise RuntimeError(f"Área ausente, inesperada o duplicada: {area}")
        body=article.get("body","").strip(); words=word_count(body)
        if not 300<=words<=420: raise RuntimeError(f"Extensión inválida ({words} palabras): {article.get('title')}")
        total_words+=words
        title=article.get("title","").strip()
        for prior in existing_titles+seen_titles:
            if prior and SequenceMatcher(None,slugify(title),slugify(prior)).ratio()>=0.78: raise RuntimeError(f"Posible noticia duplicada: {title}")
        seen_titles.append(title)
        sources=article.get("sources",[])
        domains={urlparse(source.get("url","")).netloc.lower().removeprefix("www.") for source in sources}
        if len(sources)<2 or len(domains)<2 or any(not source.get("url","").startswith("https://") for source in sources):
            raise RuntimeError(f"Fuentes insuficientes o no independientes: {title}")
        slug=slugify(article.get("slug") or title)
        keywords=[area]+[word for word in article.get("keywords",[]) if word.lower()!=area.lower()]
        cleaned.append({"id":f"actualidad-{TODAY_STR}-{area_slug(area)}","title":title,"category":"Actualidad",
          "author":"Redacción · Comunicadores Libres","date":TODAY_STR,"excerpt":article.get("excerpt","").strip(),
          "body":body,"published":True,"featured":False,"sources":sources,"seo_title":title[:180],
          "seo_description":article.get("excerpt","").strip()[:300],"slug":slug,"keywords":keywords[:12]})
    if len(missing)==3 and not 1000<=total_words<=1200: raise RuntimeError(f"Extensión total inválida: {total_words} palabras; se requieren 1.000-1.200.")
    if len(missing)==3 and len({item["area"] for item in generated})!=3: raise RuntimeError("Las tres áreas del día no están cubiertas.")
    url=f"{SUPABASE_URL}/rest/v1/articles?on_conflict=id"
    headers={**supabase_headers(),"Content-Type":"application/json","Prefer":"resolution=merge-duplicates,return=representation"}
    saved=request_json(url,cleaned,headers)
    if len(saved)!=len(cleaned): raise RuntimeError(f"Supabase guardó {len(saved)} de {len(cleaned)} noticias.")
    print(json.dumps({"date":TODAY_STR,"areas":areas,"published_count":len(saved),"total_words":total_words,
      "articles":[{"title":item["title"],"area":item["keywords"][0],"words":word_count(item["body"])} for item in saved]},ensure_ascii=False,indent=2))

if __name__=="__main__": main()
