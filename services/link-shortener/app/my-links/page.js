"use client";
import {useEffect,useState} from "react";
const topics=["Daily work","Database book & publishing","Teaching & UAlbany","Research & scholarship","Development & AI platforms","Personal website & creative tools","Personal & finance","Unsorted"];
const empty={title:"",url:"",description:"",topic:"Unsorted"};
function suggestTopic(url){
 try{const h=new URL(url).hostname;
 if(/albany\.edu$|qualtrics\.com$/.test(h))return topics[2];
 if(/dimapub|dimapublishing/.test(h))return topics[1];
 if(/scholar|zotero|orcid|consensus|ieee/.test(h))return topics[3];
 if(/github|vercel|supabase|openai\.com|anthropic\.com|huggingface|visualstudio/.test(h))return topics[4];
 if(/canva|miro|excalidraw|nimdvir\.com|adobe/.test(h))return topics[5];
 if(/chase|americanexpress|robinhood|spotify|amazon/.test(h))return topics[6];
 if(/google\.com|chatgpt\.com|claude\.ai|whatsapp/.test(h))return topics[0];
 }catch{}return "Unsorted";
}
export default function MyLinks(){
 const [secret,S]=useState(""),[ready,R]=useState(false),[links,L]=useState([]),[form,F]=useState(empty),[q,Q]=useState(""),[opened,O]=useState({}),[message,M]=useState(""),[busy,B]=useState(false);
 async function request(pass,method="GET",body){
  const response=await fetch("/api/my-links",{method,headers:{"x-admin-secret":pass,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,cache:"no-store"});
  const data=await response.json();if(!response.ok)throw Error(data.error||"Request failed");return data;
 }
 async function load(pass){
  B(true);try{const data=await request(pass);L(data.links);S(pass);sessionStorage.setItem("shortenerAdminSecret",pass);R(true);M("");}catch(e){R(false);L([]);M(e.message);}finally{B(false);}
 }
 useEffect(()=>{
  const params=new URLSearchParams(location.hash.slice(1));
  if(params.get("url")){
   const url=params.get("url"),title=params.get("title")||"";
   F({url,title,description:"",topic:suggestTopic(url),...(params.get("favicon")?{favicon:params.get("favicon")} : {}),...(params.get("short_url")?{short_url:params.get("short_url")}:{})});
   history.replaceState(null,"",location.pathname);
  }
  const saved=sessionStorage.getItem("shortenerAdminSecret");if(saved)load(saved);
 },[]);
 async function save(e){e.preventDefault();B(true);try{const {link}=await request(secret,"POST",form);L(old=>[...old.filter(x=>x.url!==link.url),link]);F(empty);O(old=>({...old,[link.topic]:true}));M("Saved to My Links.");}catch(e){M(e.message);}finally{B(false);}}
 async function suggest(){B(true);try{const {suggestion}=await request(secret,"POST",{...form,action:"suggest"});if(suggestion){F(old=>({...old,...suggestion}));M("AI suggestion ready. Review and save.");}else{F(old=>({...old,topic:suggestTopic(old.url),description:old.description||""}));M("AI is not configured; a topic was suggested locally. Add a one-sentence description.");}}catch(e){M(e.message);}finally{B(false);}}
 const groups=[...new Set([...topics,...links.map(x=>x.topic)])];
 const filtered=links.filter(x=>[x.title,x.description,x.topic,x.url,x.short_url].some(v=>String(v||"").toLowerCase().includes(q.toLowerCase())));
 function exportHtml(){
  const esc=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const content='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>My Links</title><style>body{font:16px system-ui;max-width:1000px;margin:40px auto;padding:0 16px}details{border:1px solid #bbb;padding:15px;margin:12px 0;border-radius:10px}summary{cursor:pointer;font-weight:bold}li{margin:12px 0}img{vertical-align:middle}small{display:block;color:#666}</style><h1>My Links</h1>'+groups.filter(g=>links.some(x=>x.topic===g)).map((g,i)=>'<details><summary>'+(i+1)+'. '+esc(g)+'</summary><ol>'+links.filter(x=>x.topic===g).map(x=>'<li>'+(x.favicon?'<img width="18" height="18" alt="" src="'+esc(x.favicon)+'"> ':'')+'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">'+esc(x.title)+'</a><small>'+esc(x.description)+'</small>'+(x.short_url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.short_url)+'">'+esc(x.short_url)+'</a>':'')+'</li>').join("")+'</ol></details>').join("");
  const u=URL.createObjectURL(new Blob([content],{type:"text/html"}));const a=document.createElement("a");a.href=u;a.download="my-links.html";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 return <main>
  <div className="toolbar"><div><h1>★ My Links</h1><p className="muted">Your private, curated bookmark collection.</p></div><div className="actions"><a href="/admin">Nim Dvir Links / Admin</a>{ready&&<button className="secondary" onClick={()=>{sessionStorage.removeItem("shortenerAdminSecret");R(false);L([]);S("");}}>Lock</button>}</div></div>
  {message&&<p role="status" className="notice">{message}</p>}
  {!ready?<form className="card" onSubmit={e=>{e.preventDefault();load(secret);}}><label>Admin passcode<input type="password" autoComplete="current-password" value={secret} onChange={e=>S(e.target.value)} required/></label><button disabled={busy}>Unlock My Links</button></form>:<>
   <div className="toolbar"><input aria-label="Search bookmarks" placeholder="Search title, description, topic or URL" value={q} onChange={e=>Q(e.target.value)}/><div className="actions"><button className="secondary" onClick={()=>O(Object.fromEntries(groups.map(g=>[g,true])))}>Expand all</button><button className="secondary" onClick={()=>O({})}>Collapse all</button><button className="secondary" onClick={exportHtml}>Export HTML</button></div><span className="muted">{filtered.length} of {links.length} saved links</span></div>
   <details className="card" open={form.url?true:undefined} style={{marginBottom:16}}><summary style={{cursor:"pointer",fontWeight:650}}>Add or edit saved link</summary><form onSubmit={save} style={{marginTop:14}}>
    <label>URL<input type="url" required value={form.url} onChange={e=>F({...form,url:e.target.value})}/></label>
    <label>Title<input required maxLength={160} value={form.title} onChange={e=>F({...form,title:e.target.value})}/></label>
    <label>One-sentence description<input maxLength={500} value={form.description} onChange={e=>F({...form,description:e.target.value})}/></label>
    <label>Project or topic<input list="favorite-topics" maxLength={80} value={form.topic} onChange={e=>F({...form,topic:e.target.value})}/></label>
    <datalist id="favorite-topics">{groups.map(g=><option key={g} value={g}/>)}</datalist>
    {form.favicon&&<img src={form.favicon} width="24" height="24" alt="Saved favicon"/>}
    {form.short_url&&<p className="muted">{form.short_url}</p>}
    <div className="actions"><button type="button" className="secondary" disabled={busy||!form.url} onClick={suggest}>Suggest description & topic</button><button disabled={busy}>Save to My Links</button></div>
   </form></details>
   {groups.filter(g=>filtered.some(x=>x.topic===g)).map((g,i)=><details key={g} className="card" open={!!opened[g]||!!q} onToggle={e=>{if(!q){const value=e.currentTarget.open;O(old=>old[g]===value?old:{...old,[g]:value});}}} style={{marginBottom:12}}>
    <summary style={{cursor:"pointer",fontWeight:650}}>{i+1}. {g} <span className="muted">({filtered.filter(x=>x.topic===g).length})</span></summary>
    {filtered.filter(x=>x.topic===g).map((x,j)=><div key={x.url} style={{display:"flex",gap:12,alignItems:"flex-start",padding:"14px 0",borderTop:"1px solid #353c4d",marginTop:10}}>
     {x.favicon?<img src={x.favicon} alt="" width="24" height="24"/>:<span aria-hidden="true">★</span>}
     <div style={{flex:1,minWidth:0}}><a href={x.url} target="_blank" rel="noopener noreferrer" style={{fontWeight:650}}>{i+1}.{j+1} {x.title}</a><p className="muted" style={{margin:"6px 0",overflowWrap:"anywhere"}}>{x.description}</p>{x.short_url&&<a href={x.short_url} target="_blank" rel="noopener noreferrer">{x.short_url}</a>}</div>
     <button className="secondary" onClick={()=>{navigator.clipboard.writeText(x.title+" - "+(x.short_url||x.url)).then(()=>M("Copied.")).catch(()=>M("Clipboard unavailable."));}}>Copy</button>
     <button className="secondary" onClick={()=>F({...x})}>Edit</button>
    </div>)}</details>)}
  </>}
 </main>;
}
