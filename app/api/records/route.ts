import reference from '@/lib/source-data.json';
import {guardWrite} from '@/lib/request-security';
import { env } from 'cloudflare:workers';
import { headers } from 'next/headers';
import { z } from 'zod';
const schema=z.object({entity:z.enum(['dental','welby','layout']),kind:z.enum(['expense','change','issue','progress','decision','vendor']),ref:z.string().max(120).default(''),title:z.string().trim().min(2).max(240),amount:z.coerce.number().finite().min(0).default(0),status:z.string().max(40).default('Pending'),vendor:z.string().max(160).default(''),dueDate:z.string().max(30).default(''),notes:z.string().max(3000).default('')});
async function user(){return (await headers()).get('oai-authenticated-user-id')}
export async function GET(){const actor=await user();if(!actor)return Response.json({error:'Sign in required'},{status:401});try{const db=env.DB;if(!db)throw new Error('DB unavailable');const rows=await db.prepare('SELECT id,entity,kind,ref,title,amount,status,vendor,due_date,notes,created_at,document_id,source_page FROM records WHERE actor=? ORDER BY id DESC LIMIT 1000').bind(actor).all();const owner=env.PALOMITE_OWNER_EMAIL?.trim().toLowerCase();
 const email=(await headers()).get('oai-authenticated-user-email')?.trim().toLowerCase();
 const source=owner && owner===email ? reference : {dental:[],welby:[],layout:[]};
 return Response.json({records:rows.results,source},{headers:{'Cache-Control':'private, no-store'}})}catch{return Response.json({error:'Records are temporarily unavailable'},{status:503})}}
export async function POST(request:Request){
 const denied=guardWrite(request);if(denied)return denied;
const actor=await user();if(!actor)return Response.json({error:'Sign in required'},{status:401});const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:'Check the required fields and amount'},{status:400});const x=parsed.data;try{const now=new Date().toISOString();const db=env.DB;if(!db)throw new Error('DB unavailable');const row=await db.prepare('INSERT INTO records (entity,kind,ref,title,amount,status,vendor,due_date,notes,actor,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(x.entity,x.kind,x.ref,x.title,x.amount,x.status,x.vendor,x.dueDate,x.notes,actor,now).run();return Response.json({id:row.meta.last_row_id},{status:201})}catch{return Response.json({error:'Could not save the record'},{status:503})}}
