"use client";
import {useState} from "react";
export default function ProjectPicker({value="",names=[],onChange,disabled=false,immediate=false,label="Project / topic",required=true}) {
 const [creating,setCreating]=useState(false),[draft,setDraft]=useState("");
 const options=[...new Set([...names.filter(Boolean),...(value?[value]:[])])].sort((a,b)=>a.localeCompare(b));
 const sentinel="__new_project__";
 return <div className="project-picker" style={{display:"grid",gap:6,minWidth:0}}>
  <label><span>{label}</span><select aria-label={label} disabled={disabled} value={creating?sentinel:value||""} required={required&&!creating} onChange={e=>{const v=e.target.value;if(v===sentinel){setCreating(true);setDraft("");if(!immediate)onChange("");}else{setCreating(false);setDraft("");onChange(v);}}}>
   <option value="" disabled={required}>Select project…</option>
   {options.map(name=><option key={name} value={name}>{name}</option>)}
   <option value={sentinel}>+ Create new project</option>
  </select></label>
  {creating&&<div style={{display:"flex",gap:6}}><input aria-label="New project name" placeholder="New project name" maxLength={80} disabled={disabled} required={!immediate} value={draft} onChange={e=>{setDraft(e.target.value);if(!immediate)onChange(e.target.value);}}/>
   {immediate&&<button type="button" className="secondary" disabled={disabled||!draft.trim()} onClick={async()=>{await onChange(draft.trim());setCreating(false);setDraft("");}}>Assign</button>}
  </div>}
 </div>;
}
