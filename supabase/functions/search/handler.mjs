// Searches public job services for one visitor's job titles and town. Results are shared through a short cache.
import{from,text}from'./parse.mjs';
const clean=(s,n)=>String(s??'').replace(/[^\p{L}\p{N} .,&+#\/'-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n);
const LIMIT=40,HOURS=12,ADZUNA_MONTH=900;
export async function handle(req,env,fetchFn=fetch){
 const origin=req.headers.get('origin')||'',ok=(env.ALLOWED_ORIGIN||'').split(',').map(s=>s.trim()).includes(origin);
 const cors={'Access-Control-Allow-Origin':ok?origin:'null','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS',Vary:'Origin'};
 const send=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...cors,'Content-Type':'application/json'}});
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});if(req.method!=='POST'||!ok)return send({error:'not allowed'},403);
 let q;try{const t=await req.text();if(t.length>4000)throw 0;q=JSON.parse(t)}catch{return send({error:'bad request'},400)}
 const titles=[...new Set((Array.isArray(q.titles)?q.titles:[]).map(t=>clean(t,60).toLowerCase()).filter(t=>t.length>1))].slice(0,5),where=clean(q.where,60),remote=q.remote!==false;
 if(!titles.length)return send({error:'Add a job title first.'},400);
 const key=env.SERVICE_KEY,h={apikey:key,'Content-Type':'application/json',...(key.startsWith('ey')?{Authorization:'Bearer '+key}:{})};
 const db=(p,o={})=>fetchFn(env.SUPABASE_URL+'/rest/v1/'+p,{...o,headers:{...h,...o.headers}});
 const use=async who=>{const r=await db('rpc/count_use',{method:'POST',body:JSON.stringify({p_who:who})});if(!r.ok)throw new Error('count '+r.status);return r.json()};
 const ip=(req.headers.get('x-forwarded-for')||'').split(',')[0].trim(),dig=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(new Date().toISOString().slice(0,10)+ip+key)),who=[...new Uint8Array(dig)].slice(0,12).map(b=>b.toString(16).padStart(2,'0')).join('');
 try{if(await use(who)>LIMIT)return send({error:'You have searched a lot today. Try again tomorrow.'},429)}catch(e){console.error('limit check',String(e));return send({error:'Search is not available right now.'},503)}
 const get=async(u,o={})=>{const r=await fetchFn(u,{...o,signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error(String(r.status));return r.json()};
 const each=(a,f,body)=>(a||[]).map(x=>{try{const j=f(x);if(j)j.b=text(body(x)).slice(0,700);return j}catch{return null}}).filter(Boolean);
 const S=[];
 for(const t of titles){const e=encodeURIComponent(t);
  if(remote){S.push(['Himalayas',`h|${t}`,async()=>each((await get(`https://himalayas.app/jobs/api/search?q=${e}&country=US&sort=recent`)).jobs,from.himalayas,x=>x.description)]);
   S.push(['Jobicy',`j|${t}`,async()=>each((await get(`https://jobicy.com/api/v2/remote-jobs?count=50&geo=usa&tag=${e}`)).jobs,from.jobicy,x=>x.jobDescription)])}
  if(env.USAJOBS_KEY&&env.USAJOBS_EMAIL)S.push(['USAJOBS',`u|${t}|${where}`,async()=>each((await get(`https://data.usajobs.gov/api/search?Keyword=${e}&WhoMayApply=public&ResultsPerPage=50${where?'&Radius=60&LocationName='+encodeURIComponent(where):''}`,{headers:{'User-Agent':env.USAJOBS_EMAIL,'Authorization-Key':env.USAJOBS_KEY}})).SearchResult.SearchResultItems,from.usajobs,x=>x.MatchedObjectDescriptor.QualificationSummary)]);
  if(env.ADZUNA_ID&&env.ADZUNA_KEY&&where)S.push(['Adzuna',`a|${t}|${where}`,async()=>{if(await use('month:adzuna')>ADZUNA_MONTH)throw new Error('monthly limit');return each((await get(`https://api.adzuna.com/v1/api/jobs/us/search/1?app_id=${env.ADZUNA_ID}&app_key=${env.ADZUNA_KEY}&results_per_page=50&max_days_old=30&distance=60&what=${e}&where=${encodeURIComponent(where)}`)).results,from.adzuna,x=>x.description)}])}
 const cached=new Map();try{const r=await db(`search_cache?select=key,jobs&at=gt.${encodeURIComponent(new Date(Date.now()-HOURS*36e5).toISOString())}&key=in.(${S.map(s=>encodeURIComponent('"'+s[1].replace(/["\\]/g,'')+'"')).join(',')})`);if(r.ok)for(const x of await r.json())cached.set(x.key,x.jobs)}catch{}
 const log={},all=[],fresh=[];
 await Promise.all(S.map(async([n,k,f])=>{log[n]??={ok:0,failed:0};let j=cached.get(k);if(!j)try{j=await f();fresh.push({key:k,jobs:j,at:new Date().toISOString()})}catch(e){log[n].failed++;console.warn(n,String(e?.message||e).slice(0,60));return}log[n].ok++;all.push(...j)}));
 if(fresh.length)try{await db('search_cache?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(fresh)})}catch{}
 const today=new Date().toISOString().slice(0,10),seen=new Set(),jobs=[];for(const j of all){const d=(j.o+'|'+j.t+'|'+(j.l||'')).toLowerCase();if(seen.has(j.i)||seen.has(d)||(j.x&&j.x<today))continue;seen.add(j.i);seen.add(d);jobs.push({...j,a:today})}
 return send({jobs:jobs.slice(0,400),sources:log,date:today})}
