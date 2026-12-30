// Local orthographic textured cuboids, rendered from the player's actual PNG.
const views = new WeakMap();
const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
function paintPlayer(canvas, image, variant, pose) {
  const ctx=canvas.getContext('2d'); const legacy=image.naturalHeight===32; const slim=variant==='slim'&&!legacy;
  const scale=Math.min(canvas.width/26,canvas.height/39)*pose.zoom;
  const cy=Math.cos(pose.yaw),sy=Math.sin(pose.yaw),cp=Math.cos(pose.pitch),sp=Math.sin(pose.pitch);
  const project=([x,y,z])=>{const X=x*cy+z*sy,Z=-x*sy+z*cy,Y=y-16;return [canvas.width/2+X*scale,canvas.height/2+(Y*cp-Z*sp)*scale,Y*sp+Z*cp];};
  const faces=[]; const arm=slim?3:4;
  const speed=pose.walk?Math.sin(pose.time*5)*.43:Math.sin(pose.time*1.8)*.025;
  function box(x,y,z,w,h,d,u,v,overlay,angle=0,mirror=false) {
    function layer(U,V,inflate) {
      const coords=(X,Y,Z)=>{let a=X+x,b=Y+y,c=Z+z;if(angle){const P=b-y,Q=c-(z+d/2);b=y+P*Math.cos(angle)-Q*Math.sin(angle);c=z+d/2+P*Math.sin(angle)+Q*Math.cos(angle);}return project([a,b,c]);};
      const l=-inflate,r=w+inflate,t=-inflate,b=h+inflate,k=-inflate,f=d+inflate;
      // Each face is oriented in texture UV order (top-left, top-right, bottom-left).
      const add=(uv,A,B,C,shade)=>{const [a,b,c]=[A,B,C].map(p=>coords(...p));const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cross>0.001)faces.push({uv,a,b,c,depth:(a[2]+b[2]+c[2])/3,shade,mirror});};
      add([U+d,V+d,w,h],[l,t,f],[r,t,f],[l,b,f],1);
      add([U+d+w,V+d,d,h],[r,t,f],[r,t,k],[r,b,f],.76);
      add([U,V+d,d,h],[l,t,k],[l,t,f],[l,b,k],.83);
      add([U+2*d+w,V+d,w,h],[r,t,k],[l,t,k],[r,b,k],.84);
      add([U+d,V,w,d],[l,t,k],[r,t,k],[l,t,f],1.1);
      add([U+d+w,V,w,d],[l,b,f],[r,b,f],[l,b,k],.65);
    }
    layer(u,v,0); if(overlay)layer(overlay[0],overlay[1],.24);
  }
  box(-4-arm,8,-2,arm,12,4,40,16,legacy?null:[40,32],-speed);
  box(4,8,-2,arm,12,4,legacy?40:32,legacy?16:48,legacy?null:[48,48],speed,legacy);
  box(-4,20,-2,4,12,4,0,16,legacy?null:[0,32],speed);
  box(0,20,-2,4,12,4,legacy?0:16,legacy?16:48,legacy?null:[0,48],-speed,legacy);
  box(-4,8,-2,8,12,4,16,16,legacy?null:[16,32]);
  box(-4,0,-4,8,8,8,0,0,[32,0]);
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {uv:[u,v,w,h],a,b,c,shade,mirror} of faces){ctx.save();ctx.setTransform((b[0]-a[0])/w,(b[1]-a[1])/w,(c[0]-a[0])/h,(c[1]-a[1])/h,a[0],a[1]);if(mirror){ctx.translate(w,0);ctx.scale(-1,1);}ctx.filter='brightness('+shade+')';ctx.drawImage(image,u,v,w,h,0,0,w,h);ctx.restore();}
}
export function drawPlayer(canvas,image,variant='classic') {
  let view=views.get(canvas);
  if(!view){
    view={yaw:-.38,pitch:-.12,zoom:1,walk:false,time:0,image,variant,drag:null,last:0};
    views.set(canvas,view);canvas.tabIndex=0;canvas.title='Drag to rotate • Scroll to zoom • Double-click to reset';
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;view.drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.classList.add('skin-dragging');});
    canvas.addEventListener('pointermove',e=>{if(!view.drag)return;view.yaw+=(e.clientX-view.drag[0])*.013;view.pitch=clamp(view.pitch+(e.clientY-view.drag[1])*.008,-.75,.75);view.drag=[e.clientX,e.clientY];});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{view.drag=null;canvas.classList.remove('skin-dragging');});
    canvas.addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(-e.deltaY*.001),.65,1.65);},{passive:false});
    canvas.addEventListener('dblclick',()=>{view.yaw=-.38;view.pitch=-.12;view.zoom=1;});
    canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')view.yaw-=.18;if(e.key==='ArrowRight')view.yaw+=.18;if(e.key==='ArrowUp')view.pitch=clamp(view.pitch-.1,-.75,.75);if(e.key==='ArrowDown')view.pitch=clamp(view.pitch+.1,-.75,.75);if(e.key==='+')view.zoom=clamp(view.zoom+.1,.65,1.65);if(e.key==='-')view.zoom=clamp(view.zoom-.1,.65,1.65);if(e.key===' ')view.walk=!view.walk;}});
    const wrapper=canvas.parentElement;const buttons=document.createElement('div');buttons.className='skin-view-actions';
    const walk=document.createElement('button');walk.type='button';walk.textContent='Walk';walk.addEventListener('click',()=>{view.walk=!view.walk;walk.textContent=view.walk?'Idle':'Walk';});
    const reset=document.createElement('button');reset.type='button';reset.textContent='Reset view';reset.addEventListener('click',()=>{view.yaw=-.38;view.pitch=-.12;view.zoom=1;});buttons.append(walk,reset);wrapper.append(buttons);
    const animate=now=>{if(!canvas.isConnected)return;requestAnimationFrame(animate);if(now-view.last<(view.drag?16:view.walk?33:80))return;view.last=now;const visible=!document.hidden&&!canvas.hidden&&canvas.getClientRects().length>0;buttons.hidden=!visible;if(!visible)return;view.time=now/1000;paintPlayer(canvas,view.image,view.variant,view);};
    requestAnimationFrame(animate);
  }
  view.image=image;view.variant=variant;paintPlayer(canvas,image,variant,view);
}
