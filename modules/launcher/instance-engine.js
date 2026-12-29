import path from 'node:path';
import fs from 'node:fs/promises';

// EML 2.7.4 resolves slugs relative to OS appData, not process.cwd().
// Override before Java, downloads and arguments are constructed.
export function instanceEngine(Launcher, folder) {
  if (!path.isAbsolute(folder) || typeof Launcher.prototype.setRoot !== 'function')
    throw Error('Unsupported engine or invalid profile directory.');
  return class InstanceEngine extends Launcher {
    setRoot() { return folder; }
    constructor(config) {
      super(config);
      if (this.config.root !== folder) throw Error('Wrong Minecraft game directory. Launch cancelled.');
    }
  };
}
export async function installGameFiles(eml, profile, folder, progress) {
  const Engine=instanceEngine(eml.Launcher,folder);
  class Installer extends Engine {
    async run() { this.prepared=true; } // Stop before starting the game.
  }
  const engine=new Installer({
    root:profile.instanceName,storage:'isolated',cleaning:{enabled:false},
    account:new eml.CrackAuth().auth('CryonSetup'),
    minecraft:{version:profile.version,loader:{loader:profile.loader,version:profile.loaderVersion||profile.version}},
    java:{install:'auto',args:[]},memory:{min:profile.ramMin,max:profile.ramMax},
    window:{width:1280,height:720,fullscreen:false}
  });
  for(const [event,label] of Object.entries({launch_compute_download:'Checking game files',launch_download:'Downloading game files',launch_install_loader:'Installing loader',launch_check_java:'Checking Java'})){
    engine.on(event,()=>progress(label));
  }
  let last=0;
  engine.on('download_progress',info=>{
    if(Date.now()-last<300)return;
    last=Date.now();
    const total=Number(info.total?.size), count=Number(info.downloaded?.size);
    if(total>0&&Number.isFinite(count))progress('Downloading '+(info.type||'files')+' · '+Math.min(100,Math.round(100*count/total))+'%');
  });
  await engine.launch();
  if(!engine.prepared)throw Error('Game setup did not finish.');
  const stem=path.join(folder,'versions',profile.version,profile.version);
  if(!(await fs.stat(stem+'.jar')).size || JSON.parse(await fs.readFile(stem+'.json','utf8')).id!==profile.version)throw Error('Minecraft version metadata or game JAR missing.');
  await fs.writeFile(path.join(folder,'.cryon-installed.json'),JSON.stringify({id:profile.id,version:profile.version,loader:profile.loader,loaderVersion:profile.loaderVersion}));
}
