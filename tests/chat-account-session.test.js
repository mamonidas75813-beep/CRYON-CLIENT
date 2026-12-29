import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chatAccountKey,loadAccountChat} from '../modules/chat/account-session.js';
const fakeStore=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
const a={id:'offline-player',type:'offline',username:'Player'};
const b={id:'microsoft-guid',type:'microsoft',username:'Player'};
test('automatic chat identity uses active account, stable across restart, and separate accounts even with same name',async()=>{
 const storage=fakeStore();let calls=0;const make=async name=>({name,id:String(++calls),privateKey:{},publicKey:'example'});
 assert.equal(chatAccountKey(null),null);
 const first=await loadAccountChat(a,storage,make);first.data.messages.push({payload:{id:'pending'},status:'pending'});storage.setItem(first.key,JSON.stringify(first.data));
 const other=await loadAccountChat(b,storage,make);assert.notEqual(first.key,other.key);assert.equal(other.data.messages.length,0);assert.notEqual(first.data.identity.id,other.data.identity.id);
 const back=await loadAccountChat({...a,username:'PLAYER'},storage,make);assert.equal(back.data.identity.id,first.data.identity.id);assert.equal(back.data.identity.name,'PLAYER');assert.equal(back.data.messages.length,1);assert.equal(calls,2);
});
test('legacy manual identity is preserved, not silently assigned to another Minecraft account',async()=>{
 const storage=fakeStore();storage.setItem('cryon-p2p-v1','old manual record');
 await loadAccountChat(a,storage,async name=>({name,id:'new'}));
 assert.equal(storage.getItem('cryon-p2p-v1'),'old manual record');
});
test('invalid account or unreadable storage does not silently replace prior content',async()=>{
 const storage=fakeStore();const key=chatAccountKey(a);storage.setItem(key,'broken');
 await assert.rejects(loadAccountChat(a,storage));assert.equal(storage.getItem(key),'broken');
 await assert.rejects(loadAccountChat(null,storage),/Select a Minecraft account/);
});
test('account events connect chat, old connections close, manual registration removed; partner diagnostics moved to Settings',async()=>{
 const [app,chat,html]=await Promise.all(['src/renderer/app.js','src/renderer/chat.js','src/renderer/index.html'].map(f=>readFile(f,'utf8')));
 assert.match(app,/chatController\.setAccount\(account\)/);
 assert.match(chat,/session\?\.dispose\(\)/);assert.match(chat,/events\.abort\(\)/);assert.match(chat,/if\(disposed\)return/);assert.match(chat,/if\(p.scope==='private'\)flush\(p.to\)/);
 assert.doesNotMatch(html,/id="chat-register-name"|id="chat-register-form"/);
 const partners=html.slice(html.indexOf('id="page-partners"'),html.indexOf('class="legacy-profile-controls"'));
 assert.doesNotMatch(partners,/partner-manager-bar|partner-config-error|partner-launch-profile|partner-manage-feed|partner-directory-count/);
 assert.match(html.slice(html.indexOf('id="page-settings"')),/id="partner-config-error"/);
 assert.match(app,/const preferredId = state\.settings\?\.activeProfileId/);
});
