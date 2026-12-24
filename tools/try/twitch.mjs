// A pretend Twitch: chat on IRC_PORT, login and API on API_PORT. Logs every request it gets.
// `curl 'localhost:API_PORT/say?room=modded&who=ada&text=hi'` has someone say something; `who=me` is the user.
// `&emotes=25:0-4` is what Twitch says of its own emotes in it.
// `&badges=moderator/1,subscriber/12&tags=first-msg=1` is what else it says of it.
// EMOTE_WORDS=1 puts emotes in the chat.
// `/sub?tags=msg-id=announcement;msg-param-color=BLUE` makes it another notice than a sub.
// MANY=N has N more channels, `many_0` and so on, as in chatterino.mjs. `/flood?each=200&every=10` has 200 messages said in each of them, one of every 10 ms.
// `/sub?notice=Ada subscribed&text=hi` is a sub. RATE is how often someone chats by themselves, in ms; 0 is never.
// What is exported is for film/film.mjs, which puts its own people and channels here.
// `/shared?from=other&who=ada&text=hi` says something in a chat that `modded` and `other` share, and `&from=zork` in a third one.
// `/room?room=other&slow=30&followers-only=10` changes who may write there, and
// `/silence?room=other&seconds=90` times the user out, or without seconds bans them; the next message lifts it.
import net from 'net'; import http from 'http'; import crypto from 'crypto'; import { eventsub } from './eventsub.mjs'; import * as tools from './tools.mjs'; import { tv } from './private.mjs'; import * as emotes from './emotes.mjs';
export const users={me:{id:'1000',login:'coventester',display_name:'CovenTester',created_at:'2015-06-01T10:00:00Z'}};
const names=['ada','bertil','cleo','dorthe','erik','freja'];
names.forEach((n,i)=>users[n]={id:String(5000+i),login:n,display_name:n[0].toUpperCase()+n.slice(1),created_at:`201${i}-0${i+1}-12T10:00:00Z`});
users.zork={id:'4000',login:'zork',display_name:'Zork',created_at:'2016-02-03T10:00:00Z'};
for(const u of Object.values(users)) u.profile_image_url=`https://static-cdn.jtvnw.net/jtv_user_pictures/${u.login}-profile_image-300x300.png`;
users.other={id:'3000',login:'other',display_name:'Other',created_at:'2016-02-03T10:00:00Z'};
export const rooms={modded:'2000',other:'3000',coventester:'1000'}, byRoom={2000:'modded',3000:'other',1000:'coventester'};
const many=Array.from({length:+(process.env.MANY??0)},(_,i)=>`many_${i}`); many.forEach((n,i)=>{rooms[n]=`${5000+i}`; byRoom[5000+i]=n});
export const msgs=new Map(); const find=id=>Object.values(users).find(u=>u.id===id);
const conns=new Set(); let polls=0, rate=+(process.env.RATE??800);
const esc=s=>s.replace(/\\/g,'\\\\').replace(/;/g,'\\:').replace(/ /g,'\\s');
export function all(room,line){for(const c of conns) if(c.rooms.has(room)) c.sock.write(line+'\r\n')}
function say(room,u,text,parent,emotes='',badges='',tags=''){const id=crypto.randomUUID(); const root=msgs.get(parent)?.root||parent; msgs.set(id,{room,u,text,root});
 const color={ada:'#ff69b4',bertil:'#1e90ff',cleo:'#9acd32',coventester:'#ff8552'}[u.login]||'';
 const p=parent&&msgs.get(parent); const rep=p?`;reply-parent-msg-id=${parent};reply-parent-user-login=${p.u.login};reply-parent-display-name=${p.u.display_name};reply-parent-user-id=${p.u.id};reply-parent-msg-body=${esc(p.text)};reply-thread-parent-msg-id=${root}`:'';
 all(room,`@badges=${badges};${tags}color=${color};display-name=${u.display_name};emotes=${emotes};id=${id};room-id=${rooms[room]};tmi-sent-ts=${Date.now()};user-id=${u.id}${rep} :${u.login}!${u.login}@x PRIVMSG #${room} :${p?`@${p.u.display_name} `:''}${text}`); return id}
net.createServer(sock=>{const c={sock,rooms:new Set()}; conns.add(c); let buf='';
 sock.on('data',d=>{buf+=d; let i; while((i=buf.indexOf('\r\n'))>=0){const l=buf.slice(0,i); buf=buf.slice(i+2);
  if(l.startsWith('NICK')) sock.write(':tmi.twitch.tv 001 x :Welcome\r\n');
  if(l.startsWith('PING')) sock.write('PONG :x\r\n');
  if(l.startsWith('JOIN')) for(const r of l.slice(5).split(',')){const n=r.replace('#','').trim(); if(rooms[n]){c.rooms.add(n); sock.write(`@emote-only=0;followers-only=-1;r9k=0;room-id=${rooms[n]};slow=0;subs-only=0 :tmi.twitch.tv ROOMSTATE #${n}\r\n`)}}
  if(l.startsWith('PART')) for(const r of l.slice(5).split(',')) c.rooms.delete(r.replace('#','').trim());
 }}); sock.on('close',()=>conns.delete(c)); sock.on('error',()=>{})}).listen(+process.env.IRC_PORT);
const words='this chat is moving along quite nicely today and nobody has asked for the song name yet which has to be some kind of record honestly'.split(' ');
// What the login allows; a new one allows what it is asked for.
let granted=[], wants=[], once='', old=!!process.env.OLD_LOGIN; const NEEDS='moderator:manage:automod';
// Who says a message that a moderator let through.
export const hooks={say};
export const events=eventsub({port:+process.env.API_PORT,home:()=>byRoom[2000],find,users,say:(...a)=>hooks.say(...a),allowed:type=>granted.includes({'user.whisper.message':'user:manage:whispers','channel.moderate':'moderator:read:vips'}[type]??NEEDS)});
let n=0; if(rate) setInterval(()=>{const r=n%3?'modded':'other', u=users[names[n%6]]; n++; const k=2+n%23; const ids=[...msgs.keys()].filter(i=>msgs.get(i).room===r); say(r,u,(process.env.EMOTE_WORDS?`${emotes.name(n*5%1200)} ${emotes.name(n*3%700)} `:'')+words.slice(n%5,n%5+k).join(' ')+` ${n}`, n%9===0?ids.at(-2):undefined)},rate);
const stream=(user_login,ago,title,followed)=>({user_login,user_name:user_login[0].toUpperCase()+user_login.slice(1),game_name:'Just Chatting',title,viewer_count:1234,started_at:new Date(Date.now()-ago*60000).toISOString(),followed});
// Who streams now. `/live?who=other&title=Hi` starts one and `/live?who=other&off=1` ends it; the user follows those that aren't in `rooms`.
let streams=[stream('modded',75,'Building a chat app, all day long and into the night with a very long title',false),stream('stranger',12,'Speedruns',true)];
const lastSaid={}, last={title:'The last one',game:'Chess'}, games=[{id:'33',name:'Chess 2'},{id:'44',name:'Chess'}];
http.createServer((q,s)=>{let b=''; q.on('data',d=>b+=d); q.on('end',()=>{
 const u=new URL(q.url,'http://x'), P=u.searchParams, a=q.headers.authorization||''; const p=u.pathname;
 const out=(c,o)=>{console.log(q.method,q.url,c,p.startsWith('/oauth2')?'':b); s.writeHead(c,{'Content-Type':'application/json'}); s.end(o===undefined?'':JSON.stringify(o))};
 const f=new URLSearchParams(b);
 if(p==='/gql'&&b.includes('users(logins')){ // What is on, for everybody who is asked about.
  const asked=JSON.parse(JSON.parse(b).query.match(/logins: (\[[^\]]*\])/)[1]);
  return out(200,{data:{users:asked.map(l=>{const x=streams.find(x=>x.user_login===l); return rooms[l]?{login:l,broadcastSettings:{title:x?.title||last.title,game:{displayName:x?.game_name||last.game}},stream:x?{createdAt:x.started_at,viewersCount:x.viewer_count}:null}:null})}})}
 if(tv(p,q,P,f,b,out,users)) return;
 if(p==='/oauth2/device'){polls=0; wants=f.get('scopes').split(' '); return out(200,{device_code:'dev'+Date.now(),user_code:'ABCDWXYZ',verification_uri:'https://www.twitch.tv/activate?public=true&device-code=ABCDWXYZ',expires_in:1800,interval:2})}
 if(p==='/oauth2/token'&&!f.has('client_secret')&&f.get('grant_type')==='refresh_token'){ // An app without a secret can use each refresh token once.
  if(f.get('refresh_token')!==once) return out(400,{status:400,message:'Invalid refresh token'}); once='refresh'+Date.now(); return out(200,{access_token:'access'+once,refresh_token:once,expires_in:14000,scope:granted,token_type:'bearer'})}
 if(p==='/try/forget'){once=''; return out(200,{})}
 if(p==='/oauth2/token'){ if(f.get('grant_type')==='refresh_token') return out(200,{access_token:'access2',refresh_token:'refresh2',expires_in:14000,scope:granted,token_type:'bearer'});
  if(++polls<4) return out(400,{status:400,message:'authorization_pending'}); granted=old?tools.OLD:wants; old=false; once='refresh1'; return out(200,{access_token:'access1',refresh_token:'refresh1',expires_in:14000,scope:granted,token_type:'bearer'})}
 if(p==='/oauth2/validate') return out(200,{client_id:'x',login:'coventester',scopes:granted,user_id:'1000',expires_in:1000});
 if(p==='/oauth2/revoke') return out(200);
 if(p==='/sub'){const w=users[P.get('who')||'ada'], r=P.get('room')||'modded'; all(r,`@badges=;color=;display-name=${w.display_name};emotes=;id=${crypto.randomUUID()};login=${w.login};${P.get('tags')||'msg-id=resub'};room-id=${rooms[r]};system-msg=${esc(P.get('notice'))};tmi-sent-ts=${Date.now()};user-id=${w.id} :tmi.twitch.tv USERNOTICE #${r}${P.get('text')?` :${P.get('text')}`:''}`); return out(200,{})}
 if(p==='/try/pin'){const by=users.bertil, id=say('modded',users[P.get('who')||'ada'],P.get('text')); tools.pin('2000',id,msgs.get(id),by,+P.get('seconds')); return out(200,{id})}
 if(p==='/say'&&(P.get('room')||'modded')==='modded'&&tools.odd[users[P.get('who')||'ada'].id]){ // Of somebody restricted only moderators hear.
  const w=users[P.get('who')||'ada'], how=tools.odd[w.id], id=how==='restricted'?crypto.randomUUID():say('modded',w,P.get('text')); events.tell('channel.suspicious_user.message',tools.oddly('2000',w,how,{shared_ban_channel_ids:P.has('shared')?['1','2']:null,types:P.has('evader')?['ban_evader']:['manually_added'],ban_evasion_evaluation:P.get('evader')||'unknown',message:{message_id:id,text:P.get('text'),fragments:[]}})); return out(200,{id})}
 if(p==='/say') return out(200,{id:say(P.get('room')||'modded',users[P.get('who')||'ada'],P.get('text'),P.get('answers')||undefined,P.get('emotes')||'',P.get('badges')||'',P.get('tags')?`${P.get('tags')};`:'')});
 if(p==='/flood'){let left=+P.get('each')*many.length; const t=setInterval(()=>{if(!left--) return clearInterval(t); const k=left%23; say(many[left%many.length],users[names[left%6]],words.slice(left%5,left%5+k+2).join(' ')+` ${left}`)},+P.get('every')); return out(200,{})}
 if(p==='/room'){const r=P.get('room')||'modded'; P.delete('room'); all(r,`@${[...P].map(([k,v])=>`${k}=${v};`).join('')}room-id=${rooms[r]} :tmi.twitch.tv ROOMSTATE #${r}`); return out(200,{})}
 if(p==='/silence'){const r=P.get('room')||'modded'; all(r,`@${P.get('seconds')?`ban-duration=${P.get('seconds')};`:''}room-id=${rooms[r]};target-user-id=1000;tmi-sent-ts=${Date.now()} :tmi.twitch.tv CLEARCHAT #${r} :coventester`); return out(200,{})}
 if(p==='/live'){const l=P.get('who'); streams=streams.filter(x=>x.user_login!==l); if(!P.has('off')) streams.push(stream(l,0,P.get('title')||'Just started',!rooms[l])); return out(200,{})}
 if(p==='/try/old'){granted=granted.filter(x=>x!==NEEDS); return out(200,{})}
 if(p==='/shared'){const from=P.get('from')||'other', src=rooms[from]||'4000', w=users[P.get('who')||'ada'], origin=crypto.randomUUID(); for(const r of [...new Set([from,'modded','other'])].filter(r=>rooms[r])) say(r,w,P.get('text'),undefined,'','',`source-id=${origin};source-room-id=${src};source-badges=;${P.get('tags')?P.get('tags')+';':''}`); return out(200,{})}
 if(p==='/try/mod'){const what=P.get('what')||'timeout', w=users[P.get('who')||'ada'], id=P.get('id')||[...msgs].filter(([,m])=>m.room===byRoom[2000]&&m.u===w).at(-1)?.[0], s=P.get('seconds')||600, m=msgs.get(id), at=`room-id=2000;tmi-sent-ts=${Date.now()} :tmi.twitch.tv`;
  const chat=()=>all(byRoom[2000],what==='clear'?`@${at} CLEARCHAT #${byRoom[2000]}`:what==='delete'?`@login=${w.login};target-msg-id=${id};${at} CLEARMSG #${byRoom[2000]} :${m.text}`:`@${what==='timeout'?`ban-duration=${s};`:''}target-user-id=${w.id};${at} CLEARCHAT #${byRoom[2000]} :${w.login}`);
  const event=()=>events.acted(what,what==='clear'?null:w,users.bertil,what==='delete'?{message_id:id,message_body:m.text}:{reason:P.get('why')||''});
  if(P.has('first')){event(); setTimeout(chat,300)} else {chat(); setTimeout(event,300)} return out(200,{})}
 if(p.startsWith('/try/')){if(!events.answer(p,P,b,out)) out(404); return}
 if(!a.startsWith('Bearer access')) return out(401,{message:'Invalid OAuth token'});
 if(p==='/helix/chat/settings'&&q.method==='GET'&&!P.get('moderator_id')) return out(200,{data:[{slow_mode:false,slow_mode_wait_time:null,follower_mode:true,follower_mode_duration:10,subscriber_mode:false,emote_mode:false,unique_chat_mode:false}]});
 const tool=tools.answer(p,q.method,P,b.startsWith('{')?JSON.parse(b):{},{all,find,say,me:users.me,granted,msgs,tell:events.tell}); if(tool) return out(...tool);
 if(p==='/helix/chat/emotes/global') return out(200,{data:emotes.globals,template:'x'});
 if(p==='/helix/chat/emotes/user'){if(!granted.includes('user:read:emotes')) return out(401,{message:'Missing scope: user:read:emotes'});
  const at=+P.get('after')||0, of=P.get('broadcaster_id'), all=emotes.theirs; return out(200,{data:[...(of&&!at?emotes.followers(of):[]),...all.slice(at,at+100)],template:'x',pagination:at+100<all.length?{cursor:String(at+100)}:{}})}
 if(p==='/helix/users'&&P.getAll('id').length>1) return out(200,{data:[...emotes.streamers,...Object.values(users)].filter(x=>P.getAll('id').includes(x.id))});
 if(p==='/helix/users'){const id=P.get('id'),l=P.get('login'); const h=id?find(id):l?Object.values(users).find(x=>x.login===l):users.me; return out(200,{data:h?[h]:[]})}
 if(p==='/helix/channel_points/custom_rewards') return P.get('broadcaster_id')==='1000'?out(200,{data:[{id:'r1',title:'Hydrate',cost:300}]}):out(403,{message:'The broadcaster ID must match the user ID.'});
 if(p==='/helix/moderation/channels') return out(200,{data:[{broadcaster_id:'2000',broadcaster_login:byRoom[2000],broadcaster_name:byRoom[2000]}],pagination:{}});
 if(p==='/helix/channels'&&q.method==='PATCH'){const m=JSON.parse(b), x=streams.find(x=>x.user_login===byRoom[P.get('broadcaster_id')])||{}; if(m.title) x.title=last.title=m.title; if(m.game_id) x.game_name=last.game=games.find(g=>g.id===m.game_id).name; return out(204)}
 if(p==='/helix/search/categories') return out(200,{data:games.filter(g=>g.name.toLowerCase().includes(P.get('query').toLowerCase()))});
 if(p==='/helix/channels') return out(200,{data:[{broadcaster_id:P.get('broadcaster_id'),title:'Building a chat app',game_name:'Software and Game Development'}]});
 if(p==='/helix/streams/followed') return granted.includes('user:read:follows')?out(200,{data:streams.filter(x=>x.followed),pagination:{}}):out(401,{message:'Missing scope: user:read:follows'});
 if(p==='/helix/streams'&&P.has('user_login')) return out(200,{data:streams.filter(x=>P.getAll('user_login').includes(x.user_login)),pagination:{}});
 if(p==='/helix/streams') return out(200,{data:P.get('user_id')==='2000'?[{viewer_count:1234,started_at:new Date(Date.now()-3600000).toISOString()}]:[],pagination:{}});
 if(p==='/helix/channels/followers') return out(200,{total:9,data:P.get('user_id')==='5001'?[]:[{user_id:P.get('user_id'),followed_at:'2021-03-04T05:06:07Z'}],pagination:{}});
 if(p==='/helix/chat/messages'){const m=JSON.parse(b); if(lastSaid[m.broadcaster_id]===m.message) return out(200,{data:[{message_id:'',is_sent:false,drop_reason:{code:'msg_duplicate',message:'Your message is identical to the previous one you sent.'}}]}); lastSaid[m.broadcaster_id]=m.message;
  if(m.pin){const id=say(byRoom[m.broadcaster_id],users.me,m.message); tools.pin(m.broadcaster_id,id,msgs.get(id),users.me,1200); return out(200,{data:[{message_id:id,is_sent:true}]})}
  if(m.message.includes('dropme')) return out(200,{data:[{message_id:'',is_sent:false,drop_reason:{code:'msg_rejected',message:'Your message is being checked by mods.'}}]});
  setTimeout(()=>say(byRoom[m.broadcaster_id],users.me,m.message,m.reply_parent_message_id),80); return out(200,{data:[{message_id:'x',is_sent:true}]})}
 if(p==='/helix/moderation/bans'){const r=P.get('broadcaster_id'); if(r!=='2000') return out(403,{message:'The user is not a moderator.'});
  if(q.method==='DELETE') return out(204); const d=JSON.parse(b).data, w=find(d.user_id); if(!w) return out(400,{message:'The user specified in the user_id field was not found.'});
  all(byRoom[2000],`@${d.duration?`ban-duration=${d.duration};`:''}room-id=2000;target-user-id=${w.id};tmi-sent-ts=${Date.now()} :tmi.twitch.tv CLEARCHAT #${byRoom[2000]} :${w.login}`); return out(200,{data:[{user_id:w.id}]})}
 if(p==='/helix/moderation/chat'&&q.method==='DELETE'){const id=P.get('message_id'); if(!id){console.log('!!! CHAT WIPE'); return out(204)} const m=msgs.get(id); if(!m) return out(404,{message:'No such message'}); all(m.room,`@login=${m.u.login};room-id=;target-msg-id=${id};tmi-sent-ts=${Date.now()} :tmi.twitch.tv CLEARMSG #${m.room} :${m.text}`); return out(204)}
 if(events.answer(p,P,b,out)) return;
 out(404,{message:'unknown '+p})})}).on('upgrade',events.upgrade).listen(+process.env.API_PORT);
console.log('ready');
