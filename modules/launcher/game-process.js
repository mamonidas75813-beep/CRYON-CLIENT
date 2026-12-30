// A narrowly scoped process adapter for EML's run(javaPath, args) hook.
// Only the Java process spawned for this launch can be stopped.
import { spawn } from 'node:child_process';
export function createManagedLauncher(Launcher, { onStart=()=>{}, onExit=()=>{}, spawnProcess=spawn } = {}) {
  return class ManagedLauncher extends Launcher {
    child = null;
    stopRequested = false;
    stop() {
      if (!this.child || this.child.exitCode !== null || this.child.signalCode !== null || this.stopRequested) return false;
      const accepted = this.child.kill('SIGTERM');
      if (accepted) this.stopRequested = true;
      return accepted;
    }
    async run(javaPath, args) {
      this.launchArgs_ = args;
      return new Promise((resolve, reject) => {
        const child = spawnProcess(javaPath, args, { cwd: this.config.root, detached: true, windowsHide: true, stdio: ['ignore','pipe','pipe'] });
        this.child = child;
        let failed=false;
        const feed = data => this.emit('launch_data', String(data).replace(/\x1b\[[0-9;]*m/g,'').slice(0, 16000));
        child.stdout.on('data', feed); child.stderr.on('data', feed);
        child.once('spawn', () => onStart(child));
        child.once('error', error => { failed=true; this.child=null; reject(error); });
        child.once('close', (code) => {
          this.child=null;
          if(failed)return;
          const exitCode=this.stopRequested?0:(code??-1);
          onExit();
          this.emit('launch_close',exitCode);
          if(exitCode!==0)this.emit('launch_crash',{code:exitCode,date:new Date().toISOString()});
          resolve();
        });
      });
    }
  };
}
export function redactGameArgs(args) {
  return args.map((arg,i)=>['--accessToken','--clientToken','--token','--session','--xuid'].includes(args[i-1])?'[redacted]':arg);
}

// A native confirmation can outlive its Java process. Never transfer a reply
// to another game, even if a new launch has already replaced the old one.
export function createStopHandler(current, confirm, onStopping) {
  let pending = null;
  return function requestStop(startedAt) {
    const game = current();
    const target = game.launcher;
    const child = target?.child;
    if (!startedAt || startedAt !== game.startedAt || !child || target.stopRequested ||
        child.exitCode !== null || child.signalCode !== null) return Promise.resolve(false);
    if (pending) return pending.target === target ? pending.reply : Promise.resolve(false);
    const reply = Promise.resolve().then(async () => {
      if (!await confirm()) return false;
      const latest = current();
      if (latest.launcher !== target || latest.startedAt !== startedAt || target.child !== child ||
          target.stopRequested || child.exitCode !== null || child.signalCode !== null) return false;
      if (!target.stop()) throw new Error('Could not stop Minecraft. Save and quit in the game.');
      onStopping();
      return true;
    }).finally(() => { pending = null; });
    pending = { target, reply };
    return reply;
  };
}
