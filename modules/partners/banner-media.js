import path from 'node:path';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';

const TYPES = Object.freeze({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'});
export const BANNER_LIMIT = 20 * 1024 * 1024;
export const BANNER_NAME = /^[a-zA-Z0-9_-]{1,100}\.(png|jpe?g|gif|webp|mp4|webm)$/i;
export function bannerType(name) {
  if(typeof name!=='string'||!BANNER_NAME.test(name)) return '';
  return TYPES[path.extname(name).slice(1).toLowerCase()] || '';
}
export function validBannerHeader(name, bytes, size = bytes.length) {
  if(!size||size>BANNER_LIMIT||bytes.length<12) return false;
  switch(bannerType(name)){
    case 'image/png': return bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR'&&bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(16)<=4096&&bytes.readUInt32BE(20)>0&&bytes.readUInt32BE(20)<=4096;
    case 'image/jpeg': return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
    case 'image/gif': return /^GIF8[79]a$/.test(bytes.toString('ascii',0,6))&&bytes.readUInt16LE(6)>0&&bytes.readUInt16LE(6)<=4096&&bytes.readUInt16LE(8)>0&&bytes.readUInt16LE(8)<=4096;
    case 'image/webp': return bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
    case 'video/mp4': return bytes.toString('ascii',4,8)==='ftyp';
    case 'video/webm': return bytes.readUInt32BE(0)===0x1a45dfa3;
    default: return false;
  }
}
export function bannerURL(name) { return bannerType(name) ? 'cryon-partner://media/'+name : ''; }
export function bannerResponse(request, file, size, mime) {
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  const headers={'Content-Type':mime,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  let start=0,end=size-1,status=200;
  const range=request.headers.get('range');
  if(range){
    const invalid=()=>new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size}});
    const match=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(!match||(!match[1]&&!match[2]))return invalid();
    if(!match[1]){const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return invalid();start=Math.max(0,size-suffix);}
    else{start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),size-1):size-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end)return invalid();}
    status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  }
  headers['Content-Length']=String(end-start+1);
  return new Response(request.method==='HEAD'?null:Readable.toWeb(createReadStream(file,{start,end})),{status,headers});
}
