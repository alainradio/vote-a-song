import {getStore} from '@netlify/blobs';
import {randomBytes} from 'node:crypto';
export default async (req)=>{
const reply=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}});
try{
const s=getStore({name:'music-game',consistency:'strong'});const u=new URL(req.url);const b=req.method==='POST'?await req.json():Object.fromEntries(u.searchParams);const room=String(b.room||'').toUpperCase();
if(b.action==='create'){const room=randomBytes(4).toString('hex').toUpperCase(),secret=randomBytes(24).toString('hex');await s.setJSON(room+'/state',{secret,round:0,title:'Waiting for a song',open:false});return reply({room,secret});}
if(!/^[A-F0-9]{8}$/.test(room))return reply({error:'Invalid room code'},400);
const st=await s.get(room+'/state',{type:'json'});if(!st)return reply({error:'Room not found'},404);
if(b.action==='start'||b.action==='close'){if(b.secret!==st.secret)return reply({error:'Teacher access required'},403);if(b.action==='start'){st.round++;st.title=String(b.title||'Untitled song').slice(0,120);st.open=true;}else st.open=false;await s.setJSON(room+'/state',st);}
if(b.action==='vote'){if(!st.open||Number(b.round)!==st.round)return reply({error:'Voting is closed or the song changed'},409);if(!/^[a-zA-Z0-9-]{10,80}$/.test(b.id)||![1,2,3,4,5].includes(b.rating))return reply({error:'Invalid vote'},400);await s.setJSON(`${room}/votes/${st.round}/${b.id}`,{rating:b.rating});return reply({ok:true});}
const counts=[0,0,0,0,0];const {blobs}=await s.list({prefix:`${room}/votes/${st.round}/`});await Promise.all(blobs.map(async x=>{const v=await s.get(x.key,{type:'json'});if(v)counts[v.rating-1]++;}));return reply({round:st.round,title:st.title,open:st.open,counts});
}catch(e){return reply({error:'Server error: '+e.message},500);}};
