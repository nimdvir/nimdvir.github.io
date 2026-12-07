"use client";
import {useEffect,useState} from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import ShortLinksPanel from "./short-links-panel";
import ProjectPicker from "./project-picker";
const TOPICS=["Daily work","Database book & publishing","Teaching & UAlbany","Research & scholarship","Development & AI platforms","Personal website & creative tools","Personal & finance","Unsorted"];
const ICONS=["folder","briefcase","book-open","graduation-cap","flask","code","palette","wallet","inbox","house","laptop","heart","calendar","globe","database","users","chart-line","lightbulb","music","plane"];
const empty={title:"",url:"",description:"",topic:"Unsorted"};
const groupEmpty={name:"",icon:"folder"};
const Icon=({name,regular=false})=><i aria-hidden="true" className={(regular?"fa-regular":"fa-solid")+" fa-"+name}/>;
function suggestTopic(url){
 try{const h=new URL(url).hostname;
 if(/albany\.edu$|qualtrics\.com$/.test(h))return TOPICS[2];
 if(/dimapub|dimapublishing/.test(h))return TOPICS[1];
 if(/scholar|zotero|orcid|consensus|ieee/.test(h))return TOPICS[3];
 if(/github|vercel|supabase|openai\.com|anthropic\.com|huggingface|visualstudio/.test(h))return TOPICS[4];
 if(/canva|miro|excalidraw|nimdvir\.com|adobe/.test(h))return TOPICS[5];
 if(/chase|americanexpress|robinhood|spotify|amazon/.test(h))return TOPICS[6];
 if(/google\.com|chatgpt\.com|claude\.ai|whatsapp/.test(h))return TOPICS[0];
 }catch{}return "Unsorted";
}
const byDate=(a,b)=>String(a.created_at||"").localeCompare(String(b.created_at||""));
const byPin=(a,b)=>String(a.pinned_at).localeCompare(String(b.pinned_at))||byDate(a,b);
export default function MyLinks(){
 const [shortOpen,SO]=useState(false);
 const [secret,S]=useState(""),[checking,C]=useState(true),[ready,R]=useState(false),[links,L]=useState([]),[sections,G]=useState([]),[form,F]=useState(empty),[editing,E]=useState(false),[formOpen,FO]=useState(false),[newGroup,NG]=useState(groupEmpty),[groupOpen,GO]=useState(false),[q,Q]=useState(""),[opened,O]=useState({}),[message,M]=useState(""),[busy,B]=useState(false);
 async function request(method="GET",body){
  const response=await fetch("/api/my-links",{method,headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined,cache:"no-store"});
  const data=await response.json();if(response.status===401){R(false);throw Error("Please sign in again.");}if(!response.ok)throw Error(data.error||"Request failed");return data;
 }
 async function load(pass){
  B(true);try{
   if(pass){const r=await fetch("/api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({passcode:pass})});if(!r.ok)throw Error((await r.json()).error||"Could not sign in.");}
   const data=await request();L(data.links);G(data.groups||[]);S("");R(true);M("");
  }catch(e){R(false);L([]);G([]);M(pass||e.message!=="Please sign in again."?e.message:"");}finally{B(false);C(false);}
 }
 useEffect(()=>{
  if(location.hash==="#short-links"||new URLSearchParams(location.search).has("url"))SO(true);
  const params=new URLSearchParams(location.hash.slice(1));
  if(params.get("url")){
   const url=params.get("url"),title=params.get("title")||"";
   F({url,title,description:"",topic:params.get("topic")||suggestTopic(url),pin:params.get("pin")==="1",...(params.get("favicon")?{favicon:params.get("favicon")} : {}),...(params.get("short_url")?{short_url:params.get("short_url")}:{})});
   FO(true);history.replaceState(null,"",location.pathname);
  }
  // An old tab may still hold the passcode: use it once to sign in, then forget it.
  const saved=sessionStorage.getItem("shortenerAdminSecret");sessionStorage.removeItem("shortenerAdminSecret");load(saved||"");
 },[]);
 const groups=[...new Map([...sections,...links.filter(x=>!sections.some(g=>g.name===x.topic)).map(x=>({name:x.topic,icon:"folder"}))].map(g=>[g.name,g])).values()];
 const refreshGroups=async()=>{const data=await request();G(data.groups||[]);};
 const replaceLink=link=>L(old=>old.map(x=>x.url===link.url?link:x).concat(old.some(x=>x.url===link.url)?[]:[link]));
 async function save(e){
  e.preventDefault();B(true);try{const {link}=await request("POST",form);replaceLink(link);await refreshGroups();F(empty);E(false);FO(false);O(old=>({...old,[link.topic]:true}));M(link.pinned_at?"Saved to Favorites.":"Saved to My Links.");}catch(e){M(e.message);}finally{B(false);}
 }
 async function suggest(){
  B(true);try{const {suggestion}=await request("POST",{...form,action:"suggest"});if(suggestion){F(old=>({...old,...suggestion}));M("AI suggestion ready. Review and save.");}else{F(old=>({...old,topic:suggestTopic(old.url),description:old.description||""}));M("AI is not configured; a topic was suggested locally. Add a one-sentence description.");}}catch(e){M(e.message);}finally{B(false);}
 }
 async function pin(link){
  B(true);try{const {link:next}=await request("POST",{action:"pin",url:link.url,pinned:!link.pinned_at});replaceLink(next);if(!next.pinned_at)O(old=>({...old,[next.topic]:true}));M(next.pinned_at?"Added to Favorites.":"Returned to "+next.topic+".");}catch(e){M(e.message);}finally{B(false);}
 }
 async function move(link,topic){
  if(topic===link.topic)return;B(true);try{const {link:next}=await request("POST",{action:"move",url:link.url,topic});replaceLink(next);await refreshGroups();O(old=>({...old,[next.topic]:true}));M("Moved to "+next.topic+(next.pinned_at?". Still in Favorites.":"."));}catch(e){M(e.message);}finally{B(false);}
 }
 async function createGroup(e){
  e.preventDefault();B(true);try{const {group}=await request("POST",{action:"create_group",...newGroup});G(old=>[...old,group]);NG(groupEmpty);GO(false);O(old=>({...old,[group.name]:true}));M("Section created.");}catch(e){M(e.message);}finally{B(false);}
 }
 const shortAddress=link=>"https://dr.nimdvir.com/"+link.slug;
 const shortFavorite=link=>links.find(x=>x.short_url===shortAddress(link)||x.url===shortAddress(link))||links.find(x=>!x.short_url&&link.link_type==="url"&&x.url===link.destination_url);
 async function starShort(link){
  if(busy)return;
  const existing=shortFavorite(link);
  if(existing){await pin(existing);return;}
  B(true);try{const address=shortAddress(link);const {link:saved}=await request("POST",{url:address,short_url:address,title:link.title||link.slug,description:link.link_type==="path"?"Shortened link to a saved file path.":"Branded short link for "+(link.title||link.slug)+".",topic:link.topic||"Unsorted"});replaceLink(saved);const {link:next}=await request("POST",{action:"pin",url:saved.url,pinned:true});replaceLink(next);M("Added to Favorites.");}catch(e){M(e.message);}finally{B(false);}
 }
 function edit(link){F({...link});E(true);FO(true);document.getElementById("my-link-editor")?.scrollIntoView({behavior:"smooth",block:"start"});}
 const filtered=links.filter(x=>[x.title,x.description,x.topic,x.url,x.short_url].some(v=>String(v||"").toLowerCase().includes(q.toLowerCase())));
 const favorites=filtered.filter(x=>x.pinned_at).sort(byPin);
 const regular=filtered.filter(x=>!x.pinned_at);
 function exportHtml(){
  const esc=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const items=rows=>rows.map(x=>'<li>'+(x.favicon?'<img width="18" height="18" alt="" src="'+esc(x.favicon)+'"> ':'')+'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">'+esc(x.title)+'</a><small>'+esc(x.description)+'</small>'+(x.pinned_at?'<small>'+esc(x.topic)+'</small>':'')+(x.short_url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.short_url)+'">'+esc(x.short_url)+'</a>':'')+'</li>').join("");
  const content='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>My Links</title><style>body{font:16px system-ui;max-width:1000px;margin:40px auto;padding:0 16px}details{border:1px solid #bbb;padding:15px;margin:12px 0;border-radius:10px}summary{cursor:pointer;font-weight:bold}li{margin:12px 0}img{vertical-align:middle}small{display:block;color:#666}</style><h1>My Links</h1><h2>★ Favorites</h2><ol>'+items(links.filter(x=>x.pinned_at).sort(byPin))+'</ol>'+groups.map((g,i)=>'<details><summary>'+(i+1)+'. '+esc(g.name)+'</summary><ol>'+items(links.filter(x=>!x.pinned_at&&x.topic===g.name).sort(byDate))+'</ol></details>').join("");
  const u=URL.createObjectURL(new Blob([content],{type:"text/html"}));const a=document.createElement("a");a.href=u;a.download="my-links.html";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 function linkRow(x,number){
  return <div className="ml-row" key={x.url}>
   <button type="button" className={"ml-star "+(x.pinned_at?"selected":"")} disabled={busy} aria-pressed={!!x.pinned_at} aria-label={(x.pinned_at?"Unstar ":"Star ")+x.title} title={x.pinned_at?"Remove from Favorites":"Move to Favorites"} onClick={()=>pin(x)}><Icon name="star" regular={!x.pinned_at}/></button>
   {x.favicon?<img className="ml-favicon" src={x.favicon} alt="" width="24" height="24"/>:<span className="ml-favicon muted"><Icon name="link"/></span>}
   <div className="ml-linktext"><a href={x.url} target="_blank" rel="noopener noreferrer" className="ml-title">{number&&<span className="muted ml-number">{number} </span>}{x.title}</a><p className="muted">{x.description}</p>{x.short_url&&<a className="ml-short" href={x.short_url} target="_blank" rel="noopener noreferrer">{x.short_url}</a>}{x.pinned_at&&<span className="ml-topic"><Icon name="folder"/> {x.topic}</span>}</div>
   <div className="ml-actions">
    <div className="ml-move"><ProjectPicker label="Move to project" value={x.topic} names={groups.map(g=>g.name)} onChange={topic=>move(x,topic)} disabled={busy} immediate/></div>
    <button className="secondary" title="Copy title and link" aria-label={"Copy "+x.title} onClick={()=>navigator.clipboard.writeText(x.title+" - "+(x.short_url||x.url)).then(()=>M("Copied.")).catch(()=>M("Clipboard unavailable."))}><Icon name="copy"/></button>
    <button className="secondary" title="Edit link" aria-label={"Edit "+x.title} onClick={()=>edit(x)}><Icon name="pen"/></button>
   </div>
  </div>;
 }
 return <main className="ml-page">
  <div className="toolbar"><div><h1><Icon name="star"/> My Links</h1><p className="muted">Favorites, shortened links and saved bookmarks in one place.</p></div><div className="actions"><a href="https://dr.nimdvir.com/dashboard"><Icon name="house"/> My Life Dashboard</a>{ready&&<button className="secondary" onClick={()=>{fetch("/api/session",{method:"DELETE"}).catch(()=>{});R(false);L([]);G([]);S("");F(empty);E(false);FO(false);GO(false);NG(groupEmpty);M("");}}>Sign out</button>}</div></div>
  {message&&<div className="toast" role="status"><span>{message}</span><button className="icon-button" aria-label="Dismiss message" onClick={()=>M("")}><Icon name="xmark"/></button></div>}
  {checking?<p className="muted" role="status">Loading…</p>:!ready?<form className="card" onSubmit={e=>{e.preventDefault();load(secret);}}><label>Admin passcode<input type="password" autoComplete="current-password" value={secret} onChange={e=>S(e.target.value)} required/></label><button disabled={busy}>Unlock My Links</button></form>:<>
   <div className="ml-controls"><label className="input-icon"><Icon name="magnifying-glass"/><input aria-label="Search bookmarks" placeholder="Search favorites, short links or topics" value={q} onChange={e=>Q(e.target.value)}/></label><div className="actions"><button className="secondary" onClick={()=>{SO(true);O(Object.fromEntries(groups.map(g=>[g.name,true])));}}><Icon name="angles-down"/> Expand all</button><button className="secondary" onClick={()=>{SO(false);O({});}}><Icon name="angles-up"/> Collapse all</button><button className="secondary" onClick={exportHtml}><Icon name="download"/> Export HTML</button></div></div>
   <section className="card ml-favorites" aria-labelledby="favorites-heading"><div className="ml-sectionhead"><h2 id="favorites-heading"><Icon name="star"/> Favorites</h2><span className="muted">{favorites.length}</span></div>
    {favorites.length?favorites.map(x=>linkRow(x)): <p className="muted ml-empty">{q?"No starred links match your search.":"Star a link to move it here."}</p>}
   </section>
   <details id="short-links" className="card ml-group ml-short-section" open={shortOpen||!!q} onToggle={e=>{if(!q){const value=e.currentTarget.open;SO(old=>old===value?old:value);}}}>
    <summary><span className="ml-groupicon"><Icon name="link"/></span><span>Shortened links</span><span className="muted ml-count">Create, organize and manage</span><Icon name="chevron-down"/></summary>
    <ShortLinksPanel favoriteBusy={busy} isStarred={link=>!!shortFavorite(link)?.pinned_at} onStar={starShort} categoryGroups={groups} globalQuery={q} onProjectsChanged={refreshGroups}/>
   </details>
   <div className="toolbar ml-manage"><div><h2 style={{margin:"0 0 4px"}}><Icon name="folder-open"/> Saved links by topic</h2><span className="muted">{filtered.length} of {links.length} saved bookmarks</span></div><div className="actions"><button className="secondary" onClick={()=>GO(v=>!v)}><Icon name="folder-plus"/> New section</button><button onClick={()=>{F(empty);E(false);FO(v=>!v);}}><Icon name="plus"/> Add link</button></div></div>
   {groupOpen&&<form className="card ml-form" onSubmit={createGroup}><h2><Icon name="folder-plus"/> New section</h2><label>Section name<input required maxLength={80} placeholder="e.g. Memorich" value={newGroup.name} onChange={e=>NG({...newGroup,name:e.target.value})}/></label><label>Section icon<div className="ml-iconpicker">{ICONS.map(icon=><button type="button" key={icon} className={newGroup.icon===icon?"primary":"secondary"} aria-pressed={newGroup.icon===icon} aria-label={icon} title={icon} onClick={()=>NG({...newGroup,icon})}><Icon name={icon}/></button>)}</div></label><div className="actions"><button disabled={busy}>Create section</button><button type="button" className="secondary" onClick={()=>GO(false)}>Cancel</button></div></form>}
   <section id="my-link-editor">{formOpen&&<form className="card ml-form" onSubmit={save}>
    <h2><Icon name={editing?"pen":"plus"}/> {editing?"Edit saved link":"Add saved link"}</h2>
    <label>URL<input type="url" required readOnly={editing} value={form.url} onChange={e=>F({...form,url:e.target.value})}/></label>
    <label>Title<input required maxLength={160} value={form.title} onChange={e=>F({...form,title:e.target.value})}/></label>
    <label>One-sentence description<input maxLength={500} value={form.description} onChange={e=>F({...form,description:e.target.value})}/></label>
    <ProjectPicker key={editing?form.url:"new-link"} value={form.topic} names={groups.map(g=>g.name)} disabled={busy} onChange={topic=>F(old=>({...old,topic}))}/>
    {!editing&&<label style={{display:"flex",alignItems:"center",gap:8}}><input style={{width:"auto"}} type="checkbox" checked={!!form.pin} onChange={e=>F(old=>({...old,pin:e.target.checked}))}/> Add to Favorites (star)</label>}
    {form.favicon&&<img src={form.favicon} width="24" height="24" alt="Saved favicon"/>}
    {form.short_url&&<p className="muted">{form.short_url}</p>}
    <div className="actions"><button type="button" className="secondary" disabled={busy||!form.url} onClick={suggest}>Suggest description & topic</button><button disabled={busy}>Save to My Links</button><button type="button" className="secondary" onClick={()=>{FO(false);F(empty);E(false);}}>Cancel</button></div>
   </form>}</section>
   {groups.map((g,i)=>{const rows=regular.filter(x=>x.topic===g.name).sort(byDate);const total=links.filter(x=>x.topic===g.name).length;if(q&&!rows.length)return null;return <details key={g.name} className="card ml-group" open={!!opened[g.name]||!!q} onToggle={e=>{if(!q){const value=e.currentTarget.open;O(old=>!!old[g.name]===value?old:{...old,[g.name]:value});}}}>
    <summary><span className="ml-groupicon"><Icon name={g.icon||"folder"}/></span><span>{i+1}. {g.name}</span><span className="muted ml-count">{rows.length}{total!==rows.length&&!q?" + "+(total-rows.length)+" starred":""}</span><Icon name="chevron-down"/></summary>
    {rows.length?rows.map((x,j)=>linkRow(x,(i+1)+"."+(j+1))):<p className="muted ml-empty">{total?"All links in this section are in Favorites.":"No links yet. Move a link here or add a new one."}</p>}
   </details>})}
  </>}
  <style jsx global>{".ml-page h1 .fa-star{color:#f4c24d;font-size:.8em}.ml-controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}.ml-controls .input-icon{flex:1;min-width:220px}.ml-favorites{margin-bottom:22px;border-color:#54482c}.ml-sectionhead{display:flex;align-items:center;justify-content:space-between;gap:12px}.ml-sectionhead h2{margin:0 0 6px;font-size:1.25rem}.ml-sectionhead h2 .fa-star{color:#f4c24d}.ml-group{margin-bottom:12px;padding:16px 20px}.ml-group summary{display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:650;list-style:none}.ml-group summary::-webkit-details-marker{display:none}.ml-group summary>.fa-chevron-down{font-size:.85rem;transition:transform .15s}.ml-group[open] summary>.fa-chevron-down{transform:rotate(180deg)}.ml-groupicon{color:#b7a8ff;display:grid;place-items:center;background:#25223b;width:32px;height:32px;border-radius:9px;flex-shrink:0}.ml-count{margin-left:auto;font-size:.82rem;font-weight:400}.ml-row{display:flex;align-items:flex-start;gap:10px;padding:13px 0;border-top:1px solid #2a2f3c;margin-top:8px}.ml-star{background:transparent;color:#8a93a8;padding:4px;flex-shrink:0;font-size:1.05rem}.ml-star.selected,.ml-star:hover{color:#f4c24d}.ml-favicon{flex-shrink:0;object-fit:contain;display:grid;place-items:center;margin-top:3px}.ml-linktext{flex:1;min-width:0}.ml-title{font-weight:650;overflow-wrap:anywhere;text-decoration:none}.ml-title:hover{text-decoration:underline}.ml-number{font-size:.8rem;font-weight:400}.ml-linktext p{margin:5px 0;overflow-wrap:anywhere;font-size:.9rem}.ml-topic,.ml-short{display:block;font-size:.8rem;color:#b7a8ff;margin-top:5px;overflow-wrap:anywhere}.ml-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}.ml-actions button{padding:9px 10px}.ml-move select{max-width:178px;font-size:.8rem;padding:8px}.ml-form{margin-bottom:16px}.ml-form h2{margin-bottom:0}.ml-iconpicker{display:flex;flex-wrap:wrap;gap:6px}.ml-iconpicker button{width:38px;height:36px;padding:0}.ml-empty{margin:12px 0 2px;font-size:.9rem}.ml-manage{margin-bottom:12px}.ml-page #my-link-editor,.ml-page #short-links{scroll-margin-top:16px}.ml-short-section{margin-bottom:24px}.ml-short-panel{padding-top:16px}.ml-short-panel>.card,.ml-short-panel>details.card{box-shadow:none}.ml-short-panel .copy-buttons .ml-star{min-width:36px}.ml-short-panel .copy-buttons .ml-star.selected{color:#f4c24d}.ml-short-panel .short-topic summary>.fa-solid{color:#b7a8ff;margin-right:4px}@media(max-width:680px){.ml-row{flex-wrap:wrap}.ml-actions{margin-left:30px;flex-basis:calc(100% - 30px)}.ml-move{flex:1;min-width:0}.ml-move select{max-width:none}.ml-controls .actions{width:100%}.ml-controls .actions button{flex:1;font-size:.8rem}.ml-group{padding:12px}.ml-count{font-size:.73rem}}"} </style>
 </main>;
}
