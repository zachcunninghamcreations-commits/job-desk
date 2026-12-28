// Runs once a day on GitHub. Reads public job feeds and rewrites site/jobs.json.
import{readFile,writeFile}from'node:fs/promises';import{from}from'../site/parse.mjs';
const OUT=new URL('../site/jobs.json',import.meta.url),MAX=8000,DAYS=45,today=new Date().toISOString().slice(0,10);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u,o={}){for(let i=0;i<3;i++){const r=await fetch(u,{...o,signal:AbortSignal.timeout(40000)});if(r.status===429){await wait(1000*Math.min(90,+r.headers.get('retry-after')||30));continue}if(!r.ok)throw new Error(r.status+' '+new URL(u).host);return r.json()}throw new Error('rate limited '+new URL(u).host)}
const each=(a,f)=>a.map(x=>{try{return f(x)}catch{return null}}).filter(Boolean);
const WORDS=['customer service','administrative assistant','sales','accounting','nurse','teacher','technician','operations','warehouse','marketing','data analyst','software','project coordinator','human resources','design','writer','insurance','healthcare','support specialist','recruiter','finance','education','engineer','logistics'];
const sources={
 async Himalayas(){const o=[];let c='';for(let p=0;p<60;p++){const j=await get('https://himalayas.app/jobs/api?limit=20'+(c?'&cursor='+encodeURIComponent(c):''));o.push(...each(j.jobs,from.himalayas));c=j.nextCursor;if(!c)break;await wait(1200)}
  for(const q of WORDS)for(const s of['Entry-level','Mid-level']){try{const j=await get(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(q)}&country=US&seniority=${s}&sort=recent`);o.push(...each(j.jobs,from.himalayas))}catch{break}await wait(1200)}return o},
 async 'Employer site'(){const o=[];for(const b of JSON.parse(await readFile(new URL('./boards.json',import.meta.url)))){try{o.push(...each((await get(`https://boards-api.greenhouse.io/v1/boards/${b}/jobs?content=true`)).jobs,from.greenhouse).filter(j=>!j.h&&(j.c||j.rm)).sort((a,b)=>(b.d||'')<(a.d||'')?-1:1).slice(0,250))}catch{}await wait(200)}return o},
 async Jobicy(){return each((await get('https://jobicy.com/api/v2/remote-jobs?count=100')).jobs,from.jobicy)},
 async Arbeitnow(){return each((await get('https://www.arbeitnow.com/api/job-board-api?page=1')).data,from.arbeitnow)},
 async USAJOBS(){const{USAJOBS_KEY:k,USAJOBS_EMAIL:e}=process.env;if(!k||!e)return null;const o=[];for(let p=1;p<=6;p++){const j=await get(`https://data.usajobs.gov/api/search?WhoMayApply=public&ResultsPerPage=500&DatePosted=30&Page=${p}`,{headers:{'User-Agent':e,'Authorization-Key':k}}),r=j.SearchResult.SearchResultItems;o.push(...each(r,from.usajobs));if(r.length<500)break;await wait(800)}return o},
 async Adzuna(){const{ADZUNA_ID:i,ADZUNA_KEY:k}=process.env;if(!i||!k)return null;const o=[];for(const q of(process.env.ADZUNA_SEARCHES||'customer service|warehouse|technician|driver|administrative|retail|construction|healthcare').split('|').slice(0,25)){const w=(process.env.ADZUNA_WHERE||'').trim();o.push(...each((await get(`https://api.adzuna.com/v1/api/jobs/us/search/1?app_id=${i}&app_key=${k}&results_per_page=50&sort_by=date&what=${encodeURIComponent(q.trim())}${w?'&distance=60&where='+encodeURIComponent(w):''}`)).results,from.adzuna));await wait(2600)}return o}};
let old=[];try{old=JSON.parse(await readFile(OUT)).jobs}catch{}
const seen=new Map(old.map(j=>[j.i,j.a])),all=[],log={};
for(const[n,f]of Object.entries(sources)){let r=null;try{r=await f()}catch(e){log[n]='failed: '+e.message}
 if(r&&r.length){log[n]=r.length;all.push(...r)}else{const k=old.filter(j=>j.s===n);log[n]??=r===null?'no key set':'empty';all.push(...k)}}
// Himalayas is read newest first, so earlier jobs that are still open are kept until they expire.
all.push(...old.filter(j=>j.s==='Himalayas'&&j.x));
const age=j=>(Date.parse(today)-Date.parse(j.d||today))/864e5,ids=new Set(),names=new Set(),jobs=[];
for(const j of all){const k=(j.o+'|'+j.t+'|'+(j.st||'')).toLowerCase();if(ids.has(j.i)||names.has(k)||(j.x?j.x<today:age(j)>DAYS))continue;ids.add(j.i);names.add(k);j.a=seen.get(j.i)||today;jobs.push(j)}
jobs.sort((a,b)=>(b.d||'')<(a.d||'')?-1:1);const keep=jobs.slice(0,MAX);console.log(log,'kept',keep.length);
if(keep.length<200){console.error('Too few jobs, keeping yesterday\'s list');process.exit(old.length?0:1)}
await writeFile(OUT,JSON.stringify({date:today,jobs:keep}));
