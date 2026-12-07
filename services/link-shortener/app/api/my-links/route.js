import { isAdminRequest } from "../../../lib/db";
import { renewal } from "../../../lib/session";
import { listFavorites, saveFavorite, suggestFavorite, listGroups, createGroup, changeFavorite } from "../../../lib/my-links";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store",...headers}});
export async function GET(request) {
  if(!isAdminRequest(request))return reply({error:"Unauthorized"},401);
  try{const links=await listFavorites();return reply({links,groups:await listGroups(links)},200,renewal(request));}catch{return reply({error:"Could not load saved links."},500);}
}
export async function POST(request) {
  if(!isAdminRequest(request))return reply({error:"Unauthorized"},401);
  try {
    const body=await request.json();
    if(body.action==="create_group")return reply({group:await createGroup(body)});
    if(body.action==="pin"||body.action==="move")return reply({link:await changeFavorite(body)});
    if(body.action==="suggest")return reply({suggestion:await suggestFavorite(body)});
    return reply({link:await saveFavorite(body)});
  }catch(error){return reply({error:"Could not save or suggest. Check the URL and try again."},400);}
}
