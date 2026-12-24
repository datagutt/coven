// The pretend Twitch's mod tools. The user moderates `modded` and owns `coventester`. OLD_LOGIN=1
// makes the first login lack the permissions they need, as one from before Coven asked for them.
// A whisper is refused as Twitch does when its text begins with `phone`, `settings`, `suspended`,
// `gone`, `busy` or `rude`.
// A message can be pinned, and /try/pin?text=... has another moderator pin what ada says; ODD='5001:restricted
// 5000:active_monitoring' starts with suspicious users, whose messages come as Twitch tells moderators of them.
// BLOCKED='5003 5004' starts with those users blocked.
import crypto from 'crypto';
const NO_WHISPER={phone:[401,'The sender must have a verified phone number.'],settings:[403,"The recipient's settings prevent this sender from whispering them."],suspended:[403,'Suspended users may not send whispers.'],gone:[404,'The user specified in to_user_id was not found.'],busy:[429,'Too Many Requests'],rude:[400,'The message was blocked by our spam filter.']};
export const OLD='user:write:chat user:read:moderated_channels moderator:manage:banned_users moderator:manage:chat_messages moderator:read:followers'.split(' ');
const blocked=new Set((process.env.BLOCKED||'').split(' ').filter(Boolean));
export const pins={}, odd=Object.fromEntries((process.env.ODD||'').split(' ').filter(Boolean).map(x=>x.split(':')));
export const pin=(room,id,m,by,seconds)=>pins[room]={broadcaster_id:room,message_id:id,sender_user_id:m.u.id,sender_user_login:m.u.login,sender_user_name:m.u.display_name,pinned_by_user_id:by.id,pinned_by_user_login:by.login,pinned_by_user_name:by.display_name,message:{text:m.text,fragments:[]},starts_at:new Date().toISOString(),ends_at:seconds?new Date(Date.now()+seconds*1000).toISOString():null};
export const oddly=(room,u,status,more={})=>({broadcaster_user_id:room,broadcaster_user_login:'modded',broadcaster_user_name:'modded',user_id:u.id,user_login:u.login,user_name:u.display_name,low_trust_status:status,...more});
const modes={}, shield={}, terms={}, polls={}, predictions={}, raids={}, shouted={};
const mode=r=>modes[r]??={slow_mode:false,slow_mode_wait_time:null,follower_mode:false,follower_mode_duration:null,subscriber_mode:false,emote_mode:false,unique_chat_mode:false};
const term=t=>({id:crypto.randomUUID(),text:t,created_at:new Date().toISOString(),expires_at:null});
const pleas=['ada','cleo','ghost'].map((n,i)=>({id:'plea-'+n,moderator_id:null,user_id:n==='ghost'?'7777':String(5000+i*2),user_login:n,user_name:n[0].toUpperCase()+n.slice(1),text:['I was having a bad day and I am sorry about what I wrote. I have read the rules now and it will not happen again, so please let me back in.','unban pls','My brother did it'][i],status:'pending',created_at:`2026-12-${20+i}T10:00:00Z`,resolution_text:null}));
const page=(all,P)=>{const n=+P.get('first')||20, at=+P.get('after')||0; return {data:all.slice(at,at+n),pagination:at+n<all.length?{cursor:String(at+n)}:{}}};
// Answers [status, body], or nothing when the request isn't for one of these.
export function answer(p,method,P,b,{all,find,say,me,granted,msgs,tell}){
 const room=P.get('broadcaster_id')||P.get('from_broadcaster_id')||b.broadcaster_id||b.user_id, key=method+' '+p.replace('/helix/','');
 const chat={2000:'modded',1000:'coventester'}[room];
 const T={ // scope, who may, what happens
  'GET chat/settings':[null,'mod',()=>[200,{data:[mode(room)]}]],
  'PATCH chat/settings':['moderator:manage:chat_settings','mod',()=>{const m=mode(room);
   if('slow_mode_wait_time' in b&&(b.slow_mode_wait_time<3||b.slow_mode_wait_time>120)) return [400,{message:'slow_mode_wait_time is out of range'}];
   Object.assign(m,b); if(!m.slow_mode) m.slow_mode_wait_time=null; if(!m.follower_mode) m.follower_mode_duration=null; return [200,{data:[m]}]}],
  'GET moderation/shield_mode':['moderator:manage:shield_mode','mod',()=>[200,{data:[{is_active:!!shield[room]}]}]],
  'PUT moderation/shield_mode':['moderator:manage:shield_mode','mod',()=>{shield[room]=b.is_active; return [200,{data:[{is_active:b.is_active}]}]}],
  'POST chat/announcements':['moderator:manage:announcements','mod',()=>{if(b.message.includes('dropme')) return [400,{message:'The message failed review.'}];
   all(chat,`@badges=;color=#ff8552;display-name=${me.display_name};emotes=;id=${crypto.randomUUID()};login=${me.login};msg-id=announcement;msg-param-color=${(b.color||'primary').toUpperCase()};room-id=${room};system-msg=;tmi-sent-ts=${Date.now()};user-id=${me.id} :tmi.twitch.tv USERNOTICE #${chat} :${b.message}`); return [204]}],
  'POST chat/shoutouts':['moderator:manage:shoutouts','mod',()=>{if(shouted[room]) return [429,{message:'cooldown'}]; shouted[room]=1; return [204]}],
  'POST moderation/warnings':['moderator:manage:warnings','mod',()=>[200,{data:[b.data]}]],
  'GET moderation/unban_requests':['moderator:manage:unban_requests','mod',()=>[200,page(pleas.filter(x=>x.status===P.get('status')),P)]],
  'PATCH moderation/unban_requests':['moderator:manage:unban_requests','mod',()=>{const x=pleas.find(x=>x.id===P.get('unban_request_id')); if(!x||x.status!=='pending') return [404,{message:'The unban request was not found.'}]; x.status=P.get('status'); return [200,{data:[x]}]}],
  'GET moderation/blocked_terms':['moderator:manage:blocked_terms','mod',()=>[200,page(terms[room]??=Array.from({length:70},(_,i)=>term(`bad phrase ${70-i}`)),P)]],
  'POST moderation/blocked_terms':['moderator:manage:blocked_terms','mod',()=>{const t=term(b.text); (terms[room]??=[]).unshift(t); return [200,{data:[t]}]}],
  'DELETE moderation/blocked_terms':['moderator:manage:blocked_terms','mod',()=>{terms[room]=(terms[room]??[]).filter(t=>t.id!==P.get('id')); return [204]}],
  'POST raids':['channel:manage:raids','own',()=>{if(raids[room]) return [409,{message:'The broadcaster is already in the process of raiding another channel.'}]; raids[room]=1; return [200,{data:[{created_at:new Date().toISOString(),is_mature:false}]}]}],
  'DELETE raids':['channel:manage:raids','own',()=>{if(!raids[room]) return [404,{message:'The broadcaster doesn\'t have a pending raid to cancel.'}]; delete raids[room]; return [204]}],
  'POST channels/commercial':['channel:edit:commercial','own',()=>[200,{data:[{length:b.length,message:'',retry_after:480}]}]],
  'GET moderation/moderators':['channel:manage:moderators','own',()=>[200,{data:[{user_id:'5000',user_login:'ada',user_name:'Ada'},{user_id:'5002',user_login:'cleo',user_name:'Cleo'}],pagination:{}}]],
  'GET channels/vips':['channel:manage:vips','own',()=>[200,{data:[],pagination:{}}]],
  'GET users/blocks':['user:read:blocked_users','me',()=>[200,page([...blocked].map(id=>({user_id:id,user_login:find(id)?.login??id,display_name:find(id)?.display_name??id})),P)]],
  'PUT users/blocks':['user:manage:blocked_users','me',()=>{blocked.add(P.get('target_user_id')); return [204]}],
  'DELETE users/blocks':['user:manage:blocked_users','me',()=>{blocked.delete(P.get('target_user_id')); return [204]}],
  'POST whispers':['user:manage:whispers','me',()=>{const no=NO_WHISPER[b.message.split(' ')[0]]; if(P.get('to_user_id')===P.get('from_user_id')) return [400,{message:'A user cannot whisper to themself.'}]; return no?[no[0],{message:no[1]}]:[204]}],
  'PUT chat/color':['user:manage:chat_color','me',()=>P.get('color').startsWith('#')?[400,{message:'The color in the color query parameter is not valid. Only Turbo and Prime users can use hex.'}]:[204]],
  'POST streams/markers':['channel:manage:broadcast','own',()=>[200,{data:[{id:'m1',created_at:new Date().toISOString(),description:b.description||'',position_seconds:3725}]}]],
  'POST moderation/moderators':['channel:manage:moderators','own',()=>[204]], 'DELETE moderation/moderators':['channel:manage:moderators','own',()=>[204]],
  'POST channels/vips':['channel:manage:vips','own',()=>[204]], 'DELETE channels/vips':['channel:manage:vips','own',()=>[422,{message:'The user is not a VIP in the broadcaster\'s channel.'}]],
  'GET chat/pins':['moderator:manage:chat_messages','mod',()=>{const x=pins[room]; if(x?.ends_at&&Date.parse(x.ends_at)<Date.now()) delete pins[room]; return [200,{data:pins[room]?[x]:[]}]}],
  'PUT chat/pins':['moderator:manage:chat_messages','mod',()=>{const id=P.get('message_id'), m=msgs.get(id); if(!m) return [404,{message:'The message was not found.'}]; if(pins[room]?.message_id===id) return [409,{message:'The message is already pinned.'}]; pin(room,id,m,me,+P.get('duration_seconds')); return [204]}],
  'PATCH chat/pins':['moderator:manage:chat_messages','mod',()=>{if(pins[room]?.message_id!==P.get('message_id')) return [404,{message:'The message is not pinned.'}]; const s=+P.get('duration_seconds'); pins[room].ends_at=s?new Date(Date.now()+s*1000).toISOString():null; return [204]}],
  'DELETE chat/pins':['moderator:manage:chat_messages','mod',()=>{if(pins[room]?.message_id!==P.get('message_id')) return [404,{message:'The message is not pinned.'}]; delete pins[room]; return [204]}],
  'POST moderation/suspicious_users':['moderator:manage:suspicious_users','mod',()=>{odd[b.user_id]=b.status.toLowerCase(); tell('channel.suspicious_user.update',{...oddly(room,find(b.user_id),odd[b.user_id]),moderator_user_id:me.id,moderator_user_login:me.login,moderator_user_name:me.display_name}); return [200,{data:[{user_id:b.user_id,status:b.status}]}]}],
  'DELETE moderation/suspicious_users':['moderator:manage:suspicious_users','mod',()=>{const id=P.get('user_id'); delete odd[id]; tell('channel.suspicious_user.update',{...oddly(room,find(id),'none'),moderator_user_id:me.id,moderator_user_login:me.login,moderator_user_name:me.display_name}); return [200,{data:[]}]}],
  'GET chat/chatters':['moderator:read:chatters','mod',()=>[200,{data:[],pagination:{},total:1234}]],
  'POST clips':['clips:edit','me',()=>room==='2000'?[202,{data:[{id:'MadeUpClip',edit_url:'https://clips.twitch.tv/MadeUpClip/edit'}]}]:[404,{message:'Clipping is not possible for an offline channel.'}]],
  'GET polls':['channel:manage:polls','own',()=>{const x=polls[room]; if(x?.status==='ACTIVE') x.choices.forEach((c,i)=>c.votes+=2-i%2); return [200,{data:x?[x]:[],pagination:{}}]}],
  'POST polls':['channel:manage:polls','own',()=>{if(polls[room]?.status==='ACTIVE') return [400,{message:'A poll is already running.'}]; polls[room]={id:'poll-'+Date.now(),title:b.title,choices:b.choices.map((c,i)=>({id:'c'+i,title:c.title,votes:0,channel_points_votes:0})),status:'ACTIVE',duration:b.duration}; return [200,{data:[polls[room]]}]}],
  'PATCH polls':['channel:manage:polls','own',()=>{polls[room].status=b.status; return [200,{data:[polls[room]]}]}],
  'GET predictions':['channel:manage:predictions','own',()=>{const x=predictions[room]; if(x?.status==='ACTIVE') x.outcomes.forEach((c,i)=>{c.users+=1; c.channel_points+=250*(i+1)}); return [200,{data:x?[x]:[],pagination:{}}]}],
  'POST predictions':['channel:manage:predictions','own',()=>{predictions[room]={id:'pred-'+Date.now(),winning_outcome_id:null,title:b.title,outcomes:b.outcomes.map((c,i)=>({id:'o'+i,title:c.title,users:0,channel_points:0,top_predictors:null,color:'BLUE'})),status:'ACTIVE',prediction_window:b.prediction_window}; return [200,{data:[predictions[room]]}]}],
  'PATCH predictions':['channel:manage:predictions','own',()=>{const x=predictions[room]; if(b.status==='RESOLVED'&&!b.winning_outcome_id) return [400,{message:'winning_outcome_id is required'}]; x.status=b.status; x.winning_outcome_id=b.winning_outcome_id||null; return [200,{data:[x]}]}],
 }[key];
 if(key==='DELETE moderation/chat'&&!P.get('message_id')){all(chat,`@room-id=${room};tmi-sent-ts=${Date.now()} :tmi.twitch.tv CLEARCHAT #${chat}`); console.log('!!! CHAT WIPE'); return [204]}
 if(!T) return;
 const [scope,who,go]=T;
 if(scope&&!granted.includes(scope)) return [401,{error:'Unauthorized',status:401,message:`Missing scope: ${scope}`}];
 if(who!=='me'&&(who==='own'?room!==me.id:!chat)) return [who==='own'?401:403,{message:'The ID in broadcaster_id must match the user ID in the access token.'}];
 return go();
}
