export const PAGE_SIZE=16;
export const CACHE_TTL_MS=15*60*1000;
export class NewsCacheManager{
 constructor(fetcher=(...args)=>fetch(...args),storage=typeof sessionStorage!=='undefined'?sessionStorage:null,clock=Date.now){this.fetcher=fetcher;this.storage=storage;this.clock=clock;this.memory=new Map();this.pending=new Map();}
 static truncateToWords(text,max=20){const words=String(text||'').trim().split(/\s+/).filter(Boolean);return words.slice(0,max).join(' ')+(words.length>max?'…':'');}
 key(filters){return JSON.stringify(filters);}
 get(filters){const key=this.key(filters);let state=this.memory.get(key);if(!state){try{state=JSON.parse(this.storage?.getItem('aurum:v1:'+key)||'null');}catch{}}if(!state||this.clock()-state.time>=CACHE_TTL_MS){state={time:this.clock(),items:[],cursor:null,started:false,done:false,mode:'live'};this.memory.set(key,state);}return state;}
 save(key,state){if(this.memory.size>=40&&!this.memory.has(key))this.memory.delete(this.memory.keys().next().value);this.memory.set(key,state);try{this.storage?.setItem('aurum:v1:'+key,JSON.stringify(state));}catch{}}
 async page(filters,page=1){
  const key=this.key(filters);if(this.pending.has(key)){await this.pending.get(key);return this.page(filters,page);}
  const state=this.get(filters),start=(page-1)*PAGE_SIZE,end=start+PAGE_SIZE;
  const cached=state.items.length>=end||state.done;let attempts=0;
  const task=(async()=>{while(state.items.length<end&&!state.done&&attempts++<5){
   const qs=new URLSearchParams(filters);if(state.cursor)qs.set('page',state.cursor);
   const r=await this.fetcher('/api/news?'+qs);const d=await r.json();
   if(!r.ok)throw Object.assign(new Error(d.error||'network'),{code:d.error||'network'});
   if(d.mode==='demo'){state.mode='demo';state.done=true;break;}
   const seen=new Set(state.items.flatMap(a=>[a.id,a.url]));
   for(const a of d.articles||[]){if(!seen.has(a.id)&&!seen.has(a.url)){state.items.push(a);seen.add(a.id);seen.add(a.url);}}
   state.started=true;const before=state.cursor;state.cursor=d.nextPage;state.done=!state.cursor||state.cursor===before;
   this.save(key,state);
  }this.save(key,state);})();
  this.pending.set(key,task);try{await task;}finally{this.pending.delete(key);}
  return {mode:state.mode,articles:state.items.slice(start,end),next:state.items.length>end||!state.done,cache:cached?'hit':'miss',available:state.items.length};
 }
}
