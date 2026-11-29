// Private Prisma Postgres adapter. Only the server can reach this database.
// Keep the existing internal dbFetch contract so redirects, admin, and OAuth stay compatible.
import pg from "pg";
import { timingSafeEqual } from "node:crypto";
const columns={
 short_links:"id slug destination_url link_type title is_active click_count last_clicked_at created_via created_at topic position archived_at",
 short_link_clicks:"id link_id clicked_at referrer user_agent device_type browser os country region city",
 shortener_oauth_clients:"client_id client_secret_hash client_name redirect_uris redirect_host token_endpoint_auth_method created_at last_used_at",
 shortener_oauth_codes:"code_hash client_id redirect_uri code_challenge scope resource expires_at",
 shortener_oauth_tokens:"id client_id access_hash refresh_hash access_expires_at refresh_expires_at scope resource created_at",
 my_links:"url title description topic favicon short_url created_at pinned_at",
 my_link_groups:"name icon created_at"
};
let pool;
function connection(){
 if(!pool)pool=new pg.Pool({connectionString:process.env.LINKS_DATABASE_URL,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:8000});
 return pool;
}
function adminMatch(value){
 const a=Buffer.from(String(value||"")),b=Buffer.from(process.env.SHORTENER_ADMIN_SECRET||"");
 return b.length>0&&a.length===b.length&&timingSafeEqual(a,b);
}
function col(table,key){
 if(!columns[table]?.split(" ").includes(key))throw Error("Unsupported database field.");
 return '"'+key+'"';
}
export function compileRequest(path,options={}){
 const u=new URL(path,"https://internal.invalid");
 const table=u.pathname.split("/").pop();
 if(u.pathname!=="/rest/v1/"+table||!Object.hasOwn(columns,table))throw Error("Unsupported database table.");
 const method=options.method||"GET",admin=adminMatch(options.adminSecret),params=u.searchParams;
 const value=[];
 const bind=x=>{value.push(x);return "$"+value.length;};
 const pref=options.headers?.Prefer||"";
 const returning=pref.includes("return=representation");
 const qtable="public."+table;
 const fields=params.get("select")||"*";
 const publicRead=table==="short_links"&&method==="GET"&&fields==="id,destination_url,link_type"&&params.get("slug")?.startsWith("eq.")&&params.get("is_active")==="eq.true"&&params.get("limit")==="1"&&[...params.keys()].every(k=>["slug","is_active","select","limit"].includes(k));
 const publicClick=table==="short_link_clicks"&&method==="POST"&&[...params.keys()].length===0&&!returning;
 if(!admin&&!publicRead&&!publicClick)throw Error("Unauthorized database operation.");
 const allowedControls=new Set(["select","order","limit","on_conflict"]);
 const where=[];
 for(const [k,v] of params){
  if(allowedControls.has(k))continue;
  const field=col(table,k);
  if(v==="is.null"){where.push(field+" IS NULL");continue;}
  const match=/^(eq|lt|gte)\.(.*)$/s.exec(v);
  if(!match)throw Error("Unsupported database filter.");
  where.push(field+" "+({eq:"=",lt:"<",gte:">="}[match[1]])+" "+bind(match[2]));
 }
 const clause=where.length?" WHERE "+where.join(" AND "):"";
 if(method==="GET"){
  let projection;
  if(fields==="client_id,access_expires_at,shortener_oauth_clients(client_name,redirect_host)"&&table==="shortener_oauth_tokens"){
   projection="client_id,access_expires_at,(SELECT json_build_object('client_name',c.client_name,'redirect_host',c.redirect_host) FROM public.shortener_oauth_clients c WHERE c.client_id=shortener_oauth_tokens.client_id) AS shortener_oauth_clients";
  }else projection=fields==="*"?"*":fields.split(",").map(k=>col(table,k)).join(",");
  let order="";
  if(params.has("order"))order=" ORDER BY "+params.get("order").split(",").map(item=>{const [k,d,...rest]=item.split(".");if(rest.length||!["asc","desc"].includes(d))throw Error("Unsupported sort.");return col(table,k)+" "+d.toUpperCase();}).join(",");
  const limit=Number(params.get("limit")||1000);
  if(!Number.isInteger(limit)||limit<1||limit>20000)throw Error("Invalid database limit.");
  return {text:"SELECT "+projection+" FROM "+qtable+clause+order+" LIMIT "+limit,values:value,rows:true};
 }
 if(method==="DELETE"){
  if(!where.length)throw Error("Unfiltered delete is not permitted.");
  return {text:"DELETE FROM "+qtable+clause+(returning?" RETURNING *":""),values:value,rows:returning};
 }
 if(!["POST","PATCH"].includes(method))throw Error("Unsupported method.");
 const body=options.body;
 if(!body||Array.isArray(body)||typeof body!=="object")throw Error("Expected one row.");
 const keys=Object.keys(body);
 if(!keys.length)throw Error("No fields to write.");
 const names=keys.map(k=>col(table,k));
 if(method==="PATCH"){
  if(!where.length)throw Error("Unfiltered update is not permitted.");
  return {text:"UPDATE "+qtable+" SET "+keys.map((k,i)=>names[i]+"="+bind(body[k])).join(",")+clause+(returning?" RETURNING *":""),values:value,rows:returning};
 }
 if(where.length)throw Error("Unexpected insert filter.");
 if(publicClick){
  const accepted=new Set("link_id referrer user_agent device_type browser os country region city".split(" "));
  if(keys.some(k=>!accepted.has(k))||!keys.includes("link_id"))throw Error("Invalid click.");
  return {text:"INSERT INTO "+qtable+" ("+names.join(",")+") SELECT "+keys.map(k=>bind(body[k])+(k==="link_id"?"::bigint":"::text")).join(",")+" WHERE EXISTS (SELECT 1 FROM public.short_links WHERE id="+bind(body.link_id)+" AND is_active=true)",values:value,rows:false};
 }
 let conflict="";
 if(params.has("on_conflict")){
  if(table!=="my_links"||params.get("on_conflict")!=="url"||!pref.includes("resolution=merge-duplicates"))throw Error("Unsupported conflict operation.");
  const updates=keys.filter(k=>k!=="url").map(k=>col(table,k)+"=EXCLUDED."+col(table,k));
  if(!updates.length)throw Error("Empty upsert.");
  conflict=" ON CONFLICT (url) DO UPDATE SET "+updates.join(",");
 }
 return {text:"INSERT INTO "+qtable+" ("+names.join(",")+") VALUES ("+keys.map(k=>bind(body[k])).join(",")+")"+conflict+(returning?" RETURNING *":""),values:value,rows:returning};
}
export async function prismaFetch(path,options={}){
 const q=compileRequest(path,options);
 const res=await connection().query(q.text,q.values);
 if(!q.rows)return null;
 return res.rows.map(row=>{
  const out=Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v instanceof Date?v.toISOString():v]));
  for(const k of ["id","link_id","click_count"])if(typeof out[k]==="string"&&/^\d+$/.test(out[k])&&Number.isSafeInteger(Number(out[k])))out[k]=Number(out[k]);
  return out;
 });
}
