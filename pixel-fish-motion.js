/* Pixel Fish — hand-built pixel sprites with slow pond-like motion. */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Set();
  const sprites = [
    {name:"silver-coral",dir:1,rows:[".....mm..........","...mmddmm........","..mmdccddmm......",".mmddccdddddmm...","mmdmdddddddddmm..","mmddddddedddddm..","mmdmdddddddddmm..",".mmddccdddddmm...","..mmdccddmm......","...mmddmm........",".....mm.........."],body:"#d7d5ce",dark:"#777d7d",accent:"#d87861",eye:"#343a3a"},
    {name:"coral",dir:-1,rows:["......mm.........","....mmddmm.......","..mmddccdddmm....",".mddccdddddddm...","mmddddddddddddmm.","mmddddeddddddddm.","mmddddddddddddmm.",".mddccdddddddm...","..mmddccdddmm....","....mmddmm.......","......mm........."],body:"#e7ddd2",dark:"#727a7a",accent:"#d66d56",eye:"#303535"},
    {name:"gold-koi",dir:1,rows:[".....gg..........","...ggddgg........","..ggddddggg......",".ggddddddgggg....","ggddddddddddgg...","ggddddedddddgg...","ggddddddddddgg...",".ggddddddgggg....","..ggddddggg......","...ggddgg........",".....gg.........."],body:"#edcf8b",dark:"#a77e35",accent:"#d9a43c",eye:"#554222"},
    {name:"pale",dir:-1,rows:[".....mm..........","...mmllmm........","..mmllddllmm......",".mmldddddddllmm...","mmlldddddddddllm..","mmldddddedddddlm..","mmlldddddddddllm..",".mmldddddddllmm...","..mmllddllmm......","...mmllmm........",".....mm.........."],body:"#e7e5dc",dark:"#a6aaa4",accent:"#c8a27a",eye:"#555b58"}
  ];
  const palette = {m:"#b9b9b1",d:"#747b7a",l:"#e5e1d7",c:"#d87961",g:"#d7a63d"};
  class Pond {
    constructor(host){
      this.host=host; this.canvas=document.createElement("canvas"); this.canvas.className="pixel-fish-canvas"; this.ctx=this.canvas.getContext("2d");
      host.prepend(this.canvas); this.width=0; this.height=0; this.dpr=1; this.time=0; this.last=0; this.frame=0; this.paused=false; this.ripples=[];
      this.pointer={x:-1000,y:-1000,active:false};
      this.fish=sprites.map((s,i)=>({...s,x:[.16,.83,.12,.9][i],y:[.2,.37,.73,.84][i],speed:[.018,.014,.012,.016][i],phase:i*1.8,scale:[1.1,.92,1.05,.82][i]}));
      this.resize=()=>this.onResize(); this.move=e=>this.onPointer(e); this.leave=()=>this.pointer.active=false; this.tap=e=>this.onTap(e);
      this.observer=new ResizeObserver(this.resize);this.observer.observe(host);host.addEventListener("pointermove",this.move);host.addEventListener("pointerleave",this.leave);host.addEventListener("pointerdown",this.tap);
      this.onResize();this.start();
    }
    onResize(){const r=this.host.getBoundingClientRect();this.dpr=Math.min(devicePixelRatio||1,1.5);this.width=r.width;this.height=r.height;this.canvas.width=Math.round(r.width*this.dpr);this.canvas.height=Math.round(r.height*this.dpr);this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);this.draw();}
    onPointer(e){const r=this.host.getBoundingClientRect();this.pointer={x:e.clientX-r.left,y:e.clientY-r.top,active:true};}
    onTap(e){const r=this.host.getBoundingClientRect();this.ripples.push({x:e.clientX-r.left,y:e.clientY-r.top,r:3,a:.32});}
    start(){if(this.frame||this.paused||reduced.matches||document.hidden){this.draw();return;}this.frame=requestAnimationFrame(t=>this.tick(t));}
    tick(now){if(this.paused||document.hidden||reduced.matches){this.frame=0;this.draw();return;}const dt=this.last?Math.min((now-this.last)/1000,.04):0;this.last=now;this.time+=dt;this.draw();this.frame=requestAnimationFrame(t=>this.tick(t));}
    draw(){const c=this.ctx;c.clearRect(0,0,this.width,this.height);const mobile=this.width<650;const cell=mobile?3.7:4.6;
      this.fish.forEach((f,i)=>{const travel=(f.x+this.time*f.speed*(f.dir||1))%1.22;const x=(travel<-.1?travel+1.22:travel)*this.width;const y=f.y*this.height+Math.sin(this.time*.55+f.phase)*Math.min(22,this.height*.018);const n=this.pointer.active?Math.max(0,1-Math.hypot(x-this.pointer.x,y-this.pointer.y)/130):0;this.drawFish(f,x+(x>this.pointer.x?-1:1)*n*17,y+(y>this.pointer.y?-1:1)*n*12,cell);}
      );
      this.ripples=this.ripples.filter(r=>r.a>.01);this.ripples.forEach(r=>{c.beginPath();c.arc(r.x,r.y,r.r,0,Math.PI*2);c.strokeStyle="rgba(177,151,105,"+r.a+")";c.lineWidth=1;c.stroke();r.r+=1.6;r.a*=.965;});
    }
    drawFish(f,x,y,cell){const c=this.ctx;c.save();c.translate(x,y);c.scale(f.dir,1);const rows=f.rows;const w=rows[0].length;const left=-w*cell/2;const top=-rows.length*cell/2;
      rows.forEach((row,ry)=>{[...row].forEach((ch,rx)=>{if(ch===".")return;let color=ch==="m"?"#b9b9b1":ch==="d"?"#747b7a":ch==="l"?"#e5e1d7":ch==="c"?f.accent:ch==="g"?f.accent:"#d8d4ca";c.fillStyle=color;c.globalAlpha=ch==="l"?.68:.94;c.fillRect(Math.round(left+rx*cell),Math.round(top+ry*cell),Math.ceil(cell*.88),Math.ceil(cell*.88));});});
      c.globalAlpha=.9;c.fillStyle=f.eye;c.fillRect(Math.round(left+w*cell*.68),Math.round(top+cell*4.8),Math.max(2,cell*.48),Math.max(2,cell*.48));
      c.globalAlpha=.16;c.fillStyle=f.accent;for(let j=0;j<4;j++){const tx=left-cell*(2+j*1.5);const ty=top+Math.sin(this.time*1.4+f.phase+j)*cell*2;c.fillRect(tx,ty,cell*.6,cell*.6);}
      c.restore();
    }
    pause(){this.paused=true;cancelAnimationFrame(this.frame);this.frame=0;this.draw();}
    resume(){this.paused=false;this.last=0;this.start();}
    destroy(){cancelAnimationFrame(this.frame);this.observer.disconnect();this.host.removeEventListener("pointermove",this.move);this.host.removeEventListener("pointerleave",this.leave);this.host.removeEventListener("pointerdown",this.tap);this.canvas.remove();active.delete(this);}
  }
  const mount=host=>{if(host.__pond)return host.__pond;const pond=new Pond(host);host.__pond=pond;active.add(pond);return pond;};
  const mountAll=()=>document.querySelectorAll("[data-pixel-fish]").forEach(mount);
  window.PixelFish={mount,mountAll,pauseAll(){active.forEach(p=>p.pause());},resumeAll(){active.forEach(p=>p.resume());},destroyAll(){[...active].forEach(p=>p.destroy());}};
  document.addEventListener("visibilitychange",()=>{if(document.hidden)active.forEach(p=>{cancelAnimationFrame(p.frame);p.frame=0;});else active.forEach(p=>p.start());});
  if(reduced.addEventListener)reduced.addEventListener("change",()=>active.forEach(p=>p.start()));
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountAll,{once:true});else mountAll();
})();