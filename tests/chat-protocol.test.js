import test from 'node:test';import assert from 'node:assert/strict';
import {newIdentity,makePairCode,readPairCode,sign,verify,validMessage} from '../modules/chat/p2p-protocol.js';
test('signed pairing code binds persistent identity to SDP',async()=>{
 const id=await newIdentity('Cryon User');const code=await makePairCode(id,{type:'offer',sdp:'v=0\r\na=fingerprint:sha-256 AA'},crypto.randomUUID());
 const p=await readPairCode(code);assert.equal(p.from,id.id);assert.equal(p.type,'offer');
 const tampered=JSON.parse(atob(code.slice(7)));tampered.payload.sdp='invalid';await assert.rejects(readPairCode('CRYON1:'+btoa(JSON.stringify(tampered))));
});
test('message signatures and recipient validation',async()=>{
 const a=await newIdentity('Alpha User'),b=await newIdentity('Beta User');const p={v:1,type:'message',id:crypto.randomUUID(),from:a.id,name:a.name,scope:'private',room:'',to:b.id,text:'Hello',at:Date.now()};
 assert.equal(validMessage(p),true);const signed=await sign(a,p);assert.equal(await verify(signed),true);signed.payload.text='changed';assert.equal(await verify(signed),false);assert.equal(validMessage({...p,text:'a'.repeat(1501)}),false);
});
