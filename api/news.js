import {getNews} from '../lib/news.js';
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method'});}
 try{const result=await getNews(req.query||{});res.setHeader('Cache-Control',result.mode==='live'?'s-maxage=600, stale-while-revalidate=300':'no-store');return res.status(200).json(result);}
 catch(e){res.setHeader('Cache-Control','no-store');return res.status(e.status||500).json({error:e.code||'network'});}
}
