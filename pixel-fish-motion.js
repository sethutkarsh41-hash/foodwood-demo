/* Pixel koi motion — overhead view, individually looped paths, mosaic tile sprites. */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Set();
  const TAU = Math.PI * 2;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const fract = n => n - Math.floor(n);
  const hash = (x,y,s) => fract(Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453);

  const palettes = [
    {body:["#e9e7df","#d8d7cf","#c2c4be"],shade:["#929894","#747b79","#555e5d"],mark:["#d46e58","#e18a70"],tail:"#d77a64",gold:"#c4a15f"},
    {body:["#efede6","#dcdcd4","#c7cac4"],shade:["#8c9490","#697370","#505957"],mark:["#d8755d","#e99b7c"],tail:"#df8069",gold:"#c3a36b"},
    {body:["#e6c77f","#d6ae58","#c8983d"],shade:["#a97c30","#8e692b","#6e5a32"],mark:["#e8a05a","#d47a46"],tail:"#dca34b",gold:"#f0d497"},
    {body:["#f0eee6","#ddded7","#c6c9c1"],shade:["#a2a8a1","#818a85","#65706d"],mark:["#cf705a","#e39a7d"],tail:"#d38a73",gold:"#c3a06a"},
    {body:["#e7e4da","#d0d2ca","#b6bdb8"],shade:["#77817d","#626e69","#414d4a"],mark:["#d46e58","#e28b70"],tail:"#d6755c",gold:"#b99154"}
  ];

  function makeTiles(){
    const tiles=[];
    for(let x=-8;x<=8;x++){
      const radius=4.15*Math.sqrt(Math.max(0,1-Math.pow((x-.1)/8.8,2)));
      for(let y=-5;y<=5;y++) if(Math.abs(y)<=radius) tiles.push({x,y,part:"body"});
    }
    // Split tail: broad at the body, two tapering lobes at the end.
    for(let x=-14;x<=-8;x++){
      const spread=(x+14)*.72+.45;
      const centreGap=x<-11?1.05+(-11-x)*.18:.12;
      for(let y=-5;y<=5;y++) if(Math.abs(y)<=spread&&Math.abs(y)>=centreGap) tiles.push({x,y,part:"tail"});
    }
    // Top and lower fins; these stay attached while the body waves.
    for(let x=-2;x<=3;x++){tiles.push({x,y:-5,part:"fin"});tiles.push({x,y:5,part:"fin"});}
    [[1,-6],[2,-6],[3,-6],[1,6],[2,6],[3,6]].forEach(([x,y])=>tiles.push({x,y,part:"fin"}));
    return tiles;
  }
  const TILES=makeTiles();

  // Distinct closed swimming routes keep each koi in its own clear region.
  const routesLandscape=[
    [[.075,.15],[.12,.105],[.225,.13],[.255,.20],[.18,.255],[.09,.225]],
    [[.535,.20],[.57,.125],[.69,.105],[.79,.16],[.74,.245],[.61,.25]],
    [[.075,.72],[.12,.66],[.25,.68],[.34,.75],[.27,.835],[.13,.84]],
    [[.47,.82],[.50,.70],[.58,.69],[.66,.76],[.62,.88],[.53,.93]],
    [[.86,.44],[.93,.47],[.96,.60],[.91,.75],[.83,.71],[.82,.56]]
  ];
  const routesPortrait=[
    [[.14,.16],[.22,.12],[.34,.17],[.32,.245],[.20,.265],[.11,.22]],
    [[.68,.15],[.76,.115],[.88,.15],[.93,.235],[.82,.27],[.70,.23]],
    [[.055,.68],[.12,.64],[.24,.69],[.27,.79],[.17,.84],[.075,.78]],
    [[.76,.70],[.85,.64],[.955,.69],[.96,.80],[.86,.85],[.77,.79]],
    [[.38,.88],[.46,.82],[.60,.84],[.67,.92],[.54,.95],[.42,.94]]
  ];

  function sampleRoute(points,t){
    const n=points.length;
    const u=((t%1)+1)%1*n;
    const i=Math.floor(u),f=u-i;
    const p0=points[(i-1+n)%n],p1=points[i%n],p2=points[(i+1)%n],p3=points[(i+2)%n];
    const f2=f*f,f3=f2*f;
    const blend=(a,b,c,d)=>.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f2+(-a+3*b-3*c+d)*f3);
    return {x:blend(p0[0],p1[0],p2[0],p3[0]),y:blend(p0[1],p1[1],p2[1],p3[1])};
  }

  class PondScene{
    constructor(host){
      this.host=host;this.canvas=document.createElement("canvas");this.canvas.className="pixel-fish-canvas";
      this.canvas.setAttribute("aria-hidden","true");this.ctx=this.canvas.getContext("2d",{alpha:true});
      host.prepend(this.canvas);this.width=1;this.height=1;this.dpr=1;this.time=0;this.last=0;this.frame=0;this.paused=false;
      this.pointer={x:-10000,y:-10000,active:false};this.ripples=[];this.particles=[];
      this.fish=palettes.map((palette,i)=>({palette,index:i,offset:[.05,.34,.17,.64,.82][i],speed:[.038,.033,.041,.036,.03][i],direction:[1,-1,1,-1,1][i],scale:[1,.9,1.08,.92,.96][i],seed:i*31+7,phase:i*1.47}));
      this.onResize=()=>this.resize();this.onMove=e=>this.pointerMove(e);this.onLeave=()=>{this.pointer.active=false;};this.onDown=e=>this.pointerDown(e);
      this.resizeObserver=new ResizeObserver(this.onResize);this.resizeObserver.observe(host);
      host.addEventListener("pointermove",this.onMove,{passive:true});host.addEventListener("pointerleave",this.onLeave,{passive:true});host.addEventListener("pointerdown",this.onDown,{passive:true});
      this.motionChange=()=>{if(reduced.matches){this.stop();this.draw();}else this.start();};reduced.addEventListener?.("change",this.motionChange);
      this.resize();active.add(this);this.start();
    }
    portrait(){return this.height>this.width*1.12;}
    resize(){
      const r=this.host.getBoundingClientRect();this.width=Math.max(1,r.width);this.height=Math.max(1,r.height);
      this.dpr=Math.min(window.devicePixelRatio||1,2);
      this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);
      this.canvas.style.width=this.width+"px";this.canvas.style.height=this.height+"px";
      this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      this.particles=Array.from({length:Math.round(this.width*this.height/12500)},(_,i)=>({x:hash(i,1,2)*this.width,y:hash(i,3,4)*this.height,size:.6+hash(i,4,6)*.7,phase:hash(i,5,7)*TAU}));
      this.draw();
    }
    pointerMove(e){const r=this.host.getBoundingClientRect();this.pointer={x:e.clientX-r.left,y:e.clientY-r.top,active:true};}
    pointerDown(e){const r=this.host.getBoundingClientRect();this.rippleAt(e.clientX-r.left,e.clientY-r.top,.25);}
    rippleAt(x,y,a=.3){this.ripples.push({x,y,r:3,a});}
    rippleAtCenter(){this.rippleAt(this.width*.5,this.height*.5,.3);}
    start(){if(this.frame||this.paused||document.hidden||reduced.matches){this.draw();return;}this.last=0;this.frame=requestAnimationFrame(t=>this.tick(t));}
    stop(){if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;}
    pause(){this.paused=true;this.stop();this.draw();}
    resume(){this.paused=false;this.last=0;this.start();}
    routePoint(fish,t,portrait){
      const route=(portrait?routesPortrait:routesLandscape)[fish.index];
      return sampleRoute(route,t);
    }
    tick(now){
      if(this.paused||document.hidden||reduced.matches){this.frame=0;this.draw();return;}
      const dt=this.last?Math.min((now-this.last)/1000,.04):0;this.last=now;this.time+=dt;this.draw();this.frame=requestAnimationFrame(t=>this.tick(t));
    }
    draw(){
      const c=this.ctx;if(!c)return;c.clearRect(0,0,this.width,this.height);
      this.particles.forEach(p=>{const alpha=.045+.035*(.5+.5*Math.sin(this.time*.5+p.phase));c.globalAlpha=alpha;c.fillStyle="#838177";c.fillRect(p.x,p.y,p.size,p.size);});
      const portrait=this.portrait();
      this.fish.forEach(f=>{
        const t=(f.offset+this.time*f.speed*f.direction+1)%1;
        const p=this.routePoint(f,t,portrait);
        const prev=this.routePoint(f,t-.003*f.direction,portrait);
        const next=this.routePoint(f,t+.003*f.direction,portrait);
        const dx=(next.x-prev.x)*this.width,dy=(next.y-prev.y)*this.height;
        const angle=Math.atan2(dy,dx);
        let x=p.x*this.width,y=p.y*this.height;
        if(this.pointer.active){
          const vx=x-this.pointer.x,vy=y-this.pointer.y,dist=Math.max(1,Math.hypot(vx,vy));
          const force=clamp((100-dist)/100,0,1);
          x+=vx/dist*force*5;y+=vy/dist*force*5;
        }
        this.drawFish(f,x,y,angle,portrait);
        this.drawWake(f,x,y,angle,portrait);
      });
      this.drawRipples();c.globalAlpha=1;
    }
    drawFish(f,x,y,angle,portrait){
      const c=this.ctx,p=f.palette,cell=(portrait?2.85:4.25)*f.scale;
      c.save();c.translate(x,y);c.rotate(angle);
      const tailPhase=Math.sin(this.time*7.5+f.phase);
      TILES.forEach(tile=>{
        const seed=hash(tile.x,tile.y,f.seed);
        let fill,alpha=.94;
        if(tile.part==="tail"){fill=p.tail;alpha=.82;}
        else if(tile.part==="fin"){fill=seed>.45?p.shade[1]:p.shade[0];alpha=.76;}
        else{
          const patch1=tile.x>=-6&&tile.x<=-3&&tile.y>=-2&&tile.y<=2;
          const patch2=tile.x>=2&&tile.x<=5&&tile.y>=-3&&tile.y<=0;
          const patch3=tile.x>=-1&&tile.x<=1&&tile.y>=1&&tile.y<=3;
          if((patch1&&seed>.18)||(patch2&&seed>.25)||(patch3&&seed>.78))fill=p.mark[Math.floor(seed*10)%p.mark.length];
          else if(Math.abs(tile.y)<=1&&seed>.84)fill=p.shade[2];
          else if(seed>.73)fill=p.shade[Math.floor(seed*10)%p.shade.length];
          else fill=p.body[Math.floor(seed*10)%p.body.length];
        }
        const wave=Math.sin(this.time*5.2+tile.x*.42+f.phase)*cell*.12;
        const tailFlex=tile.part==="tail"?tailPhase*cell*.6*(1+(tile.x+14)*.08):0;
        const px=tile.x*cell,py=tile.y*cell+wave+tailFlex;
        const size=cell*.88;
        c.globalAlpha=alpha;c.fillStyle=fill;c.fillRect(Math.round(px),Math.round(py),Math.ceil(size),Math.ceil(size));
        c.globalAlpha=.35;c.strokeStyle="rgba(63,67,64,.35)";c.lineWidth=.42;c.strokeRect(Math.round(px)+.25,Math.round(py)+.25,size-.5,size-.5);
        if(seed>.42&&cell>2.55){
          c.globalAlpha=tile.part==="tail"?.2:.38;c.fillStyle=tile.part==="tail"?"#fff":"#424946";
          c.font=Math.max(2,cell*.58)+"px monospace";c.textAlign="center";c.textBaseline="middle";
          c.fillText(seed>.78?"×":"·",px+size*.5,py+size*.5);
        }
      });
      // No cartoon eyes: the head is defined by the tapered mosaic silhouette.
      c.restore();
    }
    drawWake(f,x,y,angle,portrait){
      const c=this.ctx,cell=(portrait?2.85:4.25)*f.scale;
      c.save();c.translate(x,y);c.rotate(angle);
      for(let i=0;i<13;i++){
        const fade=1-i/14;
        const drift=Math.sin(this.time*1.6+f.phase+i*.68)*cell*(.65+i*.08);
        c.globalAlpha=.12*fade;c.fillStyle=i%3===0?f.palette.tail:f.palette.body[1];
        c.fillRect(-15*cell-i*cell*.86,drift,Math.max(.8,cell*.38),Math.max(.8,cell*.38));
      }
      c.restore();
    }
    drawRipples(){
      const c=this.ctx;this.ripples=this.ripples.filter(r=>r.a>.012);
      this.ripples.forEach(r=>{
        c.save();c.beginPath();c.setLineDash([1,5]);c.arc(r.x,r.y,r.r,0,TAU);
        c.strokeStyle="rgba(177,151,105,"+r.a+")";c.lineWidth=.9;c.stroke();c.restore();
        r.r+=1.25;r.a*=.976;
      });
    }
    destroy(){
      this.stop();this.resizeObserver.disconnect();
      this.host.removeEventListener("pointermove",this.onMove);this.host.removeEventListener("pointerleave",this.onLeave);this.host.removeEventListener("pointerdown",this.onDown);
      reduced.removeEventListener?.("change",this.motionChange);this.canvas.remove();active.delete(this);
    }
  }
  const mount=host=>{if(host.__pondScene)return host.__pondScene;const s=new PondScene(host);host.__pondScene=s;return s;};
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