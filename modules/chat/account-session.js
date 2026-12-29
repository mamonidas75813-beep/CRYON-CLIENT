// Account-local P2P identity. A Minecraft name is display metadata, not proof of
// identity to remote peers. Each installation keeps its own signing key.
import {newIdentity,validName} from './p2p-protocol.js';
export function chatAccountKey(account) {
  if (!account || !['offline','microsoft'].includes(account.type) || typeof account.id!=='string' || !account.id || !validName(account.username)) return null;
  return 'cryon-p2p-v2:'+account.type+':'+encodeURIComponent(account.id);
}
export async function loadAccountChat(account,storage,createIdentity=newIdentity) {
  const key=chatAccountKey(account);
  if(!key)throw Error('Select a Minecraft account first.');
  const saved=storage.getItem(key);
  let data={identity:null,friends:{},messages:[],blocked:[]};
  if(saved){const record=JSON.parse(saved);if(!record||typeof record!=='object'||!record.identity||!Array.isArray(record.messages)||!Array.isArray(record.blocked)||!record.friends||typeof record.friends!=='object')throw Error('Local chat data could not be read. It was not overwritten.');data=record;}
  if(!data.identity)data.identity=await createIdentity(account.username);
  data.identity={...data.identity,name:account.username.trim()};
  storage.setItem(key,JSON.stringify(data));
  return {key,data};
}
