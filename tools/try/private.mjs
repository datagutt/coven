// The pretend Twitch's private API, and the login of its TV app. As the real one, it says no in an
// answer that looks fine, never renews a token, and doesn't say how long one lasts.
//
// /tv/say?how=... makes it act up: `integrity` (as when only Twitch's own apps may), `changed` (a
// field is gone), `down` (503), `silent` (no answer), `busy` (429), `expired` (the token is no
// longer taken), `stranger` (the next login is somebody else's), `terms` (not accepted), `half`
// (no comments) and `fine`. /tv/predict?room=other starts a prediction, and /tv/lock ends betting.
const TV='ue6666qo983tsx6so1t0vnawi233wa'; let how='fine', polls=0, serial=0, points=12345; const good=new Set(), comments={}, done=new Set(), running={};
const ago=h=>new Date(Date.now()-h*3600e3).toISOString();
const text=(...a)=>({localizedStringFragments:a.map(x=>({token:x.login?{__typename:'User',login:x.login,displayName:x.display_name}:{__typename:'ModActionsLocalizedTextToken',text:x}}))});
const no=(message,code)=>[200,{errors:[{message,extensions:{code}}],data:null}];
function gql(b,users){
 const v=b.variables||{}, q=b.query||'';
 const seen={2000:'modded',3000:'other',1000:'coventester'}[v.room], mod=seen==='modded'||seen==='coventester';
 if(how==='integrity') return no('failed integrity check','IntegrityCheckFailed');
 if(how==='changed') return [200,{errors:[{message:'Cannot query field "x" on type "Query".'}]}];
 if(q.includes('currentUser')){const u=how==='stranger'?users.ada:users.me; if(how==='stranger') how='fine'; return [200,{data:{currentUser:{id:u.id,login:u.login,displayName:u.display_name}}}]}
 if(q.includes('viewerCardModLogs')){
  if(!mod) return [200,{data:{viewerCardModLogs:{targetedActions:{code:'FORBIDDEN'},comments:{code:'FORBIDDEN'}}}}];
  const c=comments[v.user]??=v.user==='5000'?[{id:'c0',text:'Was asked twice to stop posting links. Polite about it, so go easy.',timestamp:ago(500),author:{login:'freja',displayName:'Freja'}}]:[];
  const deeds=v.user==='5001'?[]:[['TIMEOUT',30,'Timed out for 10m by '],['WARN',200,'Warned for "links" by '],['UNBAN',900,'Unbanned by '],['BAN',1000,'Banned by ']].map(([type,h,t])=>({node:{timestamp:ago(h),type,localizedLabel:{fallbackString:null,...text(t,users.freja)}}}));
  return [200,{data:{viewerCardModLogs:{targetedActions:{edges:deeds},comments:how==='half'?{code:'FORBIDDEN'}:{edges:c.map(node=>({node}))}}}}]}
 if(q.includes('createModeratorComment')){const c={id:'c'+ ++serial,text:v.text,timestamp:ago(0),author:{login:users.me.login,displayName:users.me.display_name}}; (comments[v.user]??=[]).unshift(c); return [200,{data:{createModeratorComment:{comment:{id:c.id}}}}]}
 if(q.includes('moderationActionLogs')) return [200,{data:{channel:{moderationActionLogs:mod?{edges:Array.from({length:14},(_,i)=>{const w=users[['ada','cleo','erik'][i%3]]; return {node:{createdAt:ago(i*7),title:text(w),content:text(i%4?'Timed out for 10m by @':'Banned by @',users.freja),contentBody:i%4?null:text('Kept posting the same link after a warning')}}})}:{code:'FORBIDDEN'}}}}];
 if(q.includes('PredictionEvents')){const e=running[v.room]; if(e?.status==='ACTIVE') e.outcomes.forEach((o,i)=>{o.totalUsers+=1; o.totalPoints+=1250*(i+1)});
  return [200,{data:{channel:{self:{communityPoints:{balance:points}},activePredictionEvents:e?.status==='ACTIVE'?[e]:[],lockedPredictionEvents:e?.status==='LOCKED'?[e]:[]}}}]}
 if(b.operationName==='MakePrediction'){const i=v.input, [room,e]=Object.entries(running).find(([,e])=>e.id===i.eventID)||[];
  const say=code=>[200,{data:{makePrediction:{error:code?{code}:null}}}];
  if(how==='terms') return say('MUST_ACCEPT_TOS'); if(!e) return say('NOT_FOUND'); if(room!=='3000') return say('EVENT_MANAGER'); if(e.status!=='ACTIVE') return say('EVENT_NOT_ACTIVE');
  if(done.has(i.transactionID)) return say('DUPLICATE_TRANSACTION'); if(i.points>points) return say('NOT_ENOUGH_POINTS');
  done.add(i.transactionID); points-=i.points; const old=e.self.prediction; e.self.prediction={points:i.points+(old?.points||0),outcome:{id:i.outcomeID}}; return say()}
 return no('unknown')}
// True when the request was for this.
export function tv(p,q,P,f,b,out,users){
 if(p==='/tv/say'){how=P.get('how'); if(how==='expired'){good.clear(); how='fine'} out(200,{}); return true}
 if(p==='/tv/predict'){const r={modded:2000,other:3000}[P.get('room')]; running[r]={id:'ev'+ ++serial,title:'Does the next run beat the record?',status:'ACTIVE',outcomes:['Yes','No, and it will not be close'].map((title,i)=>({id:`o${serial}-${i}`,title,totalUsers:3,totalPoints:4000})),winningOutcome:null,self:{prediction:null}}; out(200,{}); return true}
 if(p==='/tv/lock'){for(const e of Object.values(running)) e.status='LOCKED'; out(200,{}); return true}
 if(p.startsWith('/oauth2/')&&f.get('client_id')===TV){
  if(p==='/oauth2/device'){polls=0; out(200,{device_code:'tv'+Date.now(),user_code:'TVTVABCD',verification_uri:'https://www.twitch.tv/activate?device-code=TVTVABCD',expires_in:1800,interval:2})}
  else if(p==='/oauth2/revoke'){console.log('tv revoke',good.delete(f.get('token'))); out(200)}
  else if(f.get('grant_type')==='refresh_token') out(400,{status:400,message:'missing client secret'});
  else if(++polls<3) out(400,{status:400,message:'authorization_pending'});
  else {const t='tvsecret'+ ++serial; good.add(t); out(200,{access_token:t,refresh_token:'tvrefresh'+serial,scope:[''],token_type:'bearer'})}
  return true}
 if(p!=='/gql') return false;
 const a=q.headers;
 if(how==='silent') return true;
 if(how==='down') out(503); else if(how==='busy') out(429,{});
 else if(a['client-id']!==TV||!good.has((a.authorization||'').replace('OAuth ',''))) out(401,{error:'Unauthorized',status:401,message:'The "Authorization" token is invalid.'});
 else out(...gql(JSON.parse(b),users));
 return true}
