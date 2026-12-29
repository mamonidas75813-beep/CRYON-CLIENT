import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import {EventEmitter} from 'node:events';
import {instanceEngine,installGameFiles} from '../modules/launcher/instance-engine.js';
import {ownedProfile} from '../modules/launcher/profile-delete.js';
import {hasInstalledProfileVersion} from '../modules/launcher/profile-layout.js';
import {saveProfileIdentity} from '../modules/launcher/first-run.js';
import {normalizeProfile} from '../modules/launcher/profiles.js';
class Launcher extends EventEmitter {
  constructor(c){super();this.config={...c,root:this.setRoot(c)};}
  setRoot(){return 'wrong';}
  async launch(){
    const id=this.config.minecraft.version;
    const dir=path.join(this.config.root,'versions',id);
    await fs.mkdir(dir,{recursive:true});
    await fs.writeFile(path.join(dir,id+'.json'),JSON.stringify({id}));
    await fs.writeFile(path.join(dir,id+'.jar'),'test fixture');
    await this.run();
  }
  run(){throw Error('Unexpected game process');}
}
const profile=normalizeProfile({name:'Fabric One',version:'1.21.1',loader:'fabric',loaderVersion:'0.16.10'});
test('install-only and Play use the same isolated directory and receipt',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-inst-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const folder=path.join(root,'.fabric_one');
 const Engine=instanceEngine(Launcher,folder);
 assert.equal(new Engine({root:'fabric_one'}).config.root,folder);
 await installGameFiles({Launcher,CrackAuth:class{auth(){return {};}}},profile,folder,()=>{});
 assert.equal(await hasInstalledProfileVersion(folder,profile),true);
 assert.equal(await hasInstalledProfileVersion(folder,{...profile,id:'wrong'}),false);
});
test('cleanup refuses foreign folders and mismatched ownership',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-owner-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const settings={profiles:[profile],gameDirectory:root,activeProfileId:profile.id};
 const folder=path.join(root,'.fabric_one');
 await fs.mkdir(path.join(folder,'mods'),{recursive:true});
 await assert.rejects(ownedProfile(settings,profile,root),/ownership/);
 await saveProfileIdentity(settings,profile);
 assert.equal((await ownedProfile(settings,profile,root)).folder,folder);
 await fs.writeFile(path.join(folder,'.cryon-profile.json'),JSON.stringify({...profile,id:'other'}));
 await assert.rejects(ownedProfile(settings,profile,root),/mismatch/);
});
