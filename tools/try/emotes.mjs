// A pretend 7TV, BetterTTV, FrankerFaceZ and Kick website on EMOTES_PORT: thousands of made-up emotes
// and their pictures, each with its number on it. EMOTES says how many a channel has on 7TV.
// An emote's id says what its picture is like: still, moving (`m`) or see-through to go on top (`z`),
// and how large. `/slow?ms=N` makes pictures take that long, and `/none?on=1`
// makes there be none. It also says who made an emote, and large pictures are twice as large.
import http from 'http'; import zlib from 'zlib';
const many=+process.env.EMOTES||1500, pad=(n,k)=>String(n).padStart(k,'0');
const heads='pepe cat dog frog owl fox bear duck goose crab rat wolf moon sun star ghost king'.split(' '), tails='Dance Jam Laugh Cry Wave Nod Sleep Run Eat Think Shrug Clap Rage Love Hide Peek Spin'.split(' ');
export const name=(n,mark='')=>heads[n%17]+tails[(n*7+(n/17|0))%17]+mark+(n<289?'':(n/289|0));
// Mostly 32 by 32, some wide or low, one very wide, every tenth on top of others, every third moving.
export const shape=n=>({k:n%10===9?'z':n%3===0?'m':'s', w:n%50===7?256:n%7===3?96:n%11===5?20:32, h:n%11===5?18:32});
export const seven=(n,mark)=>{const {k,w,h}=shape(n); return {id:`01TRYPICTURE${k}${pad(w,3)}${pad(h,3)}${pad(n,5)}`,name:name(n,mark),flags:k==='z'?1:0,data:{flags:k==='z'?256:0,host:{url:'//x',files:[{name:'1x.webp',width:w,height:h}]}}}};
const digits=n=>`${n%3===0?2:1}${pad(28,3)}${pad(28,3)}${pad(n,4)}`;
// 7TV's ids for a channel's set and its streamer. `/switch?id=2000` gives them another set, with fewer emotes.
const switched=new Set(); export const setOf=id=>`01TRYSET${pad(id,16)}`, ownerOf=id=>`01TRYOWNER${pad(id,14)}`;
export const bttv=(n,mark)=>({id:'a'.repeat(13)+digits(n),code:name(n,mark),imageType:'png'});
const ffz=(n,mark)=>({id:+digits(n),name:name(n,mark),width:28,height:28,...(n%3===0?{animated:{1:'x'}}:{})});
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const crcs=times(256,n=>{for(let k=0;k<8;k++) n=n&1?0xedb88320^(n>>>1):n>>>1; return n>>>0});
const crc=b=>{let c=~0>>>0; for(const x of b) c=crcs[(c^x)&255]^(c>>>8); return (~c)>>>0};
const G={0:[7,5,5,5,7],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,1,1,1],8:[7,5,7,5,7],9:[7,5,7,1,7]};
// Colour numbers: 0 clear, 1 the ground, 2 the number, 3 a stripe.
function paint(k,w,h,n,frame){const b=new Uint8Array(w*h), s=Math.max(1,Math.floor(h/14)), t=String(n);
 for(let y=0;y<h;y++) for(let x=0;x<w;x++){const cx=(x-w/2)/(w/2), cy=(y-h/2)/(h/2); b[y*w+x]=k==='z'?(y<h/3&&Math.abs(cx)<.5?1:0):cx**4+cy**4<1?1:0; if(k==='m'&&b[y*w+x]&&((x+frame*w/8)%w)<w/8) b[y*w+x]=3}
 let x0=Math.round((w-t.length*4*s)/2); const y0=k==='z'?2:Math.round((h-5*s)/2);
 for(const c of t){for(let r=0;r<5;r++) for(let q=0;q<3;q++) if(G[c][r]&(4>>q)) for(let i=0;i<s;i++) for(let j=0;j<s;j++){const X=x0+q*s+i,Y=y0+r*s+j; if(X>=0&&X<w&&Y>=0&&Y<h) b[Y*w+X]=2} x0+=4*s} return b}
const hue=n=>{const a=(n*137.5)%360, f=o=>Math.round(140+110*Math.cos((a-o)*Math.PI/180)); return [f(0),f(120),f(240)]};
function png(k,w,h,n){const c=hue(n), px=paint(k,w,h,n,0), raw=Buffer.alloc((w*4+1)*h); for(let y=0;y<h;y++) for(let x=0;x<w;x++){const v=px[y*w+x]; if(v) raw.set(v===1?[...c,255]:v===2?[16,16,16,255]:[255,255,255,255],y*(w*4+1)+1+x*4)}
 const part=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]), l=Buffer.alloc(4), e=Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l,b,e])}; const head=Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h,4); head[8]=8; head[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),part('IHDR',head),part('IDAT',zlib.deflateSync(raw)),part('IEND',Buffer.alloc(0))])}
function gif(k,w,h,n){const c=hue(n), out=[Buffer.from('GIF89a'),Buffer.from([w&255,w>>8,h&255,h>>8,0x81,0,0, 0,0,0, ...c, 16,16,16, 255,255,255]),Buffer.from([0x21,0xff,11,...Buffer.from('NETSCAPE2.0'),3,1,0,0,0])];
 for(let f=0;f<8;f++){out.push(Buffer.from([0x21,0xf9,4,9,8,0,0,0, 0x2c,0,0,0,0,w&255,w>>8,h&255,h>>8,0, 2]));
  // Every colour as itself: a clear before the codes would grow longer than 3 bits.
  const bits=[]; let i=0; for(const v of paint(k,w,h,n,f)){if(i++%2===0) bits.push(4); bits.push(v)} bits.push(5); const b=Buffer.alloc(Math.ceil(bits.length*3/8)); bits.forEach((v,i)=>{const at=i*3; for(let j=0;j<3;j++) if(v>>j&1) b[(at+j)>>3]|=1<<((at+j)&7)});
  for(let i=0;i<b.length;i+=255){const s=b.subarray(i,i+255); out.push(Buffer.from([s.length]),s)} out.push(Buffer.from([0]))} out.push(Buffer.from([0x3b])); return Buffer.concat(out)}
let slow=0, none=0;
if(process.env.EMOTES_PORT) http.createServer((q,s)=>{const u=new URL(q.url,'http://x'), p=u.pathname, json=o=>{console.log(p); s.writeHead(200,{'Content-Type':'application/json'}); s.end(JSON.stringify(o))};
 if(p==='/slow'){slow=+u.searchParams.get('ms'); return json({slow})}
 if(p==='/none'){none=+u.searchParams.get('on'); return json({none})}
 if(p.startsWith('/v3/emotes/')) return json({id:p.slice(11),owner:{display_name:'Zork_the_Maker'}});
 if(p.startsWith('/v1/emote/')) return json({emote:{id:1,owner:{display_name:'Cat Person'}}});
 if(p==='/v3/emote-sets/global') return json({emotes:times(60,n=>seven(n+90000,'G'))});
 if(p==='/switch'){switched.add(u.searchParams.get('id')); return json({})}
 // The user, 1000, has emotes of their own there.
 if(p===`/v3/emote-sets/${setOf('91000')}`) return json({id:setOf('91000'),emotes:times(6,n=>seven(n+95000,'Mine'))});
 if(p.endsWith("/presences")){let b="";q.on("data",d=>b+=d).on("end",()=>{console.log("seen",b);json({})});return}
 if(p.startsWith("/v3/users/")){const id=p.split('/')[4], other=switched.has(id); return json({id,user:{id:ownerOf(id),emote_sets:id==='1000'?[{id:setOf('91000'),flags:4}]:[]},emote_set:{id:other?setOf('8'+id):setOf(id),emotes:times(other?50:many,n=>seven(other?n+4000:n,other?'Xmas':''))}})}
 // Ada is a moderator with FrankerFaceZ's badge, Bertil works on BetterTTV and Cleo on Chatterino.
 if(p==='/v1/badges/ids') return json({badges:[{id:3,title:'FFZ Supporter',color:'#755000'}],users:{3:[5000]}});
 if(p==='/3/cached/badges/twitch') return json([{id:'x',name:'bertil',providerId:'5001',badge:{type:1,description:'BetterTTV Developer',svg:'https://cdn.betterttv.net/badges/developer.svg'}}]);
 if(p==='/gql') return json({data:{badges:[['moderator','1','Moderator',1],['vip','1','VIP',2],['subscriber','3','3-Month Subscriber',3],['subscriber','12','1-Year Subscriber',4],['broadcaster','1','Broadcaster',5]].map(([setID,version,title,n])=>({setID,version,title,imageURL:`https://static-cdn.jtvnw.net/badges/v1/${n}aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/2`}))}});
 if(p==='/badges') return json({badges:[{tooltip:'Chatterino Developer',image2:'https://fourtf.com/chatterino/badges/dev2x.png',users:['5002']}]});
 if(p==='/3/cached/emotes/global') return json(times(60,n=>bttv(n,'BG')));
 if(p.startsWith('/3/cached/users/')) return json({channelEmotes:times(100,n=>bttv(n+100,'B')),sharedEmotes:times(50,n=>({...bttv(n+200,'B'),user:{displayName:'Bertil'}}))});
 if(p==='/v1/set/global') return json({default_sets:[3],sets:{3:{emoticons:times(20,n=>ffz(n,'FG'))}}});
 if(p.startsWith('/v1/room/id/')) return json({room:{mod_urls:{1:`https://cdn.frankerfacez.com/room-badge/mod/id/${p.split('/')[4]}/v/98a226c4/1`},vip_badge:null},sets:{9:{emoticons:times(80,n=>ffz(n+100,'F'))}}});
 if(p.startsWith('/emotes/')&&!p.includes('fullsize')) return json([{id:12,slug:p.slice(8),emotes:times(30,n=>({id:+digits(n+300),name:name(n,'K'),subscribers_only:n>9}))},{id:'Global',name:'Global',emotes:times(64,n=>({id:+digits(n+400),name:name(n,'KG'),subscribers_only:false}))}]);
 const at=/\d+/.exec(p), m=/([smz])(\d{3})(\d{3})(\d{4,5})(\/|$)/.exec(p)||/([12])(\d{3})(\d{3})(\d{4,5})(\/|$)/.exec(p)||(at&&[p,'s','028','028',at[0].slice(-4)]);
 if(!m||none){console.log('?',p); s.writeHead(404); return s.end()}
 const k=p.includes('_static')&&m[1]==='m'?'s':{1:'s',2:'m'}[m[1]]||m[1], by=/(4x(_static)?\.webp|3x\.webp|3\.0|\/4)$/.test(p)?4:2, b=(k==='m'?gif:png)(k,+m[2]*by,+m[3]*by,+m[4]);
 setTimeout(()=>{console.log('picture',m[0]); s.writeHead(200,{'Content-Type':k==='m'?'image/gif':'image/png','Content-Length':b.length}); s.end(b)},slow)}).listen(+process.env.EMOTES_PORT,()=>console.log('ready'));
// The pretend Twitch's: everybody's, those of the streamers the user subscribes to, and followers'.
const own=(n,type,owner,mark)=>({id:`emotesv2_${n%4===0?'m':'s'}028028${pad(n,4)}`,name:name(n,mark),emote_type:type,emote_set_id:'1',owner_id:owner,format:['static'],scale:['1.0','2.0','3.0'],theme_mode:['light','dark']});
export const streamers=times(40,n=>({id:String(8000+n),login:`streamer${n}`,display_name:`Streamer${n}`,created_at:'2016-02-03T10:00:00Z'}));
export const globals=times(180,n=>own(n+2000,'globals','0','T'));
export const theirs=[...globals,...times(1200,n=>own(n+3000,n%9?'subscriptions':'bitstier',String(8000+n%40),'S')),...times(12,n=>own(n+5000,'subscriptions','2000','M'))];
export const followers=room=>times(5,n=>own(n+6000+(+room),'follower',room,'Fo'));
