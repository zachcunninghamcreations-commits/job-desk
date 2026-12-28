// Checks the live search and accounts with throwaway users, then deletes them.
import{readFile}from'node:fs/promises';
const w={};new Function('window',await readFile(new URL('../site/config.js',import.meta.url),'utf8'))(w);const{url:U,key:K}=w.JOBDESK,O='https://zachcunninghamcreations-commits.github.io';
let bad=0;const t=(n,ok,x='')=>{if(!ok)bad++;console.log((ok?'ok   ':'FAIL ')+n,x)};
const call=async(p,o={},tok)=>{const r=await fetch(U+p,{...o,headers:{apikey:K,'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{}),...o.headers}});const s=await r.text();let j;try{j=JSON.parse(s)}catch{j=s}return{s:r.status,j,h:r.headers}};
const search=(b,o=O)=>call('/functions/v1/search',{method:'POST',headers:{Origin:o},body:JSON.stringify(b)});
const a=await search({titles:['maintenance technician','electrician'],where:'Everett, Washington',remote:true});t('search answers',a.s===200&&a.j.jobs?.length>0,JSON.stringify({s:a.s,n:a.j.jobs?.length,src:a.j.sources,e:a.j.error,cors:a.h.get('access-control-allow-origin')}));console.log((a.j.jobs||[]).slice(0,5).map(j=>'     '+j.t+' | '+j.o+' | '+j.s).join('\n'));
const b=await search({titles:['maintenance technician','electrician'],where:'Everett, Washington',remote:true});t('repeat search',b.s===200,String(b.j.jobs?.length));
t('other sites refused',(await search({titles:['nurse']},'https://example.com')).s===403);
for(const x of['people','search_cache','search_use']){const r=await call('/rest/v1/'+x+'?select=*');t('visitor cannot read '+x,r.s>=400,r.s)}
t('visitor cannot count',(await call('/rest/v1/rpc/count_use',{method:'POST',body:'{"p_who":"x"}'})).s>=400);
const st=await call('/auth/v1/settings');console.log('settings:',JSON.stringify({...st.j,external:Object.entries(st.j.external||{}).filter(x=>x[1]).map(x=>x[0])}));console.log('sign-up open:',!st.j.disable_signup,'| works without email link:',st.j.mailer_autoconfirm);
if(st.j.mailer_autoconfirm){const mk=async()=>{const r=await call('/auth/v1/signup',{method:'POST',body:JSON.stringify({email:`jobdesk.check.${crypto.randomUUID().slice(0,8)}@example.com`,password:crypto.randomUUID()})});return r.j.access_token||(console.log(r.s,JSON.stringify(r.j).slice(0,200)),null)};
 const A=await mk(),B=await mk();t('two accounts made',A&&B);if(A&&B){const R={headers:{Prefer:'return=representation'}};
 t('A saves',(await call('/rest/v1/people',{method:'POST',...R,body:'{"data":{"p":"a"}}'},A)).s===201);t('B saves',(await call('/rest/v1/people',{method:'POST',...R,body:'{"data":{"p":"b"}}'},B)).s===201);
 const r=await call('/rest/v1/people?select=data',{},B);t('B sees only B',r.j.length===1&&r.j[0].data.p==='b',JSON.stringify(r.j));const c=await call('/rest/v1/people?user_id=not.is.null',{method:'PATCH',...R,body:'{"data":{"p":"z"}}'},B);t('B changes only B',c.j.length===1);const d=await call('/rest/v1/people?select=data',{},A);t('A untouched',d.j[0]?.data.p==='a');
 for(const x of[A,B])t('account deleted',(await call('/rest/v1/rpc/delete_my_account',{method:'POST',body:'{}'},x)).s<300)}}
process.exit(bad?1:0);
