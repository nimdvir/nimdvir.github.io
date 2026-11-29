import { isAdminRequest } from "../../../lib/db";
import { listFavorites, saveFavorite, suggestFavorite } from "../../../lib/my-links";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request) {
  if(!isAdminRequest(request))return reply({error:"Unauthorized"},401);
  try{return reply({links:await listFavorites()});}catch{return reply({error:"Could not load saved links."},500);}
}
export async function POST(request) {
  if(!isAdminRequest(request))return reply({error:"Unauthorized"},401);
  try {
    const body=await request.json();
    if(body.action==="suggest")return reply({suggestion:await suggestFavorite(body)});
    return reply({link:await saveFavorite(body)});
  }catch(error){return reply({error:"Could not save or suggest. Check the URL and try again."},400);}
}
