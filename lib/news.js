export const CATEGORIES=['top','business','technology','science','health','sports','entertainment','world'];
export const LANGS=['es','en','fr','all'];
export const COUNTRIES=['es','mx','us','co','ar','all'];
export const TTL=15*60*1000;
const cache=new Map(), pending=new Map();
export const failure=(status,message,code='error')=>Object.assign(new Error(message),{status,code});
export function safeUrl(raw){
 try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function validate(query={}){
 const one=(name,base)=>{const v=query[name]??base;if(typeof v!=='string')throw failure(400,'Parámetros inválidos.','invalid');return v;};
 const category=one('category','top'),q=one('q','').trim(),country=one('country','all'),language=one('language','es'),image=one('image','0'),page=one('page','');
 if(!CATEGORIES.includes(category)||!LANGS.includes(language)||!COUNTRIES.includes(country)||!['0','1'].includes(image)||q.length>100||page.length>600||!/^[a-zA-Z0-9_+=./%-]*$/.test(page))throw failure(400,'Parámetros inválidos.','invalid');
 return {category,q,country,language,image,page};
}
export function normalize(a,category){
 const title=typeof a.title==='string'?a.title.trim():'';
 const url=safeUrl(a.link||a.url);
 if(!title||!url)return null;
 const rawContent=typeof a.content==='string'?a.content.trim():'';
 const content=/^(ONLY AVAILABLE|ONLY FOR|upgrade|not available|premium users)/i.test(rawContent)?'':rawContent;
 const date=a.pubDate||a.published_at; let iso=null;
 if(typeof date==='string'){const d=new Date(date.includes('T')?date:date.replace(' ','T')+'Z');if(!isNaN(d))iso=d.toISOString();}
 return {id:String(a.article_id||a.id||url),title: title.slice(0,600),url,description:String(a.description||'').slice(0,4000),content:content.slice(0,40000),image:safeUrl(a.image_url||a.image),source:String(a.source_name||a.source?.name||a.source_id||'').slice(0,160),author:Array.isArray(a.creator)?a.creator.join(', ').slice(0,400):String(a.creator||'').slice(0,400),language:({spanish:'es',english:'en',french:'fr'})[String(a.language).toLowerCase()]||String(a.language||'').slice(0,10),date,iso,category:CATEGORIES.includes(a.category?.[0])?a.category[0]:category};
}
export async function getNews(query,env=process.env,fetcher=fetch){
 const filters=validate(query);
 if(env.NEWS_DEMO_MODE==='true'||!env.NEWSDATA_API_KEY)return {mode:'demo',articles:[],nextPage:null,total:0,cache:'none'};
 const key=JSON.stringify(filters),now=Date.now(),hit=cache.get(key);
 if(hit&&now-hit.time<TTL)return {...hit.value,cache:'hit'};
 if(pending.has(key))return pending.get(key);
 const task=(async()=>{
  const u=new URL('https://newsdata.io/api/1/latest');
  u.searchParams.set('apikey',env.NEWSDATA_API_KEY);
  u.searchParams.set('size','10');
  u.searchParams.set('category',filters.category);
  if(filters.q)u.searchParams.set('q',filters.q);
  if(filters.country!=='all')u.searchParams.set('country',filters.country);
  if(filters.language!=='all')u.searchParams.set('language',filters.language);
  if(filters.image==='1')u.searchParams.set('image','1');
  if(filters.page)u.searchParams.set('page',filters.page);
  let r,data;
  try{r=await fetcher(u,{signal:AbortSignal.timeout(10000)});data=await r.json();}
  catch{throw failure(504,'No se pudo conectar con el proveedor.','network');}
  if(!r.ok||data.status!=='success'){
   const status=[401,403,422,429,500,504].includes(r.status)?r.status:502;
   throw failure(status,'El proveedor no pudo procesar la consulta.',status===429?'quota':status===401||status===403?'credentials':'provider');
  }
  const value={mode:'live',articles:(Array.isArray(data.results)?data.results:[]).map(a=>normalize(a,filters.category)).filter(Boolean),nextPage:typeof (data.nextPage||data.next_page)==='string'?(data.nextPage||data.next_page):null,total:Number(data.totalResults||data.total_results)||0,cache:'miss'};
  for(const [k,v] of cache)if(now-v.time>=TTL)cache.delete(k);
  if(cache.size>=200)cache.delete(cache.keys().next().value);
  cache.set(key,{time:Date.now(),value});return value;
 })();pending.set(key,task);try{return await task;}finally{pending.delete(key);}
}
export function clearCache(){cache.clear();pending.clear();}
