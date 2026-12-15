/* Pixel koi: fixed overhead camera, elliptical swimming paths, tiled koi sprites. */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Set();
  const TAU = Math.PI * 2;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const fract = n => n - Math.floor(n);
  const hash = (x, y, seed) => fract(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453);

  const palettes = [
    {body:["#e8e5dc","#d7d5cc","#b8bbb7"],shadow:["#717978","#929895"],dark:"#333b3b",coral:["#d46c55","#e28a6d"],gold:"#b8924e",tail:"#d77a60"},
    {body:["#eee9df","#dedbd1","#c5c6bf"],shadow:["#777e7c","#a1a5a0"],dark:"#3c4442",coral:["#d96e56","#e79b7b"],gold:"#c4a15f",tail:"#db8065"},
    {body:["#e6cf9a","#d9b96d","#c49a43"],shadow:["#a77d32","#ba8e3d"],dark:"#795c2d",coral:["#d68a4b","#e1a65d"],gold:"#f0d69a",tail:"#d6a13d"},
    {body:["#f0eee6","#deded7","#bfc3bd"],shadow:["#8a918d","#adb2ac"],dark:"#69716e",coral:["#c96d58","#d98a70"],gold:"#c4a16a",tail:"#cf8a70"},
    {body:["#e5e1d6","#c9cbc5","#9fa6a2"],shadow:["#606968","#818987"],dark:"#333a3a",coral:["#d46a53","#e18d70"],gold:"#b9914c",tail:"#c96751"}
  ];

  function makeCells() {
    const cells = [];
    // Long, rounded koi body. The head points along positive X.
    for (let x = -8; x <= 9; x++) {
      const nx = (x - .25) / 9.2;
      const radius = 4.05 * Math.sqrt(Math.max(0, 1 - nx * nx));
      for (let y = -5; y <= 5; y++) {
        if (Math.abs(y) <= radius) cells.push({x,y,part:"body"});
      }
    }
    // Split, tapered tail with two visible lobes.
    for (let x = -14; x <= -8; x++) {
      const radius = (-8 - x) * .52 + .25;
      const notch = x < -11 ? 1.05 + (-11 - x) * .17 : .15;
      for (let y = -4; y <= 4; y++) {
        if (Math.abs(y) <= radius && Math.abs(y) >= notch) cells.push({x,y,part:"tail"});
        if (x === -8 && y === 0) cells.push({x,y,part:"body"});
      }
    }
    // Dorsal and lower fins.
    for (let x = -2; x <= 2; x++) {
      cells.push({x,y:-5,part:"fin"});
      cells.push({x,y:5,part:"fin"});
    }
    // Paired pectoral fins.
    [[1,-5],[2,-6],[3,-6],[1,5],[2,6],[3,6]].forEach(([x,y])=>cells.push({x,y,part:"fin"}));
    return cells;
  }
  const CELLS = makeCells();

  class PondScene {
    constructor(host) {
      this.host=host;
      this.canvas=document.createElement("canvas");
      this.canvas.className="pixel-fish-canvas";
      this.canvas.setAttribute("aria-hidden","true");
      this.ctx=this.canvas.getContext("2d",{alpha:true});
      this.host.prepend(this.canvas);
      this.width=1;this.height=1;this.dpr=1;this.time=0;this.last=0;this.frame=0;this.paused=false;
      this.pointer={x:-9999,y:-9999,active:false};this.ripples=[];
      const phases=[-2.35,-1.28,.04,1.18,2.72];
      const dirs=[1,-1,1,1,-1];
      const speeds=[.061,.049,.056,.045,.067];
      const lanes=[.94,1.03,.92,1.06,.98];
      this.fish=palettes.map((palette,i)=>({palette,phase:phases[i],direction:dirs[i],speed:speeds[i],lane:lanes[i],scale:[1.02,.9,1.08,.87,.96][i],seed:i*19+3}));
      this.onResize=()=>this.resize();
      this.onMove=e=>this.pointerMove(e);
      this.onLeave=()=>{this.pointer.active=false;};
      this.onDown=e=>this.pointerDown(e);
      this.resizeObserver=new ResizeObserver(this.onResize);
      this.resizeObserver.observe(host);
      host.addEventListener("pointermove",this.onMove,{passive:true});
      host.addEventListener("pointerleave",this.onLeave,{passive:true});
      host.addEventListener("pointerdown",this.onDown,{passive:true});
      this.motionChange=()=>{if(reduced.matches){this.stop();this.draw();}else this.start();};
      reduced.addEventListener?.("change",this.motionChange);
      this.resize();
      active.add(this);
      this.start();
    }
    resize(){
      const rect=this.host.getBoundingClientRect();
      this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);
      this.dpr=Math.min(window.devicePixelRatio||1,1.8);
      this.canvas.width=Math.round(this.width*this.dpr);
      this.canvas.height=Math.round(this.height*this.dpr);
      this.canvas.style.width=this.width+"px";this.canvas.style.height=this.height+"px";
      this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      this.draw();
    }
    pointerMove(e){
      const r=this.host.getBoundingClientRect();
      this.pointer={x:e.clientX-r.left,y:e.clientY-r.top,active:true};
    }
    pointerDown(e){
      const r=this.host.getBoundingClientRect();
      this.rippleAt(e.clientX-r.left,e.clientY-r.top,.28);
    }
    rippleAt(x,y,alpha=.32){
      this.ripples.push({x,y,r:7,a:alpha,life:1});
    }
    rippleAtCenter(){
      this.rippleAt(this.width/2,this.height/2,.34);
    }
    start(){
      if(this.frame||this.paused||document.hidden||reduced.matches){this.draw();return;}
      this.last=0;
      this.frame=requestAnimationFrame(now=>this.tick(now));
    }
    stop(){
      if(this.frame)cancelAnimationFrame(this.frame);
      this.frame=0;
    }
    pause(){this.paused=true;this.stop();this.draw();}
    resume(){this.paused=false;this.last=0;this.start();}
    pathAt(fish,theta){
      const rx=Math.min(this.width*.445,530)*fish.lane;
      const ry=Math.min(this.height*.405,380)*fish.lane;
      const cx=this.width*.5,cy=this.height*.5;
      return {
        x:cx+Math.cos(theta)*rx+Math.sin(theta*2.1+fish.phase)*Math.min(10,this.width*.014),
        y:cy+Math.sin(theta)*ry+Math.sin(theta*1.63+fish.phase)*Math.min(8,this.height*.012)
      };
    }
    tick(now){
      if(this.paused||document.hidden||reduced.matches){this.frame=0;this.draw();return;}
      const dt=this.last?Math.min((now-this.last)/1000,.04):0;
      this.last=now;this.time+=dt;this.draw();
      this.frame=requestAnimationFrame(t=>this.tick(t));
    }
    draw(){
      const c=this.ctx;if(!c)return;
      c.clearRect(0,0,this.width,this.height);
      this.fish.forEach((fish,i)=>{
        const theta=fish.phase+this.time*fish.speed*fish.direction;
        const p=this.pathAt(fish,theta);
        const ahead=this.pathAt(fish,theta+.012*fish.direction);
        const angle=Math.atan2(ahead.y-p.y,ahead.x-p.x);
        let x=p.x,y=p.y;
        if(this.pointer.active){
          const dx=x-this.pointer.x,dy=y-this.pointer.y;
          const distance=Math.max(1,Math.hypot(dx,dy));
          const force=clamp((145-distance)/145,0,1);
          x+=(dx/distance)*force*11;
          y+=(dy/distance)*force*8;
        }
        this.drawFish(fish,x,y,angle,i);
        this.drawWake(fish,x,y,angle,i);
      });
      this.drawRipples();
    }
    drawFish(fish,x,y,angle,index){
      const c=this.ctx,p=fish.palette;
      const cell=(this.width<650?3.45:4.25)*fish.scale;
      c.save();c.translate(x,y);c.rotate(angle);
      const sway=Math.sin(this.time*4.5+fish.phase);
      CELLS.forEach((pixel)=>{
        const seed=hash(pixel.x,pixel.y,fish.seed);
        let fill;
        if(pixel.part==="tail")fill=p.tail;
        else if(pixel.part==="fin")fill=seed>.45?p.dark:p.shadow[0];
        else {
          const patchA=pixel.x>=-4&&pixel.x<=-1&&Math.abs(pixel.y)<=2.5;
          const patchB=pixel.x>=4&&pixel.x<=7&&pixel.y<=1&&pixel.y>=-3;
          const patchC=pixel.x>=-1&&pixel.x<=2&&pixel.y>=-1&&pixel.y<=2&&seed>.58;
          if((patchA&&seed>.22)||(patchB&&seed>.28)||(patchC&&seed>.78))fill=p.coral[Math.floor(seed*10)%p.coral.length];
          else if(Math.abs(pixel.y)<=1&&seed>.86)fill=p.dark;
          else if(seed>.78)fill=p.shadow[Math.floor(seed*10)%p.shadow.length];
          else fill=p.body[Math.floor(seed*10)%p.body.length];
        }
        const tailFactor=pixel.part==="tail"?1:pixel.part==="fin"?.42:.12;
        const wave=Math.sin(this.time*4.1+pixel.x*.48+fish.phase)*cell*.12;
        const tailMove=pixel.part==="tail"?sway*cell*.85*tailFactor:0;
        const px=pixel.x*cell+(pixel.part==="tail"?Math.cos(sway)*cell*.08:0);
        const py=pixel.y*cell+wave+tailMove;
        const size=cell*.84;
        c.globalAlpha=pixel.part==="body"?.94:.82;
        c.fillStyle=fill;c.fillRect(Math.round(px),Math.round(py),Math.ceil(size),Math.ceil(size));
        c.globalAlpha=.13;c.strokeStyle="#5b5b52";c.lineWidth=.35;c.strokeRect(Math.round(px)+.25,Math.round(py)+.25,size-.5,size-.5);
        if(seed>.69&&cell>=3.3){
          c.globalAlpha=.16;c.fillStyle=pixel.part==="tail"?"#fff":"#50534e";
          c.font=Math.max(2.2,cell*.47)+'px monospace';c.textAlign="center";c.textBaseline="middle";
          c.fillText(seed>.86?"×":"·",px+size*.52,py+size*.52);
        }
      });
      // Two tiny top-view eyes, set wide near the blunt head.
      c.globalAlpha=.82;c.fillStyle=p.dark;
      c.fillRect(7.1*cell,-1.8*cell,Math.max(1.7,cell*.48),Math.max(1.7,cell*.48));
      c.fillRect(7.1*cell,1.15*cell,Math.max(1.7,cell*.48),Math.max(1.7,cell*.48));
      // Fine tail whisker pixels and drifting fragments.
      c.globalAlpha=.24;c.fillStyle=p.tail;
      for(let j=0;j<3;j++){
        const yy=Math.sin(this.time*1.7+fish.phase+j)*cell*1.7;
        c.fillRect(-15*cell-j*cell*1.6,yy,cell*.48,cell*.48);
      }
      c.restore();
    }
    drawWake(fish,x,y,angle,index){
      const c=this.ctx,cell=(this.width<650?3.45:4.25)*fish.scale;
      c.save();c.translate(x,y);c.rotate(angle);
      for(let i=0;i<7;i++){
        const fade=1-i/8;
        const drift=Math.sin(this.time*1.2+fish.phase+i*.9)*cell*(.5+i*.22);
        c.globalAlpha=.12*fade;
        c.fillStyle=i%3===0?fish.palette.tail:fish.palette.body[1];
        c.fillRect(-17*cell-i*cell*1.45,drift,Math.max(1,cell*.34),Math.max(1,cell*.34));
      }
      c.restore();
    }
    drawRipples(){
      const c=this.ctx;
      this.ripples=this.ripples.filter(r=>r.a>.012);
      this.ripples.forEach(r=>{
        c.save();c.beginPath();c.setLineDash([1,6]);c.arc(r.x,r.y,r.r,0,TAU);
        c.strokeStyle="rgba(178,151,103,"+r.a+")";c.lineWidth=1;c.stroke();c.restore();
        r.r+=1.35;r.a*=.978;
      });
    }
    destroy(){
      this.stop();this.resizeObserver.disconnect();
      this.host.removeEventListener("pointermove",this.onMove);
      this.host.removeEventListener("pointerleave",this.onLeave);
      this.host.removeEventListener("pointerdown",this.onDown);
      reduced.removeEventListener?.("change",this.motionChange);
      this.canvas.remove();active.delete(this);
    }
  }
  const mount=host=>{if(host.__pondScene)return host.__pondScene;const scene=new PondScene(host);host.__pondScene=scene;active.add(scene);return scene;};
  const mountAll=()=>document.querySelectorAll("[data-pixel-fish]").forEach(mount);
  window.PixelFish={
    mount,mountAll,
    pauseAll(){active.forEach(s=>s.pause());},
    resumeAll(){active.forEach(s=>s.resume());},
    rippleAtCenter(){active.forEach(s=>s.rippleAtCenter());},
    destroyAll(){[...active].forEach(s=>s.destroy());}
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden)active.forEach(s=>s.stop());else active.forEach(s=>s.start());});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountAll,{once:true});else mountAll();
})();