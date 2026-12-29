import test from 'node:test';
import assert from 'node:assert/strict';
import { officialTextureUrl, parseSessionSkin, versionArtworkIndex } from '../modules/cosmetics/player-preview.js';
test('Mojang textures enforce official origin and upgrade HTTP',()=>{
  assert.equal(officialTextureUrl('http://textures.minecraft.net/texture/abc123'),'https://textures.minecraft.net/texture/abc123');
  for(const url of ['https://example.org/texture/abc123','https://textures.minecraft.net.evil.example/texture/abc123','https://textures.minecraft.net:8080/texture/abc123','https://textures.minecraft.net/other/abc123'])assert.equal(officialTextureUrl(url),null);
});
test('session payload uses slim metadata, rejects non-Mojang URL and no skin',()=>{
  const encode=skin=>({properties:[{name:'textures',value:Buffer.from(JSON.stringify({textures:{SKIN:skin}})).toString('base64')}]});
  assert.deepEqual(parseSessionSkin(encode({url:'http://textures.minecraft.net/texture/abc123',metadata:{model:'slim'}})),{url:'https://textures.minecraft.net/texture/abc123',variant:'slim'});
  assert.equal(parseSessionSkin(encode({url:'https://example.org/skin.png'})),null);assert.equal(parseSessionSkin({}),null);
});
test('release artwork uses exact version and trusted Mojang image host only',()=>{
  const entries=[{version:'1.21.11',image:{url:'/v2/images/release.png'}},{version:'1.21.8',image:{url:'/images/hotfix.jpg'}},{version:'bad',image:{url:'https://bad.example/images/fake.png'}},{version:'1.21.1',image:{url:'/unrelated.png'}}];
  const result=versionArtworkIndex({entries});
  assert.equal(result['1.21.11'],'https://launchercontent.mojang.com/v2/images/release.png');
  assert.equal(result['1.21.8'],'https://launchercontent.mojang.com/images/hotfix.jpg');
  assert.equal(result['1.21.1'],undefined);assert.equal(result.bad,undefined);
});
