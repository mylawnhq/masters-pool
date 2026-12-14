"use strict";
// A visual clearance only. Positions stay in the engine's yard coordinates.
const Recovery = (() => {
  const {sin,cos,hypot,abs,min,max,atan2,PI} = Math;
  const smooth = x => (x=min(1,max(0,x)), x*x*(3-2*x));
  function lanes(c,b,aim){
    if(c.teePad(b.x,b.z)<0 || c.info(b).put) return null;
    const a=c.angle(b), d=c.distance(b), back=d<38?5.6:[14.4,19.6,14.2,15][c.i];
    const u=sin(a),v=-cos(a), r=a+aim*PI/180;
    const start=[b.x-back*u,b.z-back*v];
    return {b,u,v,main:[...start,c.pin.x,c.pin.z],
      shot:[b.x,b.z,b.x+sin(r)*min(d,40),b.z-cos(r)*min(d,40)]};
  }
  function distance(x,z,[a,b,X,Z]){
    const u=X-a,v=Z-b,q=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
    return hypot(x-a-u*q,z-b-v*q);
  }
  const gap=(lane,x,z)=>lane?min(distance(x,z,lane.main),distance(x,z,lane.shot)):Infinity;
  // Reserve open footing, closest patrons first. Keep the two banks separate.
  function places(c,layout,lane){
    const moved=new Map();
    if(!lane)return moved;
    const {b,u,v}=lane, queue=[],occupied=new Set();
    const key=(x,z)=>Math.floor(x*2)*4096+Math.floor(z*2);
    for(const p of layout.gallery){
      const [x,z]=p, d=gap(lane,x,z);
      if(d<2.65)queue.push([p,d]);else occupied.add(key(x,z));
    }
    queue.sort((a,b)=>a[1]-b[1]);
    for(const [p,d] of queue){
      const [x,z]=p,cross=(x-b.x)*v-(z-b.z)*u, sign=cross<0?-1:1;
      let best=null;
      for(let i=0;i<280&&!best;i++){
        const row=i%11,along=(row%2?1:-1)*Math.ceil(row/2)*.82;
        const offset=sign*(max(.28,2.85-abs(cross))+.78*Math.floor(i/11));
        const X=x+offset*v+along*u,Z=z-offset*u+along*v;
        if(gap(lane,X,Z)<2.72||c.green(X,Z)<1.09||c.sand(X,Z)<1.05||c.shore(X,Z)<.75)continue;
        const k=key(X,Z);
        let free=true;
        for(let a=-1;a<=1;a++)for(let j=-1;j<=1;j++)if(occupied.has(k+a*4096+j))free=false;
        if(!free||layout.bloom.some(([a,b,w])=>hypot(X-a,Z-b)<.32*w)||layout.trees.some(([a,b])=>hypot(X-a,Z-b)<.7))continue;
        occupied.add(k);best=[X,Z];
      }
      // An inaccessible bank gets the same cutaway as a grandstand.
      moved.set(p,best?[...best,atan2(b.x-best[0],b.z-best[1])]:null);
    }
    return moved;
  }
  function controller(c,layout){
    let key='',lane=null;
    const active=new Map();
    function update(b,aim,f,time,instant=false){
      // Anticipate the landing. Keep the takeoff lane until the chip is clear.
      if(f?.r.landing && !f.r.bad && !f.r.done &&
         f.elapsed>min(f.r.landing.t*.68,max(.45,f.r.landing.t-1.6))){
        b=f.r.ball;aim=0;
      }
      const id=b.x+'/'+b.z+'/'+aim;
      if(id!==key){
        key=id;lane=lanes(c,b,aim);
        const goals=places(c,layout,lane);
        for(const [p,target] of goals)if(!active.has(p))
          active.set(p,{x:p[0],z:p[1],angle:p[3],rise:0,opacity:1});
        for(const [p,m] of active){
          const to=goals.get(p),[X,Z,A]=to||p.slice(0,2).concat(p[3]);
          if(m.X===X&&m.Z===Z&&m.hide===(to===null))continue;
          const turn=A-m.angle;
          Object.assign(m,{X,Z,hide:to===null,home:!goals.has(p),from:[m.x,m.z,m.angle,m.rise,m.opacity],
            turn:atan2(sin(turn),cos(turn)),start:time+.09*(.5+.5*sin(p[0]*13+p[1]*7)),
            duration:min(1.55,.39+hypot(X-m.x,Z-m.z)*.18)});
        }
      }
      for(const [p,m] of active){
        const t=instant?1:(time-m.start)/m.duration,q=smooth(t),[x,z,a,r,o]=m.from;
        m.x=x+(m.X-x)*q;m.z=z+(m.Z-z)*q;
        m.angle=a+m.turn*smooth(t*1.45);
        m.rise=r+((m.home?0:1)-r)*smooth(m.home?t*2-1:t*3);
        m.opacity=o+((m.hide?0:1)-o)*smooth(t*2);
        m.step=sin(q*hypot(m.X-x,m.Z-z)*5.4)*sin(q*PI);
        if(t>=1&&m.home)active.delete(p);
      }
      return {lane,active};
    }
    return update;
  }
  return {controller,lanes,places,gap};
})();
if(typeof module!=="undefined")module.exports=Recovery;
