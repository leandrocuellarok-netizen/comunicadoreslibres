import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const SITE = 'https://libres.sbs';
const DIST = path.resolve('dist');
const read = relative => fs.readFile(path.join(DIST, relative), 'utf8');

const home = await read('index.html');
assert.match(home, /class="prerendered-home-fallback"/, 'Homepage must contain meaningful static fallback content');
assert.match(home, /Saber comunicar, buscar perspectivas y ser libres\./, 'Homepage fallback must include the publication identity');
assert.match(home, /class="prerendered-header"/, 'Homepage fallback must include section navigation');
assert.match(home, /class="prerendered-card"/, 'Homepage fallback must include published article cards');
assert.ok(home.includes('href="/agenda/"'), 'Homepage fallback must link to a section');
const mainEntry = await fs.readFile(path.resolve('src/main.tsx'), 'utf8');
assert.ok(mainEntry.includes("root.querySelector('.prerendered-home-fallback')"), 'Startup failure must preserve the homepage fallback');
const appSource = await fs.readFile(path.resolve('src/App.tsx'), 'utf8');
const prerenderSource = await fs.readFile(path.resolve('scripts/prerender-articles.mjs'), 'utf8');
const articleSourcesSource = await fs.readFile(path.resolve('src/lib/article-sources.js'), 'utf8');
const articleSourcesTypes = await fs.readFile(path.resolve('src/lib/article-sources.d.ts'), 'utf8');
const imageValidationSource = await fs.readFile(path.resolve('src/lib/image-validation.js'), 'utf8');
assert.ok(appSource.includes("import { normalizeArticleSources } from './lib/article-sources.js';"), 'Client article rendering must normalize legacy and structured source records');
assert.ok(prerenderSource.includes("import { normalizeArticleSources } from '../src/lib/article-sources.js';"), 'Static article rendering must use the same source normalizer');
assert.ok(articleSourcesSource.includes('export function normalizeArticleSources'), 'The source normalizer must be available to both renderers');
assert.ok(articleSourcesTypes.includes('normalizeArticleSources(sources: unknown): NormalizedArticleSource[]'), 'The shared source normalizer must expose a TypeScript declaration for strict client compilation');
assert.ok(prerenderSource.includes("import { imageExtensionForMimeType } from '../src/lib/image-validation.js';") && prerenderSource.includes('imageExtensionForMimeType(match[1])') && imageValidationSource.includes("'image/avif': 'avif'"), 'Prerendered embedded images must retain their MIME-matched file extension, including AVIF');
assert.ok(appSource.includes("import { resolveEditorialRoute } from './lib/editorial-route.js';"), 'The app must use the shared editorial route resolver');
assert.ok(appSource.includes('resolveEditorialRoute(window.location.pathname,window.location.hash,sectionPaths)'), 'Clean article URLs and hash routes must be resolved from the current location');
assert.ok(appSource.includes("window.addEventListener('popstate',sync)"), 'Browser back and forward navigation must resynchronize the route');
assert.ok(appSource.includes('routeArticlePending'), 'An unresolved direct article route must not fall through to the homepage');
assert.ok(appSource.includes('const openArticle=(a:Article)=>{const sectionSlug=getArticleCategoryPath(a.category,sectionPaths,slugify);window.location.hash=`#/${sectionSlug}/${articleSlug(a)}`;}'), 'Opening an article must use the supported hash-based route');
assert.ok(appSource.includes('resolveEditorialRoute(window.location.pathname,window.location.hash,sectionPaths)'), 'Hash-based article navigation must resolve through the shared route resolver');
assert.ok(appSource.includes("window.location.hash='#/admin'"), 'Editorial access must navigate to the persistent #/admin route');
assert.ok(appSource.includes("const isEditor = session?.user?.app_metadata?.role === 'editor'"), 'Editorial controls must depend on the editor app_metadata role');
assert.ok(appSource.includes('const persistArticle=async(item:Article)=>{if(!isEditor)'), 'Article persistence must reject non-editors');
assert.ok(appSource.includes("const signIn=async()=>{setBusy(true);setAuthError('');try{"), 'Editorial sign-in must handle rejected authentication requests');
assert.ok(appSource.includes("const signOut=async()=>{setAuthError('');try{const {error}=await supabase.auth.signOut();if(error){setAuthError('No se pudo cerrar la sesión. Revisá la conexión e intentá nuevamente.');return;}}catch{setAuthError('No se pudo cerrar la sesión. Revisá la conexión e intentá nuevamente.');}};"), 'Editorial sign-out must surface Supabase errors and network failures');
assert.ok(appSource.split('{authError&&<small role="alert">{authError}</small>}').length - 1 >= 3, 'Authentication errors must remain visible after sign-in and sign-out attempts');
assert.ok(appSource.includes('let authEventObserved=false;') && appSource.includes('onAuthStateChange((_event,next)=>{authEventObserved=true;setSession(next)})'), 'Auth state events must take precedence over a late session bootstrap');
assert.ok(appSource.includes('if(sessionError)throw sessionError;') && appSource.includes("catch{if(alive&&!authEventObserved){setSession(null);setAuthError('No se pudo recuperar la sesión. Volvé a ingresar.');}}"), 'Session restoration failures must be handled without leaving an unhandled rejection');
assert.ok(appSource.includes("}catch{setAuthError('No se pudo completar el ingreso. Revisá la conexión e intentá nuevamente.');}finally{setBusy(false)}};"), 'Editorial sign-in must always release the busy state');
assert.ok(appSource.includes("supabase.from('articles').select('*').order('date',{ascending:false})") && appSource.includes("return()=>{alive=false}},[isEditor]);"), 'Article list must refresh when editor permissions change after authentication');
assert.ok(appSource.includes("resolveCmsQuery(()=>{const articleQuery=supabase.from('articles').select('*').order('date',{ascending:false});") && appSource.includes("return isEditor?articleQuery:articleQuery.eq('published',true)});"), 'Public and non-editor sessions must not request unpublished article records');
assert.ok(appSource.includes("const CMS_ARTICLE_IDS_KEY = 'cl_cms_article_ids'"), 'Known CMS article IDs must have a persistent cache marker');
assert.ok(appSource.includes('const [cmsSyncReady,setCmsSyncReady]=useState(false)') && appSource.includes('setCmsSyncReady(true)'), 'Browser cache writes must wait until the first successful Supabase article sync');
assert.ok(appSource.includes('useEffect(()=>{if(!cmsSyncReady)return;try{const cmsIds=new Set(cmsArticleIds);') && appSource.includes('},[articles,cmsArticleIds,cmsSyncReady]);'), 'Browser cache persistence must remain disabled until CMS article IDs are known');
assert.ok(appSource.includes('const knownCmsIds = new Set(readKnownCmsArticleIds())'), 'Cached browser articles must exclude previously identified CMS records');
assert.ok(appSource.includes('const knownCmsIds=new Set([...readKnownCmsArticleIds(),...cmsIds])'), 'CMS article IDs must be retained as tombstones across refreshes');
assert.ok(appSource.includes('current.filter(a=>!knownCmsIds.has(a.id))'), 'Deleted CMS records must not be merged back from browser cache');
assert.ok(appSource.includes('articles.filter(a=>!cmsIds.has(a.id))'), 'Only local-only articles may be persisted in the browser cache');
assert.ok(appSource.includes('articles.filter(a=>a.published&&!isHiddenArticle(a))'), 'Hidden articles must be excluded from public client-side lists');
assert.ok(appSource.includes('articles.find(a=>!isHiddenArticle(a)&&articleSlug(a)===routeSlug)'), 'Hidden articles must not open through a stale public article route');
assert.ok(prerenderSource.includes("const HIDDEN_ARTICLE_IDS = new Set(['izquierda-socialista-contacto-juan-carlos-giordano-2026', 'contacto-prensa-juan-carlos-giordano'])"), 'Static rendering must share the hidden Giordano article IDs');
assert.ok(prerenderSource.includes('.filter(article => !isHiddenArticle(article))'), 'Static pages and sitemap inputs must exclude hidden articles');
assert.ok(appSource.includes('const deleteArticle=async(id:string)=>{if(!isEditor)'), 'Article deletion must reject non-editors');
assert.ok(appSource.includes('const uploadArticleImage=async(file:File)=>{if(!isEditor)'), 'Image uploads must reject non-editors');
assert.ok(appSource.includes('file.size>8*1024*1024'), 'Image uploads must enforce the 8 MB limit');
assert.ok(appSource.includes("const input=e.currentTarget;const file=input.files?.[0];input.value='';if(file)void uploadArticleImage(file)"), 'Image picker must reset after selection so the same file can be retried');
assert.ok(appSource.includes("const storage=supabase.storage.from('cl-article-images');") && appSource.includes('storage.upload(path,file)'), 'Article images must use the configured storage bucket');
assert.ok(appSource.includes('await verifyUploadedPublicImage(data.publicUrl,file.type,path,storage)') && appSource.includes('if(!verification.verified)'), 'Uploaded images must be publicly verified before they are attached to an article');
assert.ok(appSource.includes("import { hasSupportedImageSignature } from './lib/image-validation.js';") && appSource.includes('hasSupportedImageSignature(file.type,signature)'), 'Image uploads must verify file signatures before sending bytes to public storage');
assert.ok(appSource.includes("const uploadTargetId=form.id;const imageAltAtUploadStart=form.imageAlt??'';") && appSource.includes('applyUploadedImage(old,uploadTargetId,data.publicUrl,imageAltAtUploadStart)'), 'An asynchronous image upload must update only its originating article and preserve alt text edited during the upload');
assert.ok(appSource.includes("const saveInProgress=useRef(false);") && appSource.includes('const save=()=>runExclusive(saveInProgress,async()=>{'), 'Editorial saves must ignore overlapping submissions');
assert.ok(appSource.includes('disabled={uploadingImage||saving} onClick={save}'), 'The save action must be disabled while an editorial save is pending');
assert.ok(appSource.includes("<button disabled={uploadingImage||saving} onClick={()=>{setForm(a);setEditorialError('')}}>EDITAR</button>"), 'Article switching must remain disabled while an image upload or save is in progress and clear stale validation feedback');
assert.ok(appSource.includes('<button disabled={uploadingImage||saving} onClick={()=>deleteArticle(a.id)}>ELIMINAR</button>'), 'Article deletion must remain disabled while an image upload or save is in progress');
assert.doesNotMatch(appSource, /desde el CMS/i, 'The interface must not describe the integrated editorial panel as a CMS');
assert.match(home, /<link rel="canonical" href="https:\/\/libres\.sbs\/"\s*\/>/, 'Homepage canonical must be present');

const sitemap = await read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.ok(urls.includes(SITE + '/'), 'Sitemap must include the homepage');
assert.equal(new Set(urls).size, urls.length, 'Sitemap must not contain duplicate URLs');

for (const category of ['agenda', 'lifestyle-bs-as', 'ciencia-ia', 'empresas-negocios', 'ia-comunicacion', 'cultura-literatura']) {
  const url = SITE + '/' + category + '/';
  const html = await read(category + '/index.html');
  assert.match(html, /class="prerendered-category"/, category + ' must have a static category page');
  assert.ok(html.includes('href="' + url + '"'), category + ' must declare its canonical URL');
}

assert.ok(!urls.some(url => url.includes('/contacto-prensa-juan-carlos-giordano/')), 'Sitemap must never expose the hidden Giordano article');
assert.ok(urls.some(url => /^https:\/\/libres\.sbs\/[^/]+\/[^/]+\/$/.test(url)), 'Sitemap must include at least one published article page');

let articleCount = 0;
for (const url of urls) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  if (pathname === '/') continue;
  const segments = pathname.split('/').filter(Boolean);
  const relative = segments.join('/') + '/index.html';
  const html = await read(relative);
  assert.ok(html.includes('href="' + url + '"'), 'Canonical URL must match sitemap entry: ' + url);
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  assert.ok(schemas.length > 0, 'Structured data must be valid JSON-LD: ' + url);
  if (segments.length === 2) {
    articleCount += 1;
    assert.match(html, /class="prerendered-article"/, 'Article must be readable without JavaScript: ' + url);
    assert.match(html, /class="prerendered-header"/, 'Article must include static section navigation: ' + url);
    assert.ok(html.includes('href="/' + segments[0] + '/"'), 'Article must link to its category: ' + url);
    assert.ok(schemas.some(schema => schema['@type'] === 'NewsArticle'), 'NewsArticle schema must exist: ' + url);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"\s*\/>/, 'Twitter card must use a large image: ' + url);
    const twitterTitle = html.match(/<meta name="twitter:title" content="([^"]*)"\s*\/>/);
    const twitterDescription = html.match(/<meta name="twitter:description" content="([^"]*)"\s*\/>/);
    const twitterImage = html.match(/<meta name="twitter:image" content="([^"]*)"\s*\/>/);
    const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"\s*\/>/);
    const ogDescription = html.match(/<meta property="og:description" content="([^"]*)"\s*\/>/);
    const ogImage = html.match(/<meta property="og:image" content="([^"]*)"\s*\/>/);
    assert.ok(twitterTitle && twitterTitle[1] === ogTitle?.[1], 'Twitter and Open Graph titles must match: ' + url);
    assert.ok(twitterDescription && twitterDescription[1] === ogDescription?.[1], 'Twitter and Open Graph descriptions must match: ' + url);
    assert.ok(twitterImage && twitterImage[1] === ogImage?.[1], 'Twitter and Open Graph images must match: ' + url);
    assert.match(html, /<meta property="article:published_time" content="\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z"\s*\/>/, 'Article publication time must be explicit: ' + url);
    assert.match(html, /<meta property="article:section" content="[^"]+"\s*\/>/, 'Article section metadata must be explicit: ' + url);
  } else if (segments.length === 1) {
    assert.match(html, /class="prerendered-category"/, 'Category must be statically rendered: ' + url);
    assert.ok(schemas.some(schema => schema['@type'] === 'CollectionPage'), 'CollectionPage schema must exist: ' + url);
  }
}
const lifestyleCategoryHtml = await read('lifestyle-bs-as/index.html');
assert.ok(lifestyleCategoryHtml.includes('<h2>Últimas noticias</h2>'), 'Lifestyle Bs. As. must show its Últimas noticias feed');
assert.ok(lifestyleCategoryHtml.includes('Discursos, estilo de vida y silver economy: ‘Envejecer pareciera que está mal’, explica Vanina Suárez'), 'Lifestyle Bs. As. must list the Vanina article');
const vaninaArticleUrl = SITE + '/lifestyle-bs-as/vanina-suarez-envejecimiento-longevidad-silver-economy/';
assert.ok(urls.includes(vaninaArticleUrl), 'The Vanina article must be present in the sitemap');
const vaninaHtml = await read('lifestyle-bs-as/vanina-suarez-envejecimiento-longevidad-silver-economy/index.html');
assert.ok(vaninaHtml.includes('<h1>Discursos, estilo de vida y silver economy: ‘Envejecer pareciera que está mal’, explica Vanina Suárez</h1>'), 'The Vanina article must be statically readable at its canonical URL');
assert.ok(vaninaHtml.includes('La llamada silver economy reúne actividades, productos y servicios vinculados con las necesidades'), 'The Vanina article body must be present in the static page');

const apanneArticleUrl = SITE + '/agenda/discapacidad-apanne-lla-escobar-milei/';
assert.ok(urls.includes(apanneArticleUrl), 'The published APANNE article must be present in the sitemap');
const apanneHtml = await read('agenda/discapacidad-apanne-lla-escobar-milei/index.html');
assert.ok(apanneHtml.includes('<h1>La discapacidad en agenda periodística: Milei y La Libertad Avanza en Escobar</h1>'), 'The APANNE article must be statically readable at its canonical URL');
assert.ok(apanneHtml.includes('APANNE'), 'The APANNE article body must be present in the static page');
assert.ok(articleCount >= 1, 'Sitemap must include published article pages');

const yaleArticleUrl = SITE + '/empresas-negocios/yale-ninos-ucranianos-traslados-rusia-riesgos-empresas-2026/';
assert.ok(urls.includes(yaleArticleUrl), 'The Yale article must be present in the sitemap');
const yaleHtml = await read('empresas-negocios/yale-ninos-ucranianos-traslados-rusia-riesgos-empresas-2026/index.html');
assert.ok(yaleHtml.includes('<h1>Yale estima que hasta 38.601 niños ucranianos fueron trasladados a Rusia: las implicancias para las empresas</h1>'), 'The Yale article must be statically readable at its canonical URL');
assert.ok(yaleHtml.includes('Count ing') === false, 'Yale article must not contain malformed source fragments');

console.log('Smoke tests passed: homepage, 3 required category routes, ' + articleCount + ' article URLs, sitemap canonicals, and JSON-LD.');
