import {NewsCacheManager,PAGE_SIZE} from './cacheManager.js';
import {dict,categories,catNames,langNames,countryNames,locales} from './i18n.js';
import {demoPage} from './mockData.js';
const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
let ui='es',theme='dark';try{ui=localStorage.getItem('aurum_language')||'es';theme=localStorage.getItem('aurum_theme')||'dark';}catch{}if(!dict[ui])ui='es';if(!['dark','light'].includes(theme))theme='dark';
let filters={category:'top',q:'',country:'all',language:ui,image:'0'},page=1,requestId=0,readId=0,activeArticle=null,currentText='',currentLang=ui,debounce,info=null;
const cache=new NewsCacheManager(),safeUrl=raw=>{try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}},t=k=>dict[ui][k]||k,cat=k=>catNames[ui][categories.indexOf(k)]||k,langName=k=>langNames[ui][['es','en','fr','all'].indexOf(k)]||k;
function optionList(node,values,labels,selected){node.replaceChildren(...values.map((v,i)=>{const o=el('option','',labels[i]);o.value=v;return o;}));node.value=selected;}
function applyUi(){
 document.documentElement.lang=ui;document.documentElement.dataset.theme=theme;$('uiLang').value=ui;$('theme').textContent=theme==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',t('theme'));
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));document.querySelectorAll('[data-placeholder]').forEach(n=>n.placeholder=t(n.dataset.placeholder));
 optionList($('country'),['es','mx','us','co','ar','all'],countryNames[ui],filters.country);
 optionList($('language'),['es','en','fr','all'],langNames[ui],filters.language);
 const d=new Date();$('date').textContent=new Intl.DateTimeFormat(locales[ui],{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);$('editionDate').textContent=new Intl.DateTimeFormat(locales[ui],{month:'short',day:'numeric'}).format(d);
 drawNav();$('tickerText').textContent=t('loading');
}
function drawNav(){const glyph=['◉','▣','⌘','✦','✚','◈','♫','◎'];$('categories').replaceChildren(...categories.map((k,i)=>{const b=el('button',k===filters.category?'active':'');b.append(el('span','',glyph[i]),document.createTextNode(cat(k)));b.setAttribute('aria-pressed',String(k===filters.category));b.onclick=()=>{filters.category=k;page=1;drawNav();load();};return b;}));}
function relative(iso){if(!iso)return t('unknown');const diff=(Date.now()-Date.parse(iso))/1000;if(!Number.isFinite(diff))return t('unknown');const fmt=new Intl.RelativeTimeFormat(locales[ui],{numeric:'auto'});if(diff<60)return fmt.format(0,'second');if(diff<3600)return fmt.format(-Math.floor(diff/60),'minute');if(diff<86400)return fmt.format(-Math.floor(diff/3600),'hour');return fmt.format(-Math.floor(diff/86400),'day');}
function image(img,src){img.src=safeUrl(src)||'/assets/fallback-news.svg';img.onerror=()=>{img.onerror=null;img.src='/assets/fallback-news.svg';};}
function card(a){const n=el('article','card'),img=el('img','cover');image(img,a.image);img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';n.append(img);const c=el('div','card-content'),m=el('div','card-meta');m.append(el('span','',cat(a.category)),el('span','',relative(a.iso)));c.append(m,el('h3','',a.title),el('p','',NewsCacheManager.truncateToWords(a.description||a.content,20)),el('span','source-name',a.source||t('unknown')));const f=el('div','card-foot');const words=(a.content||a.description||'').split(/\s+/).length;f.append(el('span','',Math.max(1,Math.ceil(words/200))+' '+t('min')));const b=el('button','',t('read')+' ↗');b.onclick=()=>openArticle(a);f.append(b);c.append(f);n.append(c);return n;}
function status(message,retry=false){$('status').replaceChildren();if(message)$('status').append(el('p','',message));if(retry){const b=el('button','',t('retry'));b.onclick=load;$('status').append(b);}}
function notice(message){$('notice').textContent=message||'';$('notice').hidden=!message;}
async function load(){
 const id=++requestId,local={...filters},p=page;$('grid').setAttribute('aria-busy','true');$('grid').replaceChildren(...Array.from({length:8},()=>el('div','skeleton')));$('pagination').replaceChildren();$('resultCount').textContent='';notice('');status(t('loading'));$('sectionTitle').textContent=local.q?t('searchResults'):cat(local.category);$('cacheLabel').textContent='';
 try{
 let data=await cache.page(local,p);if(id!==requestId)return;let message='';
 if(data.mode==='demo'){data={...demoPage(local,p,ui),mode:'demo',cache:'none'};message=t('demo');}
 render(data,message);
 }catch(e){if(id!==requestId)return;if(e.code==='quota'){render({...demoPage(local,p,ui),mode:'demo',cache:'none'},t('quota'));}else{$('grid').replaceChildren();status(t('error'),true);$('tickerText').textContent=t('error');}}
 finally{if(id===requestId)$('grid').setAttribute('aria-busy','false');}
}
function render(data,message){
 info=data;notice(message);status(data.articles.length?'':t('empty'));$('grid').replaceChildren(...data.articles.map(card));$('resultCount').textContent=data.articles.length+' '+t('articles');$('tickerText').textContent=data.mode==='demo'?t('demo'):(data.articles[0]?.title||t('empty'));$('cacheLabel').textContent=data.mode==='demo'?t('demoCache'):t(data.cache==='hit'?'cacheHit':'cacheMiss');pagination(data);
}
function pagination(data){
 const nav=$('pagination');nav.replaceChildren();if(page===1&&!data.next)return;const add=(name,target,disabled,active=false)=>{const b=el('button',active?'active':'',name);b.disabled=disabled;if(active)b.setAttribute('aria-current','page');b.onclick=()=>{page=target;load();$('main').scrollIntoView({block:'start'});};nav.append(b);};add('← '+t('previous'),page-1,page===1);let first=Math.max(1,page-3);for(let p=first;p<=page+(data.next?1:0);p++)add(String(p),p,p===page,p===page);add(t('next')+' →',page+1,!data.next);
}
$('search').onsubmit=e=>{e.preventDefault();clearTimeout(debounce);filters.q=$('query').value.trim();page=1;load();};$('query').oninput=()=>{clearTimeout(debounce);debounce=setTimeout(()=>{filters.q=$('query').value.trim();page=1;load();},400);};$('clear').onclick=()=>{$('query').value='';clearTimeout(debounce);filters.q='';page=1;load();};$('country').onchange=e=>{filters.country=e.target.value;page=1;load();};$('language').onchange=e=>{filters.language=e.target.value;page=1;load();};$('image').onchange=e=>{filters.image=e.target.checked?'1':'0';page=1;load();};
$('uiLang').onchange=e=>{const prev=ui;ui=e.target.value;try{localStorage.setItem('aurum_language',ui);}catch{}if(filters.language===prev)filters.language=ui;applyUi();page=1;load();if(activeArticle&&$('articleDialog').open){stopSpeech();prepareArticle(activeArticle);}};
$('theme').onclick=()=>{theme=theme==='dark'?'light':'dark';try{localStorage.setItem('aurum_theme',theme);}catch{}document.documentElement.dataset.theme=theme;$('theme').textContent=theme==='dark'?'☀':'☾';};$('menu').onclick=()=>{const open=$('filters').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open));};$('toTop').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
const dlg=$('articleDialog');
function setPanel(web){stopSpeech();$('readPanel').hidden=web;$('webPanel').hidden=!web;$('readTab').classList.toggle('active',!web);$('webTab').classList.toggle('active',web);$('frame').src=web&&safeUrl(activeArticle?.url)?safeUrl(activeArticle.url):'about:blank';}
$('readTab').onclick=()=>setPanel(false);$('webTab').onclick=()=>setPanel(true);$('reloadFrame').onclick=()=>{if(safeUrl(activeArticle?.url))$('frame').src=activeArticle.url;};$('close').onclick=$('closeBottom').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();}});dlg.addEventListener('close',()=>{++readId;stopSpeech();$('frame').src='about:blank';activeArticle=null;document.body.style.overflow='';});document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();});
function openArticle(a){activeArticle=a;setPanel(false);if(!dlg.open)dlg.showModal();document.body.style.overflow='hidden';$('readPanel').scrollTop=0;prepareArticle(a);}
function articleNotice(message){$('articleNotice').textContent=message;$('articleNotice').hidden=!message;}
function renderText(title,paragraphs,language,meta,noticeText){
 $('articleTitle').textContent=title;$('articleBody').replaceChildren(...paragraphs.map(p=>el('p','',p)));$('keyPoint').textContent=NewsCacheManager.truncateToWords(paragraphs[0]||title,35);$('articleMeta').textContent=meta;$('readingLang').textContent=t('original')+': '+langName(activeArticle.language||language)+' · '+t('readingLanguage')+': '+langName(language);currentText=[title,...paragraphs].join('. ');currentLang=language;articleNotice(noticeText);$('play').disabled=!('speechSynthesis'in window)||!currentText;
}
async function translateText(text,from,to){
 if(from===to)return text;
 if('Translator'in window){try{const options={sourceLanguage:from,targetLanguage:to};const ready=await Translator.availability(options);if(ready==='available'){const translator=await Translator.create(options);try{return await translator.translate(text);}finally{translator.destroy?.();}}}catch{}}
 const res=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,target:to})});const data=await res.json();if(!res.ok||!data.text)throw Error('translation');return data.text;
}
async function prepareArticle(a){
 const id=++readId;stopSpeech();image($('heroImage'),a.image);$('webTab').disabled=!safeUrl(a.url);const link=safeUrl(a.url);$('sourceLink').setAttribute('aria-disabled',String(!link));if(link)$('sourceLink').href=link;else $('sourceLink').removeAttribute('href');
 $('share').disabled=!link;$('copy').disabled=!link;for(const b of ['whatsapp','xshare'])$(b).hidden=!link;if(link){$('whatsapp').href='https://wa.me/?text='+encodeURIComponent(a.title+' '+link);$('xshare').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(a.title)+'&url='+encodeURIComponent(link);}
 let title=a.title,paragraphs=(a.content||a.description||t('unknown')).split(/\n+/).map(x=>x.trim()).filter(Boolean),full=Boolean(a.content),author=a.author||'',original=['es','en','fr'].includes(a.language)?a.language:ui;
 let meta=()=>[cat(a.category),a.source||t('unknown'),author,a.iso?new Intl.DateTimeFormat(locales[ui],{dateStyle:'long',timeStyle:'short'}).format(new Date(a.iso)):'',Math.max(1,Math.ceil(paragraphs.join(' ').split(/\s+/).length/200))+' '+t('min')].filter(Boolean).join(' · ');
 renderText(title,paragraphs,original,meta(),a.demo?t('demo'):full?t('full'):t('excerpt'));
 if(!full&&link){try{const r=await fetch('/api/article-full?'+new URLSearchParams({url:link}));if(r.ok){const d=await r.json();if(d.paragraphs?.length){paragraphs=d.paragraphs;full=true;author=d.author||author;}}}catch{}}
 if(id!==readId)return;
 let message=a.demo?t('demo'):full?t('full'):t('excerpt');renderText(title,paragraphs,original,meta(),message);
 if(original!==ui){
  articleNotice(t('translationPending'));
  try{const total=[title,...paragraphs].join('\n\n');if(total.length>12000)throw Error('too long');const translated=await translateText(total,original,ui);if(id!==readId)return;const parts=translated.split(/\n\s*\n/).filter(Boolean);if(parts.length<2)throw Error('format');stopSpeech();renderText(parts[0],parts.slice(1),ui,meta(),message+' · '+t('translate'));}
  catch{if(id===readId)articleNotice(message+' · '+t('translationFailed'));}
 }
}
$('copy').onclick=async()=>{if(!safeUrl(activeArticle?.url))return;try{await navigator.clipboard.writeText(activeArticle.url);$('copy').textContent=t('copied');setTimeout(()=>$('copy').textContent=t('copy'),1400);}catch{$('copy').textContent=t('copyFail');}};$('share').onclick=async()=>{if(!safeUrl(activeArticle?.url))return;if(navigator.share){try{await navigator.share({title:activeArticle.title,url:activeArticle.url});}catch{}}else $('copy').click();};
let speechId=0,utterance=null,chunks=[],chunkIndex=0;
const synth='speechSynthesis'in window?window.speechSynthesis:null;
function audioState(state){$('audioStatus').textContent=state?t(state):'';document.querySelector('.audio').classList.toggle('playing',state==='speaking');$('pause').disabled=state!=='speaking';$('resume').disabled=state!=='paused';$('stop').disabled=!['speaking','paused'].includes(state);}
function stopSpeech(){speechId++;synth?.cancel();utterance=null;audioState('stopped');}
function splitChunks(text){const words=text.split(/\s+/),out=[];let current='';for(const w of words){if(current.length+w.length>190&&current){out.push(current);current='';}current+=(current?' ':'')+w;}if(current)out.push(current);return out;}
function speakNext(id){if(id!==speechId)return;if(chunkIndex>=chunks.length){audioState('stopped');return;}utterance=new SpeechSynthesisUtterance(chunks[chunkIndex++]);utterance.lang=locales[currentLang]||locales[ui];utterance.volume=Number($('volume').value)/100;const voices=synth.getVoices();utterance.voice=voices.find(v=>v.lang===utterance.lang)||voices.find(v=>v.lang.startsWith(currentLang))||null;utterance.onend=()=>speakNext(id);utterance.onerror=()=>{if(id===speechId)audioState('stopped');};synth.speak(utterance);}
$('play').onclick=()=>{if(!synth){audioState('noSpeech');return;}stopSpeech();chunks=splitChunks(currentText);chunkIndex=0;audioState('speaking');speakNext(speechId);};$('pause').onclick=()=>{synth?.pause();audioState('paused');};$('resume').onclick=()=>{synth?.resume();audioState('speaking');};$('stop').onclick=stopSpeech;function volume(v){$('volume').value=Math.min(100,Math.max(0,v));$('volOut').textContent=$('volume').value+'%';if(utterance)utterance.volume=Number($('volume').value)/100;}$('volume').oninput=e=>volume(Number(e.target.value));$('minus').onclick=()=>volume(Number($('volume').value)-10);$('plus').onclick=()=>volume(Number($('volume').value)+10);
applyUi();audioState('stopped');load();
