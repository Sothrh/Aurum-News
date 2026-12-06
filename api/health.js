export default function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 return res.status(200).json({status:'ok',configured:Boolean(process.env.NEWSDATA_API_KEY),demo:process.env.NEWS_DEMO_MODE==='true'||!process.env.NEWSDATA_API_KEY,translation:Boolean(process.env.GEMINI_API_KEY)});
}
