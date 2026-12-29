/* Generated into a classic script before app.js; API shape matches Electron preload. */
const rootPath='/' + location.pathname.split('/')[1] + '/';
const listeners=new Map();
const source=new EventSource(rootPath+'events');
source.onmessage=event=>{try{const {channel,payload}=JSON.parse(event.data);for(const callback of listeners.get(channel)||[])try{callback({},payload);}catch(e){console.error(e);}}catch(e){console.error('Invalid launcher event',e);}};
const ipcRenderer={
 async invoke(channel,...args){
  const res=await fetch(rootPath+'rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel,args})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Launcher request failed');return data.value;
 },
 on(channel,listener){if(!listeners.has(channel))listeners.set(channel,new Set());listeners.get(channel).add(listener);},
 removeListener(channel,listener){listeners.get(channel)?.delete(listener);}
};
const contextBridge={exposeInMainWorld(name,value){Object.defineProperty(window,name,{value,writable:false,configurable:false});}};
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href]');if(!link)return;
 if(link.protocol==='https:'){event.preventDefault();event.stopImmediatePropagation();ipcRenderer.invoke('tauri:external',link.href).catch(e=>alert(e.message));}
},true);
document.addEventListener('DOMContentLoaded',()=>{
 const button=document.getElementById('microsoft-login');if(button){button.disabled=true;button.textContent='Microsoft sign-in — Electron required';button.title='Not migrated to Tauri yet';}
 const start=document.getElementById('setting-start-on-login');if(start){start.checked=false;start.disabled=true;start.title='Not available in this build';}
});
