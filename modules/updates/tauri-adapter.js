import { EventEmitter } from 'node:events';

// Keep the launcher's existing status UI, hourly scheduler and busy checks.
// The only outbound commands are check and install. Rust owns the verified file.
export class TauriAdapter extends EventEmitter {
  constructor(send) { super(); this.send = send; }
  async checkForUpdates() {
    if (this.pending) return this.pending;
    this.emit('checking-for-update');
    this.pending = new Promise((resolve,reject)=>{ this.finish = resolve; this.reject = reject; });
    const result = this.pending;
    this.timer = setTimeout(()=>this.receive({type:'failed',message:'Update timed out'}), 11*60*1000);
    this.timer.unref();
    try { this.send('check'); } catch(error) { this.receive({type:'failed',message:error.message}); }
    return result;
  }
  receive(event) {
    if (event.type === 'failed' && this.installing) {
      this.installing = false;
      this.emit('error',new Error(event.message));
      return;
    }
    if (!this.pending) return;
    switch(event.type) {
      case 'available': this.emit('update-available',event); return;
      case 'progress': this.emit('download-progress',event); return;
      case 'ready': this.verified = true; this.emit('update-downloaded',event); break;
      case 'current': this.emit('update-not-available'); break;
      case 'failed': this.reject(new Error(event.message)); break;
      default: return;
    }
    clearTimeout(this.timer);
    this.finish();
    this.pending = null;
  }
  quitAndInstall() {
    if(!this.verified || this.installing)throw Error('No verified update ready');
    this.send('install');
    this.verified=false;
    this.installing=true;
  }
}
