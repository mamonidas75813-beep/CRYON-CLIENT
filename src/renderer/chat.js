import {CHANNELS,sign,verify,makePairCode,readPairCode,validMessage,validText} from '../../modules/chat/p2p-protocol.js';
import {chatAccountKey,loadAccountChat} from '../../modules/chat/account-session.js';
const el=id=>document.getElementById(id);
const make=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
const short=id=>id?('CRYON-'+id.slice(0,12).toUpperCase()):'—';
const full=id=>id||'';
export function initializeChat(){
 let session=null, generation=0, desired=null, queue=Promise.resolve();
 function setAccount(account){
  const key=chatAccountKey(account), next=key?key+'|'+account.username:'';
  if(next===desired)return;
  desired=next;const token=++generation;
  session?.dispose();session=null;
  el('chat-workspace').hidden=true;el('chat-register').hidden=false;
  el('chat-online-count').textContent='0 connected';
  el('chat-status').textContent=key?'Connecting your Minecraft account…':'Choose an account to start chatting.';
  el('chat-account-state').textContent=key?'Signing in automatically…':'No Minecraft account selected';
  el('chat-account-open').hidden=Boolean(key);
  if(!key)return;
  // Serialise loads so rapid switches cannot replace a generated signing key.
  queue=queue.catch(()=>{}).then(async()=>{
   if(token!==generation)return;
   try{
    const {key:storageKey,data}=await loadAccountChat(account,localStorage);
    if(token!==generation)return;
    session=startAccountSession(storageKey,data);
    el('chat-status').textContent='Signed in as '+account.username+'. Pair with friends to connect.';
   }catch(error){
    if(token!==generation)return;
    desired=null;el('chat-account-state').textContent='Could not open local chat';el('chat-status').textContent=error.message;el('chat-account-open').hidden=false;
   }
  });
 }
 el('chat-account-open').addEventListener('click',()=>document.querySelector('.nav-item[data-page="accounts"]')?.click());
 window.addEventListener('pagehide',()=>{generation++;session?.dispose();session=null;},{once:true});
 return {setAccount};
}
function startAccountSession(KEY,data){
 let disposed=false;
 const events=new AbortController();
 const connections=new Map();let mode='public',room='General',friendId='',pairing=null,busy=false;
 let rx=Promise.resolve();
 function persist(){if(disposed)throw Error('Chat account has changed.');localStorage.setItem(KEY,JSON.stringify(data));}
 function issue(text){if(!disposed)el('chat-status').textContent=text;}
 function showError(e){issue(e?.message||String(e));}
 function online(id){const c=connections.get(id);return c?.channel?.readyState==='open'&&c.pc.connectionState==='connected';}
 function remember(peer){if(data.blocked.includes(peer.from))throw Error('This peer is blocked.');data.friends[peer.from]={id:peer.from,name:peer.name};persist();}
 function write(packet){if(data.messages.some(m=>m.payload.id===packet.payload.id&&m.payload.from===packet.payload.from))return false;const previous=data.messages;let next=[...previous];if(next.length>=600){const idx=next.findIndex(m=>m.status!=='pending');if(idx===-1)throw Error('Message queue is full.');next.splice(idx,1);}next.push(packet);data.messages=next;try{persist();}catch(e){data.messages=previous;throw e;}return true;}
 function sendChannel(channel,obj){if(channel?.readyState!=='open'||channel.bufferedAmount>256000)return false;try{channel.send(JSON.stringify(obj));return true;}catch{return false;}}
 function flush(id){const ch=connections.get(id)?.channel;let sent=0;for(const msg of data.messages){if(sent>=12)break;if(msg.status!=='pending'||msg.payload.from!==data.identity?.id)continue;if(msg.payload.scope==='private'&&msg.payload.to===id&&sendChannel(ch,{kind:'message',envelope:msg.envelope}))sent++;}}
 function broadcast(envelope,except=''){let count=0;for(const [id,c] of connections){if(id!==except&&sendChannel(c.channel,{kind:'message',envelope}))count++;}return count;}
 async function receive(id,channel,raw){
 if(disposed||typeof raw!=='string'||raw.length>12000||data.blocked.includes(id))return;
 let obj;try{obj=JSON.parse(raw);}catch{return;}
 if(obj.kind==='ack'&&typeof obj.id==='string'){
  const m=data.messages.find(m=>m.payload.id===obj.id&&m.payload.from===data.identity.id&&m.payload.to===id&&m.payload.scope==='private');
  if(m&&m.status==='pending'){m.status='delivered';persist();render();}return;
 }
 const p=obj.envelope?.payload;
 if(obj.kind!=='message'||!validMessage(p)||data.blocked.includes(p.from)||p.from===data.identity.id||!await verify(obj.envelope))return;
 if(disposed||p.scope==='private'&&(p.from!==id||p.to!==data.identity.id))return;
 // Signed public messages can be forwarded through connected peers; private messages never are.
 const fresh=write({payload:p,envelope:obj.envelope,status:'received'});
 if(p.scope==='private')sendChannel(channel,{kind:'ack',id:p.id});
 else if(fresh)broadcast(obj.envelope,id);
 if(fresh)render();
 }
 function attach(peer,pc,ch){
  if(disposed||data.blocked.includes(peer.from)){pc.close();return;}
  const old=connections.get(peer.from);if(old&&old.pc!==pc)old.pc.close();
  connections.set(peer.from,{pc,channel:ch});
  ch.onopen=()=>{if(disposed){pc.close();return;}remember(peer);issue(peer.name+' connected securely.');flush(peer.from);render();};
  let windowStart=0,packets=0;ch.onmessage=e=>{const now=Date.now();if(now-windowStart>10000){windowStart=now;packets=0;}if(++packets>80){ch.close();issue('Peer disconnected for excessive messages.');return;}rx=rx.then(()=>receive(peer.from,ch,e.data)).catch(showError);};
  ch.onclose=()=>{if(connections.get(peer.from)?.channel===ch){connections.delete(peer.from);render();}};
  ch.onerror=()=>issue('Connection problem. Pair again if needed.');
  pc.onconnectionstatechange=()=>{if(disposed)return;if(['failed','closed'].includes(pc.connectionState)){if(connections.get(peer.from)?.pc===pc)connections.delete(peer.from);pc.close();}if(pc.connectionState==='connected')flush(peer.from);render();};
  if(ch.readyState==='open'){remember(peer);flush(peer.from);}
  render();
 }
 function closePair(){if(pairing){pairing.pc.close();pairing=null;}}
 function rtc(){return new RTCPeerConnection({iceServers:el('chat-stun').checked?[{urls:'stun:stun.l.google.com:19302'}]:[]});}
 function gather(pc){return new Promise(resolve=>{if(pc.iceGatheringState==='complete')return resolve();let timer;const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);resolve();};const change=()=>{if(pc.iceGatheringState==='complete')done();};pc.addEventListener('icegatheringstatechange',change);timer=setTimeout(done,8000);});}
 async function createInvite(){
  closePair();el('chat-output-code').value='';const pc=rtc(),ch=pc.createDataChannel('cryon-chat',{ordered:true}),session=crypto.randomUUID();
  pairing={pc,ch,session};await pc.setLocalDescription(await pc.createOffer());await gather(pc);
  if(disposed||pairing?.pc!==pc)return;
  if(!pc.localDescription?.sdp?.includes('a=candidate:')){closePair();throw Error('No direct network candidates found. Try public STUN or a different network.');}
  const code=await makePairCode(data.identity,pc.localDescription,session);if(disposed||pairing?.pc!==pc)return;el('chat-output-code').value=code;
  issue('Send the invite code to your friend. Paste their answer here.');
 }
 async function acceptCode(){
  const peer=await readPairCode(el('chat-input-code').value.trim());if(disposed)return;
  if(peer.from===data.identity.id)throw Error('Cannot connect to yourself.');
  if(data.blocked.includes(peer.from))throw Error('This peer is blocked.');
  if(peer.type==='answer'){
   if(!pairing||pairing.session!==peer.session)throw Error('No matching invite. Generate a new one.');
   const {pc,ch}=pairing;await pc.setRemoteDescription({type:'answer',sdp:peer.sdp});if(disposed)return;remember(peer);attach(peer,pc,ch);pairing=null;issue('Connecting to '+peer.name+'…');
  }else{
   closePair();const pc=rtc();pairing={pc,session:peer.session};
   pc.ondatachannel=e=>{if(e.channel.label!=='cryon-chat'){e.channel.close();return;}attach(peer,pc,e.channel);if(pairing?.pc===pc)pairing=null;};
   await pc.setRemoteDescription({type:'offer',sdp:peer.sdp});await pc.setLocalDescription(await pc.createAnswer());await gather(pc);
   if(disposed)return;
   if(!pc.localDescription?.sdp?.includes('a=candidate:')){closePair();throw Error('No direct network candidates found. Try public STUN or a different network.');}
   const code=await makePairCode(data.identity,pc.localDescription,peer.session);if(disposed)return;el('chat-output-code').value=code;
   remember(peer);issue('Send the answer code back to '+peer.name+'.');render();
  }
  el('chat-input-code').value='';
 }
 async function sendMessage(){
  const text=el('chat-text').value.trim();if(!validText(text))throw Error('Enter a message (maximum 1500 characters).');
  if(mode==='private'&&!data.friends[friendId])throw Error('Select a friend.');
  if(mode==='public'&&room==='Announcements')throw Error('Announcements is read-only; there is no central moderator.');
  if(mode==='public'&&![...connections.keys()].some(online))throw Error('Connect a peer before posting publicly.');
  const p={v:1,type:'message',id:crypto.randomUUID(),from:data.identity.id,name:data.identity.name,scope:mode,room:mode==='public'?room:'',to:mode==='private'?friendId:'',text,at:Date.now()};
  const envelope=await sign(data.identity,p);if(disposed)return;
  write({payload:p,envelope,status:p.scope==='private'?'pending':'sent'});
  if(p.scope==='private')flush(p.to);else{if(!broadcast(envelope))issue('No peer received this message.');}
  el('chat-text').value='';render();el('chat-text').focus();
 }
 function render(){
  if(disposed)return;
  const ident=data.identity;el('chat-register').hidden=Boolean(ident);el('chat-workspace').hidden=!ident;if(!ident)return;
  el('chat-name').textContent=ident.name;const avatar=el('chat-name').closest('.chat-profile')?.querySelector('.chat-avatar');if(avatar)avatar.textContent=ident.name.slice(0,2).toUpperCase();el('chat-id').textContent=short(ident.id);el('chat-id').title=full(ident.id);
  const friends=Object.values(data.friends).filter(f=>!data.blocked.includes(f.id));
  const count=friends.filter(f=>online(f.id)).length;
  el('chat-online-count').textContent=count+' connected';el('chat-friend-count').textContent='Friends ('+count+'/'+friends.length+')';
  el('chat-public-tab').classList.toggle('selected',mode==='public');el('chat-private-tab').classList.toggle('selected',mode==='private');
  const list=el('chat-rooms');list.replaceChildren();
  if(mode==='public'){for(const name of CHANNELS){const b=make('button','#  '+name,'chat-room'+(name===room?' selected':''));b.type='button';b.onclick=()=>{room=name;render();};list.append(b);}}
  else if(!friends.length)list.append(make('p','Add a friend to start chatting.','chat-muted'));
  else for(const f of friends){const b=make('button',f.name,'chat-room'+(f.id===friendId?' selected':''));b.onclick=()=>{friendId=f.id;render();};list.append(b);}
  const f=data.friends[friendId];el('chat-room-name').textContent=mode==='public'?'#  '+room:f?.name||'Private Chat';
  el('chat-room-caption').textContent=mode==='public'?(room==='Announcements'?'Read-only channel':'Public messages shared among connected peers'):(f?(online(f.id)?'Connected · encrypted':'Offline · messages stay pending'):'Select a friend');
  const msgs=el('chat-messages');msgs.replaceChildren();
  const visible=data.messages.filter(m=>mode==='public'?m.payload.scope==='public'&&m.payload.room===room:m.payload.scope==='private'&&((m.payload.from===ident.id&&m.payload.to===friendId)||(m.payload.from===friendId&&m.payload.to===ident.id)));
  if(!visible.length)msgs.append(make('div',mode==='public'?'No messages yet. Connect a friend to start the conversation.':'No messages yet.','chat-empty'));
  for(const m of visible.slice(-250)){const p=m.payload,row=make('article',undefined,'chat-message'+(p.from===ident.id?' own':'')),av=make('span',p.name.slice(0,2).toUpperCase(),'chat-avatar'),body=make('div',undefined,'chat-message-body'),header=make('div',undefined,'chat-message-head');header.append(make('strong',p.name),make('time',new Date(p.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})));if(p.from===ident.id)header.append(make('small',m.status==='pending'?'⏳ Pending':m.status==='delivered'?'✓ Delivered':'Sent','chat-delivery'));body.append(header,make('p',p.text));row.append(av,body);msgs.append(row);}
  msgs.scrollTop=msgs.scrollHeight;
  const side=el('chat-friends');side.replaceChildren();if(!friends.length)side.append(make('p','No friends yet. Use + to add one.','chat-muted'));
  for(const friend of friends){const item=make('div',undefined,'chat-friend'),avatar=make('span',friend.name.slice(0,2).toUpperCase(),'chat-avatar'),details=make('button',undefined,'chat-friend-name');details.append(make('strong',friend.name),make('small',online(friend.id)?'● Online':'○ Offline',online(friend.id)?'chat-online':'chat-muted'));details.onclick=()=>{mode='private';friendId=friend.id;render();};const remove=make('button','×','chat-remove');remove.title='Block and remove friend';remove.onclick=()=>{if(!confirm('Block and remove '+friend.name+'?'))return;connections.get(friend.id)?.pc.close();connections.delete(friend.id);delete data.friends[friend.id];data.blocked.push(friend.id);if(friendId===friend.id)friendId='';persist();render();};item.append(avatar,details,remove);side.append(item);}
  const disabled=mode==='private'&&!f||mode==='public'&&room==='Announcements';el('chat-text').disabled=Boolean(disabled);el('chat-send').disabled=Boolean(disabled);
 }
 function handle(fn){return async()=>{if(disposed||busy)return;busy=true;try{await fn();}catch(e){showError(e);}finally{busy=false;}};}
 el('chat-public-tab').onclick=()=>{mode='public';render();};el('chat-private-tab').onclick=()=>{mode='private';render();};
 el('chat-add-friend').onclick=()=>{el('chat-pair-panel').hidden=!el('chat-pair-panel').hidden;};
 el('chat-generate').onclick=handle(createInvite);el('chat-accept').onclick=handle(acceptCode);
 el('chat-copy-code').onclick=handle(async()=>{if(!el('chat-output-code').value)throw Error('Generate a code first.');await navigator.clipboard.writeText(el('chat-output-code').value);issue('Connection code copied.');});
 el('chat-copy-id').onclick=handle(async()=>{await navigator.clipboard.writeText(data.identity.id);issue('Full Cryon ID copied. A pairing code is still required.');});
 el('chat-form').addEventListener('submit',e=>{e.preventDefault();handle(sendMessage)();},{signal:events.signal});
 el('chat-emoji').onclick=()=>{el('chat-emoji-picker').hidden=!el('chat-emoji-picker').hidden;};
 el('chat-emoji-picker').replaceChildren();
 for(const emoji of ['😀','😂','🔥','💚','🎮','👍','👋','⚔️']){const b=make('button',emoji);b.type='button';b.onclick=()=>{el('chat-text').value=(el('chat-text').value+emoji).slice(0,1500);el('chat-emoji-picker').hidden=true;el('chat-text').focus();};el('chat-emoji-picker').append(b);}
 const timer=setInterval(()=>{for(const id of connections.keys())flush(id);},4000);
 render();
 return {dispose(){
  disposed=true;events.abort();clearInterval(timer);closePair();
  for(const {pc} of connections.values())pc.close();connections.clear();
  for(const id of ['chat-text','chat-input-code','chat-output-code'])el(id).value='';
  for(const id of ['chat-rooms','chat-messages','chat-friends','chat-emoji-picker'])el(id).replaceChildren();
  el('chat-pair-panel').hidden=true;el('chat-emoji-picker').hidden=true;
  el('chat-name').textContent='';el('chat-id').textContent='';
 }};
}
