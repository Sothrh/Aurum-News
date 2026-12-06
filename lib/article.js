import https from 'node:https';
import {lookup} from 'node:dns/promises';
import ipaddr from 'ipaddr.js';
import {load} from 'cheerio';
import {failure,safeUrl} from './news.js';
const MAX_BYTES=1_000_000,cache=new Map();
export function isPublicIP(ip){try{return ipaddr.process(ip).range()==='unicast';}catch{return false;}}
export function allowedUrl(raw,env=process.env){
 const safe=safeUrl(raw);if(!safe)throw failure(400,'URL inválida.','invalid');
 const u=new URL(safe),hosts=(env.ARTICLE_ALLOWED_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(u.protocol!=='https:'||u.port||!hosts.includes(u.hostname.toLowerCase()))throw failure(403,'La lectura completa no está autorizada para esta fuente.','source');
 return u;
}
async function requestPinned(url){
 const addresses=await lookup(url.hostname,{all:true,verbatim:true});
 if(!addresses.length||addresses.some(x=>!isPublicIP(x.address)))throw failure(403,'Destino no permitido.','source');
 const target=addresses[0];
 return new Promise((resolve,reject)=>{
  const req=https.request(url,{method:'GET',headers:{'User-Agent':'AurumNewsAcademic/1.0','Accept':'text/html,text/plain'},lookup:(_h,_opts,cb)=>{if(_opts.all)cb(null,[target]);else cb(null,target.address,target.family);}},res=>{
   if(res.statusCode!==200){res.resume();return reject(failure(502,'La fuente no permite esta consulta.','source'));}
   if(!/text\/(html|plain)/i.test(res.headers['content-type']||'')){res.resume();return reject(failure(415,'Formato no admitido.','source'));}
   let bytes=0;const parts=[];res.on('data',b=>{bytes+=b.length;if(bytes>MAX_BYTES){req.destroy();reject(failure(413,'Artículo demasiado grande.','source'));}else parts.push(b);});res.on('end',()=>resolve(Buffer.concat(parts).toString('utf8')));res.on('error',reject);
  });
  req.setTimeout(7000,()=>req.destroy(new Error('timeout')));req.on('error',reject);req.end();
 });
}
export function extract(html){
 const $=load(html);$('script,style,nav,aside,footer,header,form,iframe,figure,button,[role="navigation"],[class*="advert"],[class*="cookie"],[id*="cookie"]').remove();
 const root=$('article').first().length?$('article').first():$('main').first();
 const paragraphs=root.find('p').map((_,el)=>$(el).text().replace(/\s+/g,' ').trim()).get().filter(s=>s.length>=25);
 const author=$('meta[name="author"]').attr('content')||$('[rel="author"]').first().text()||'';
 const title=$('h1').first().text().trim()||$('title').text().trim();
 return {title:title.slice(0,600),author:author.trim().slice(0,400),paragraphs:paragraphs.slice(0,80),full:true};
}
export async function getArticle(raw,env=process.env){
 const url=allowedUrl(raw,env),key=url.href,hit=cache.get(key);
 if(hit&&Date.now()-hit.time<900000)return hit.value;
 // Only publisher domains explicitly authorized for extraction/republication may be enabled.
 // Never follow redirects or bypass access restrictions. Honor explicit robots restrictions.
 const robotsURL=new URL('/robots.txt',url.origin);
 let robots='';try{robots=await requestPinned(robotsURL);}catch{throw failure(403,'No se pudo verificar la política de la fuente.','source');}
 // Conservative: if any applicable or unspecified Disallow rule matches, do not request the article.
 if(robots.split(/\r?\n/).some(line=>{const m=line.match(/^\s*Disallow:\s*([^#]+)/i);if(!m)return false;const rule=m[1].trim();if(!rule)return false;const pattern=rule.replace(/[.+?^$${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*');return new RegExp('^'+pattern).test(url.pathname+url.search);}))throw failure(403,'La fuente restringe esta ruta.','source');
 const value=extract(await requestPinned(url));
 if(!value.paragraphs.length)throw failure(404,'No se encontró texto editorial disponible.','source');
 if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{time:Date.now(),value});return value;
}
