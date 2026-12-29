// WebRTC DTLS protects the connection. Signed pairing codes bind the peer's
// persistent public key to the exact SDP (including its DTLS fingerprint).
const enc=new TextEncoder();
const bytesTo64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export const CHANNELS=['General','Announcements','Support','Media','Off-Topic'];
export const MAX_TEXT=1500;
export const validName=s=>typeof s==='string'&&/^[\p{L}\p{N}_ .-]{2,24}$/u.test(s.trim());
export const validText=s=>typeof s==='string'&&s.trim().length>0&&s.length<=MAX_TEXT;
export async function peerId(publicKey){const digest=await crypto.subtle.digest('SHA-256',from64(publicKey));return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
export async function newIdentity(name){
 if(!validName(name))throw Error('Use 2–24 letters, numbers or spaces.');
 const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const publicKey=bytesTo64(await crypto.subtle.exportKey('spki',keys.publicKey));
 return {name:name.trim(),id:await peerId(publicKey),publicKey,privateKey:await crypto.subtle.exportKey('jwk',keys.privateKey)};
}
export async function sign(identity,payload){
 const key=await crypto.subtle.importKey('jwk',identity.privateKey,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const data=JSON.stringify(payload);
 return {payload,publicKey:identity.publicKey,signature:bytesTo64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(data)))};
}
export async function verify(envelope){
 if(!envelope||typeof envelope.publicKey!=='string'||envelope.publicKey.length>300||typeof envelope.signature!=='string'||envelope.signature.length>150||!envelope.payload)return false;
 try{const key=await crypto.subtle.importKey('spki',from64(envelope.publicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 return await peerId(envelope.publicKey)===envelope.payload.from&&await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,from64(envelope.signature),enc.encode(JSON.stringify(envelope.payload)));}catch{return false;}
}
export async function makePairCode(identity,description,session){
 const payload={v:1,from:identity.id,name:identity.name,type:description.type,sdp:description.sdp,session,at:Date.now()};
 const envelope=await sign(identity,payload);
 const bytes=enc.encode(JSON.stringify(envelope));
 // SDP can be large: chunk encoding avoids a spread argument overflow.
 let raw='';for(let i=0;i<bytes.length;i+=4096)raw+=String.fromCharCode(...bytes.subarray(i,i+4096));
 return 'CRYON1:'+btoa(raw);
}
export async function readPairCode(code){
 if(typeof code!=='string'||!code.startsWith('CRYON1:')||code.length>160000)throw Error('Invalid pairing code.');
 let obj;try{obj=JSON.parse(new TextDecoder().decode(from64(code.slice(7))));}catch{throw Error('Invalid pairing code.');}
 const p=obj?.payload;
 if(!p||p.v!==1||!['offer','answer'].includes(p.type)||!validName(p.name)||typeof p.session!=='string'||p.session.length>64||typeof p.sdp!=='string'||p.sdp.length>100000||!Number.isFinite(p.at)||Math.abs(Date.now()-p.at)>30*60*1000||!await verify(obj))throw Error('Invalid or expired connection code.');
 return p;
}
export function validMessage(p){return p&&p.v===1&&p.type==='message'&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/i.test(p.id)&&typeof p.from==='string'&&/^[a-f0-9]{64}$/.test(p.from)&&validName(p.name)&&validText(p.text)&&Number.isFinite(p.at)&&((p.scope==='public'&&CHANNELS.includes(p.room)&&p.to==='')||(p.scope==='private'&&typeof p.to==='string'&&/^[a-f0-9]{64}$/.test(p.to)));}
