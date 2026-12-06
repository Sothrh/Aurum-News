import {getArticle} from '../lib/article.js';
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 try{const data=await getArticle(req.query?.url);res.setHeader('Cache-Control','s-maxage=900');return res.status(200).json(data);}
 catch(e){res.setHeader('Cache-Control','no-store');return res.status(e.status||502).json({error:e.code||'source'});}
}
