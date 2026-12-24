// A pretend Kick on KICK_PORT: what its website says about a channel, and its chat service.
// The channel is `kicker`. `curl localhost:KICK_PORT/do/WHAT` makes something happen there:
// pin, unpin, delete, ban, timeout, unban, reward, clear, sub, gift, raid, kicks, drop (cuts every connection), refuse (as after a change of key).
import http from 'http'; import crypto from 'crypto';
const names=['Ada','Bertil_K','Cleo','Dorthe'], conns=new Set(), said=[]; let n=0, refuse=false;
const user=i=>({id:7000+i,username:names[i],slug:names[i].toLowerCase().replace('_','-')});
const frame=text=>{const b=Buffer.from(text); return Buffer.concat([b.length<126?Buffer.from([0x81,b.length]):Buffer.from([0x81,126,b.length>>8,b.length&255]),b])};
export const kick={slug:'kicker'}; export const tell=(channel,event,data)=>{for(const c of conns) if(c.feeds.has(channel)) c.sock.write(frame(JSON.stringify({event,channel,data:JSON.stringify(data)})))};
const v2='chatrooms.11.v2', app='App\\Events\\';
function say(){const i=n%4, u=user(i), id=crypto.randomUUID(), prev=said.at(-1); n++;
 const badges=[[{type:'broadcaster',text:'Broadcaster'},{type:'verified',text:'Verified channel'}],[{type:'moderator',text:'Moderator'},{type:'subscriber',text:'Subscriber',count:10}],[{type:'vip',text:'VIP'},{type:'og',text:'OG'},{type:'sub_gifter',text:'Sub Gifter',count:5}],[{type:'founder',text:'Founder'},{type:'bot',text:'Bot'}]][i];
 const text=['good evening everybody','[emote:37226:KEKW][emote:37226:KEKW] that was close','is this the new [emote:39:POLICE] chat?','someone clip that, it was the best thing I have seen all week and nobody will believe me'][i]+` ${n}`;
 const reply=n%5===0&&prev, root=reply?prev.root??prev.id:undefined; said.push({id,u,text,root});
 tell(v2,app+'ChatMessageEvent',{id,chatroom_id:11,content:text,type:reply?'reply':'message',created_at:new Date().toISOString().replace(/\.\d+Z/,'+00:00'),sender:{...u,identity:{color:['#FF55B3','#6F87FF','#BDFF28','#FFA600'][i],badges,badges_v2:[]}},metadata:reply?{original_sender:{id:prev.u.id,username:prev.u.username},original_message:{id:prev.id,content:prev.text}}:{message_ref:'x'},thread_parent_id:root})}
const rate=+(process.env.RATE??900); if(rate) setInterval(say,rate);
const last=()=>said.at(-1)||{id:'x',u:user(0)};
const pinned=()=>{if(!said.length) say(); const m=said.at(-1); return {message:{id:m.id,chatroom_id:11,content:m.text,type:'message',created_at:new Date().toISOString(),sender:{...m.u,identity:{color:'#FF55B3',badges:[]}},metadata:null},duration:1200,pinnedBy:{...user(1),identity:{color:'#6F87FF',badges:[]}}}}; let pin=null;
const acts={pin:()=>{pin=pinned(); tell(v2,app+'PinnedMessageCreatedEvent',pin)}, unpin:()=>{pin=null; tell(v2,app+'PinnedMessageDeletedEvent',{})}, delete:()=>tell(v2,app+'MessageDeletedEvent',{id:'x',message:{id:last().id}}), ban:()=>tell(v2,app+'UserBannedEvent',{id:'x',user:last().u,banned_by:{id:0,username:'Cleo',slug:'cleo'},permanent:true}), timeout:()=>tell(v2,app+'UserBannedEvent',{id:'x',user:last().u,banned_by:{id:0,username:'Cleo',slug:'cleo'},permanent:false,duration:5,expires_at:new Date(Date.now()+3e5).toISOString()}),
 unban:()=>tell(v2,app+'UserUnbannedEvent',{id:'x',user:last().u,unbanned_by:{id:0,username:'Cleo',slug:'cleo'},permanent:true}), reward:()=>tell('chatroom_11','RewardRedeemedEvent',{reward_title:'Hydrate',user_id:7000,channel_id:12,username:'Ada',user_input:'a big glass',reward_background_color:'#75FD46'}), clear:()=>tell(v2,app+'ChatroomClearEvent',{id:'x'}),
 sub:()=>tell(v2,app+'SubscriptionEvent',{chatroom_id:11,username:'Cleo',months:8}), gift:()=>tell('chatroom_11','GiftedSubscriptionsEvent',{chatroom_id:11,gifted_usernames:['Cleo','Dorthe'],gifter_username:'Ada',gifted_total:2,chunk_details:null}),
 raid:()=>tell(v2,app+'StreamHostEvent',{chatroom_id:11,number_viewers:87,host_username:'Dorthe'}), kicks:()=>tell('channel_12','KicksGifted',{gift_transaction_id:crypto.randomUUID(),message:'for you',sender:{...user(0),username_color:'#FF9D00'},gift:{name:'Rage Quit',amount:500}}),
 drop:()=>conns.forEach(c=>c.sock.destroy()), refuse:()=>{refuse=true; acts.drop()}};
http.createServer((q,s)=>{console.log(q.method,q.url); const [,first,what]=q.url.split('/'), out=(c,o)=>{s.writeHead(c,{'Content-Type':'application/json'}); s.end(JSON.stringify(o))};
 if(first==='do'){acts[what]?.(); return out(acts[what]?200:404,{})}
 if(q.url==='/api/v2/channels/'+kick.slug) return out(200,{id:12,user_id:13,slug:kick.slug,subscriber_badges:kick.badges||[],chatroom:{id:11}});
 if(q.url==='/api/v2/channels/'+kick.slug+'/livestream') return out(200,{data:{session_title:'Hello from Kick',created_at:'2026-12-24T01:00:00Z',viewers:77,category:{name:'Just Chatting'}}});
 const [,,,,where,,who]=q.url.split('/'), at=names.findIndex((x,i)=>user(i).slug===(who||where));
 if(who&&at>=0) return out(200,{...user(at),profile_pic:at===3?null:`https://files.kick.com/images/user/${user(at).id}/profile_image/conversion/87a305ea-3bc8-4e65-8772-9a453e8b9f3${at}-medium.webp`,following_since:at===1?null:'2024-02-03T10:00:00.000000Z',created_at:'2023-01-05T10:00:00.000000Z',subscribed_for:3});
 if(at>=0) return out(200,{id:900+at,slug:where,followers_count:1234*(at+1)});
 if(q.url==='/api/v2/channels/12/messages') return out(200,{status:{error:false,code:200,message:'SUCCESS'},data:{messages:[],cursor:'',pinned_message:pin}});
 out(404,{message:'Channel not found.'})})
.on('upgrade',(q,sock)=>{console.log('UPGRADE',q.url); const c={sock,feeds:new Set()}; let buf=Buffer.alloc(0); sock.on('error',()=>{}); sock.on('close',()=>conns.delete(c));
 sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(q.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
 if(refuse){sock.write(frame('{"event":"pusher:error","data":{"code":4001,"message":"App key not in this cluster."}}')); return}
 conns.add(c); sock.write(frame('{"event":"pusher:connection_established","data":"{\\"socket_id\\":\\"1.1\\",\\"activity_timeout\\":120}"}'));
 sock.on('data',d=>{buf=Buffer.concat([buf,d]); for(;;){ if(buf.length<6) return; let len=buf[1]&127, at=2; if(len===126){len=buf.readUInt16BE(2); at=4} if(buf.length<at+4+len) return;
  const mask=buf.subarray(at,at+4), body=Buffer.from(buf.subarray(at+4,at+4+len)).map((b,i)=>b^mask[i%4]), op=buf[0]&15; buf=buf.subarray(at+4+len); if(op!==1) continue;
  const m=JSON.parse(body); console.log('SAID',m.event,m.data?.channel??'');
  if(m.event==='pusher:ping') sock.write(frame('{"event":"pusher:pong","data":"{}"}'));
  if(m.event==='pusher:unsubscribe') c.feeds.delete(m.data.channel);
  if(m.event==='pusher:subscribe'){c.feeds.add(m.data.channel); sock.write(frame(JSON.stringify({event:'pusher_internal:subscription_succeeded',channel:m.data.channel,data:'{}'})))}}})
}).listen(+process.env.KICK_PORT);
