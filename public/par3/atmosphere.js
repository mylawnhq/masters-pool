"use strict";
const Park = (() => {
  const atlas = typeof Image !== "undefined" ? new Image() : {};
  atlas.src = "media/garden.webp";
  const audioFiles = [
    "media/Applause_i.mp3",
    "media/Applause_ii.mp3",
    "media/Ohhh_ahhh.mp3",
  ];
  const clips = [];
  let loading = false;
  function loadAudio(ctx) {
    if (loading) return;
    loading = true;
    audioFiles.forEach(async (src, i) => {
      try {
        let data = await (await fetch(src)).arrayBuffer();
        clips[i] = await ctx.decodeAudioData(data);
      } catch (e) {
        console.warn("Crowd clip unavailable", i);
      }
    });
  }
  function reaction(r, strokes, feet, close) {
    if (r.sunk)
      return strokes === 0
        ? "ace"
        : strokes === 1 || feet >= 18 || !r.put
          ? "roar"
          : "cheer";
    if (r.wet) return "splash";
    if (r.bad) return "";
    if (close) return "gasp";
    if (!r.put && r.prox <= 4) return "claps";
    return "";
  }
  function play(ctx, out, type) {
    if (!ctx || !out || !type) return;
    const now = ctx.currentTime;
    function layer(i, offset, seconds, level, speed, delay = 0) {
      if (!clips[i]) return;
      const src = ctx.createBufferSource(),
        g = ctx.createGain(),
        t = now + delay;
      src.buffer = clips[i];
      src.playbackRate.value = speed;
      src.connect(g);
      g.connect(out);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.088);
      g.gain.setValueAtTime(level * 0.84, t + seconds * 0.5);
      g.gain.linearRampToValueAtTime(0, t + seconds);
      src.start(t, offset);
      src.stop(t + seconds);
    }
    const big = type === "roar" || type === "ace",
      ace = type === "ace";
    if (type === "gasp") {
      layer(2, 0.08, 1.55, 0.52, 0.9);
      return;
    }
    if (type === "splash") {
      const src = ctx.createBufferSource(),
        buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
        data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++)
        data[i] = (Math.random() - 0.5) * Math.exp((-i / data.length) * 5);
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.frequency.setValueAtTime(350, now);
      f.frequency.exponentialRampToValueAtTime(4600, now + 0.37);
      src.connect(f);
      f.connect(out);
      src.start();
      return;
    }
    const duration = ace ? 5.3 : big ? 3.8 : type === "cheer" ? 2.35 : 1.35;
    layer(0, 0.3, duration, big ? 0.57 : 0.4, 0.92);
    if (type !== "claps")
      layer(1, 1.05, duration, big ? 0.65 : 0.39, 1.02, 0.05);
    if (big) {
      layer(2, 0.04, 3.2, 0.53, 0.96, 0.04);
      layer(0, 1, duration, 0.42, 0.79, 0.09);
    }
    if (ace) {
      layer(1, 0, 4.8, 0.54, 0.89, 0.35);
      layer(2, 0.5, 3.8, 0.32, 0.73, 0.3);
    }
    // Staggered hand claps with individual positions in the stereo field.
    const buf = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * 0.067),
        ctx.sampleRate,
      ),
      samples = buf.getChannelData(0);
    for (let j = 0; j < samples.length; j++)
      samples[j] = (Math.random() - 0.5) * Math.exp((-8 * j) / samples.length);
    for (let j = 0; j < duration * (big ? 41 : 22); j++) {
      const s = ctx.createBufferSource(),
        g = ctx.createGain(),
        pan = ctx.createStereoPanner(),
        bp = ctx.createBiquadFilter(),
        d = Math.random() * duration;
      bp.type = "bandpass";
      bp.frequency.value = 800 + Math.random() * 2000;
      pan.pan.value = Math.random() * 1.8 - 0.9;
      g.gain.value = (0.15 + Math.random() * 0.22) * (1 - d / duration);
      s.buffer = buf;
      s.playbackRate.value = 0.65 + Math.random() * 0.6;
      s.connect(bp);
      bp.connect(g);
      g.connect(pan);
      pan.connect(out);
      s.start(now + d);
    }
  }
  function gallery(T, world, c, rnd, positions) {
    const shirts = [
      0xfffcf1, 0xfaf8ec, 0xd5ecff, 0x829cd7, 0x223e65, 0x508e77, 0xf98983,
      0xf2d9a1, 0x318491, 0xece6d9, 0xc45256, 0x2c6446, 0x6cafd5, 0xf9b8cc,
      0x538ac1,
    ];
    const skin = [0xeeb18a, 0xc88863, 0xf3c6a2, 0xc8794c, 0x8d543b, 0x613d30],
      pants = [0xbda782, 0x283349, 0xe2dcc5, 0x515457, 0xf3ede4];
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const uniforms = {
      clock: { value: 0 },
      response: { value: 0 },
      age: { value: 0 },
    };
    // Shared geometry per seated / standing section, animated in the vertex shader.
    function body(seated) {
      let points = [],
        colors = [],
        indexes = [],
        joints = [],pose=[];
      const lift = seated ? -0.41 : 0;
      // Each ring defines height, horizontal radii, center and joint.
      function rings(part, n, rows) {
        let base = points.length / 3;
        rows.forEach(([y, w, d, x = 0, z = 0, bone = 0], row) => {
          for (let j = 0; j < n; j++) {
            let a = (2 * Math.PI * j) / n;
            points.push(x + w * Math.sin(a), y, z + d * Math.cos(a));
            colors.push(part);
            joints.push(bone);
            // Store the matching standing pose by body section.
            let dy=0,dz=0;
            if(seated){
              if(part===5)dz=-.38;
              else if(part===2&&rows.length===4){dy=row>=2?.41:0;dz=row<2?-.38:0}
              else if(part!==7&&part!==8&&part!==2)dy=.41;
            }
            pose.push(dy,dz,+(seated&&(part===7||part===8||(part===2&&rows.length===3))));

            if (row) {
              let a = base + (row - 1) * n + j,
                b = base + (row - 1) * n + ((j + 1) % n);
              indexes.push(a, b, b + n, a, b + n, a + n);
            }
          }
        });
      }
      if (seated) {
        rings(7, 4, [
          [0.38, 0.42, 0.41, 0, 0.06],
          [0.45, 0.42, 0.41, 0, 0.06],
          [0.45, 0, 0, 0, 0.06],
        ]);
        rings(7, 4, [
          [0.4, 0.43, 0.05, 0, -0.19],
          [0.94, 0.42, 0.06, 0, -0.23],
          [0.95, 0, 0, 0, -0.23],
        ]);
      }
      for (const s of [-1, 1]) {
        const x = 0.126 * s,
          z = seated ? 0.39 : 0.01;
        if (seated)
          rings(8, 4, [
            [0, 0.026, 0.024, s * 0.2, 0.25],
            [0.47, 0.026, 0.024, s * 0.2, -0.12],
          ]);
        rings(5, 6, [
          [0.018, 0.108, 0.178, x, z + 0.06],
          [0.103, 0.099, 0.158, x, z + 0.06],
          [0.14, 0.03, 0.06, x, z],
        ]);
        rings(2, 6, [
          [0.094, 0.084, 0.084, x, z],
          [0.49, 0.092, 0.089, x, z],
          [0.95 + lift, 0.123, 0.125, x, 0],
          [1.01 + lift, 0.086, 0.08, x, 0],
        ]);
        if (seated)
          rings(2, 6, [
            [0.39, 0.075, 0.24, x, 0.19],
            [0.5, 0.11, 0.28, x, 0.19],
            [0.59, 0.056, 0.24, x, 0.18],
          ]);
        rings(0, 6, [
          [1.23 + lift, 0.087, 0.079, 0.26 * s, 0, s],
          [1.48 + lift, 0.092, 0.091, 0.214 * s, 0, 0],
          [1.53 + lift, 0.04, 0.054, 0.19 * s, 0, 0],
        ]);
        rings(1, 6, [
          [0.86 + lift, 0.051, 0.056, 0.296 * s, 0.105, 2 * s],
          [1.05 + lift, 0.064, 0.071, 0.28 * s, 0.051, 1.5 * s],
          [1.26 + lift, 0.074, 0.072, 0.26 * s, 0, s],
        ]);
        rings(1, 6, [
          [0.75 + lift, 0.022, 0.033, 0.3 * s, 0.109, 2 * s],
          [0.84 + lift, 0.05, 0.064, 0.3 * s, 0.109, 2 * s],
          [0.91 + lift, 0.043, 0.047, 0.3 * s, 0.104, 2 * s],
        ]);
      }
      const torso = (part, n, rows) =>
        rings(
          part,
          n,
          rows.map(([y, ...r]) => [y + lift, ...r]),
        );
      torso(0, 10, [
        [0.95, 0.196, 0.143],
        [1.17, 0.191, 0.141],
        [1.43, 0.241, 0.155],
        [1.518, 0.217, 0.133],
        [1.567, 0.081, 0.09],
      ]);
      torso(6, 10, [
        [0.929, 0.203, 0.151],
        [0.98, 0.204, 0.151],
      ]);
      torso(1, 7, [
        [1.52, 0.078, 0.073],
        [1.65, 0.083, 0.084],
      ]);
      torso(1, 10, [
        [1.59, 0.04, 0.056, 0, 0.046],
        [1.66, 0.115, 0.139],
        [1.77, 0.139, 0.145],
        [1.84, 0.115, 0.13],
      ]);
      torso(4, 8, [
        [1.68, 0.109, 0.068, 0, -0.061],
        [1.82, 0.149, 0.107, 0, -0.049],
      ]);
      torso(3, 10, [
        [1.782, 0.145, 0.166],
        [1.858, 0.132, 0.152],
        [1.902, 0.079, 0.085],
        [1.91, 0, 0],
      ]);
      torso(3, 8, [
        [1.775, 0.144, 0.124, 0, 0.142],
        [1.794, 0.148, 0.132, 0, 0.142],
        [1.797, 0, 0, 0, 0.14],
      ]);
      torso(9, 8, [
        [1.708, 0.131, 0.055, 0, 0.091],
        [1.763, 0.137, 0.059, 0, 0.09],
      ]);
      const g = new T.BufferGeometry();
      for (let [name, data, size] of [
        ["position", points, 3],
        ["part", colors, 1],
        ["joint", joints, 1],["pose",pose,3],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(data, size));
      g.setIndex(indexes);
      g.computeVertexNormals();
      return g;
    }
    const material = new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
      uniform float clock,response,age;
      attribute float part,joint;
      attribute vec3 stepAside,pose;
      attribute vec3 fabric,skinTone,khaki,cap,traits;
      varying vec3 tint;
      void main(){
        float phase=traits.x*6.28;
        float react=smoothstep(.0,.18,age-.32*traits.y)*step(.1,response);
        float wave=step(1.5,response)*step(.61,traits.z);
        float beat=clock*(14.+traits.z*7.)+phase;
        float open=.5+.5*cos(beat);
        vec3 p=position;
        float rise=stepAside.x;
        // Fold the chair and straighten knees before taking a step.
        p.yz+=pose.xy*rise;
        p*=1.-pose.z*rise;
        float stride=stepAside.y;
        float leg=(1.-smoothstep(.10,.94,p.y))*sign(p.x);
        p.z+=stride*.21*leg;
        p.y+=max(0.,stride*leg)*.095;
        p.x+=stride*.047*smoothstep(.5,1.5,p.y);
        float s=sign(joint),w=abs(joint);
        vec3 elbow=mix(vec3(.041*s,.018,.152),vec3(.099*s,.425,.025),wave);
        vec3 hand=mix(vec3(s*(-.252+.152*open),.61+.025*sin(beat),.282),vec3(s*(.154+.095*sin(phase+6.*clock)),1.23,.005),wave);
        p+=react*mix(elbow*min(w,1.),hand,max(w-1.,0.));
        float top=smoothstep(.65,1.22,p.y);
        p.x+=top*(.014*sin(clock*1.2+phase)+react*.032*sin(beat*.5));
        p.y+=top*(.009*sin(clock*2.+phase)+react*.036*open);
        vec3 col=part<.5?fabric:part<1.5?skinTone:part<2.5?khaki:part<3.5?cap:part<4.5?vec3(.063,.037,.022):part<5.5?vec3(.74):part<6.5?vec3(.048,.026,.014):part<7.5?vec3(.012,.109,.068):part<8.5?vec3(.29):traits.y<.65?vec3(.022,.027,.032):skinTone*.76;
        if(part<.5 && traits.x<.31)col=mix(col,vec3(.79),.33*step(.75,fract(position.y*15.)));
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float sun=max(0.,dot(n,normalize(vec3(-.62,.87,.42))));
        tint=col*(.54+.23*n.y+.61*sun);
        p*=stepAside.z;
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
        tint=mix(tint,vec3(.65,.78,.83),min(.32,eye.z*eye.z*.000003));
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: `varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`,
    });
    const people=new Map();
    let previous=new Set();
    const groups = new Map(),
      obj = new T.Object3D();
    positions.forEach((p) => {
      const key = [p[2], Math.floor(p[0] / 30), Math.floor(p[1] / 36)].join(
        "/",
      );
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    });
    const templates = [body(false), body(true)];
    for (const rows of groups.values()) {
      const geo = templates[+rows[0][2]].clone(),
        m = new T.InstancedMesh(geo, material, rows.length);
      const attrs = {
        fabric: [],
        skinTone: [],
        khaki: [],
        cap: [],
        traits: [],stepAside: [],
      };
      rows.forEach(([x, z, seat, angle, y], i) => {
        const size = 0.9 + 0.17 * rnd();
        obj.position.set(x, y - 0.024, z);
        obj.rotation.set(0, angle + (rnd() - 0.5) * 0.49, 0);
        obj.scale.set(0.91 + rnd() * 0.2, size, size);
        obj.updateMatrix();
        m.setMatrixAt(i, obj.matrix);
        people.set(rows[i],{m,i,home:obj.matrix.clone(),scale:obj.scale.clone()});
        attrs.stepAside.push(0,0,1);
        for (let [k, col] of [
          ["fabric", pick(shirts)],
          ["skinTone", pick(skin)],
          ["khaki", pick(pants)],
          [
            "cap",
            rnd() < 0.34
              ? pick([0x006943, 0x006747, 0x08734d])
              : rnd() < 0.7
                ? 0xfaf9f4
                : pick(shirts),
          ],
        ])
          attrs[k].push(...new T.Color(col).toArray());
        attrs.traits.push(rnd(), rnd(), rnd());
      });
      for (let k in attrs)
        geo.setAttribute(
          k,
          new T.InstancedBufferAttribute(new Float32Array(attrs[k]), 3),
        );
      m.computeBoundingSphere();
      m.boundingSphere.radius += 14;
      world.add(m);
    }
    return function animate(level, time, age = 0, moving=new Map()) {
      if(previous.size||moving.size){
        for(const p of previous)if(!moving.has(p)){
          const {m,i,home}=people.get(p);
          m.setMatrixAt(i,home);
          m.geometry.attributes.stepAside.setXYZ(i,0,0,1);
          m.geometry.attributes.stepAside.needsUpdate=m.instanceMatrix.needsUpdate=true;
        }
        for(const [p,state] of moving){
          const {m,i,scale}=people.get(p);
          const {x,z,angle,rise,step,opacity}=state;
          const ground=c.height(x,z),lift=(p[4]-c.height(p[0],p[1]))*(1-rise);
          obj.position.set(x,ground+lift-.024+.046*Math.abs(step),z);
          obj.rotation.set(0,angle,-step*.034);obj.scale.copy(scale);obj.updateMatrix();
          m.setMatrixAt(i,obj.matrix);
          m.geometry.attributes.stepAside.setXYZ(i,p[2]?rise:0,step,opacity);
          m.geometry.attributes.stepAside.needsUpdate=m.instanceMatrix.needsUpdate=true;
        }
        previous=new Set(moving.keys());
      }
      uniforms.clock.value = time;
      uniforms.age.value = age;
      uniforms.response.value = level;
    };
  }
  function contact(ctx, out, put, sand) {
    if (!ctx || !out) return;
    const now = ctx.currentTime,
      buf = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * 0.26),
        ctx.sampleRate,
      ),
      v = buf.getChannelData(0);
    for (let j = 0; j < v.length; j++) {
      let t = j / ctx.sampleRate,
        attack = t - 0.069;
      let swoosh = put
        ? 0
        : Math.exp(-Math.pow((t - 0.054) / 0.022, 2)) * (sand ? 0.28 : 0.12);
      v[j] = (Math.random() - 0.5) * swoosh;
      if (attack >= 0)
        v[j] +=
          (Math.random() - 0.5) *
            Math.exp(-attack * (sand ? 26 : put ? 190 : 90)) *
            (put ? 0.27 : 0.85) +
          0.19 *
            Math.sin(attack * (put ? 5700 : 12500)) *
            Math.exp(-attack * 64);
    }
    const src = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    src.buffer = buf;
    f.frequency.value = put ? 1450 : sand ? 3400 : 6800;
    src.connect(f);
    f.connect(out);
    src.start(now, put ? 0.069 : 0);
  }
  return { atlas, loadAudio, play, reaction, gallery, contact };
})();
if (typeof module !== "undefined") module.exports = Park;
