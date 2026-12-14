function View(canvas) {
  const T = THREE,
    { sin, cos, abs, max, min, hypot, PI } = Math;
  const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 0.035, 650);
  renderer.setPixelRatio(min(devicePixelRatio, 1.55));
  scene.background = new T.Color(0xc8e5f2);
  scene.fog = new T.FogExp2(0xd8e8e1, 0.00185);
  let seed = 22,
    rnd = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function texture(w, h, fn) {
    let cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    fn(cv.getContext("2d"), w, h);
    let tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  let turf = texture(512, 512, (g, w, h) => {
    let im = g.createImageData(w, h);
    for (let j = 0; j < im.data.length; j += 4) {
      let n = 170 + 85 * rnd();
      im.data.set([n, n, n - 7, 255], j);
    }
    g.putImageData(im, 0, 0);
    for (let j = 0; j < 38000; j++) {
      g.fillStyle = rnd() < 0.5 ? "#47542130" : "#ffffbb35";
      g.fillRect(rnd() * w, rnd() * h, 0.7, 2 + rnd() * 3);
    }
  });
  turf.wrapS = turf.wrapT = T.RepeatWrapping;
  turf.anisotropy = 8;
  function botanical(x, y, w, h) {
    const map = texture(w, h, () => {});
    function paint() {
      map.image.getContext("2d").drawImage(Park.atlas, x, y, w, h, 0, 0, w, h);
      map.needsUpdate = true;
    }
    if (Park.atlas.complete && Park.atlas.naturalWidth) paint();
    else Park.atlas.addEventListener("load", paint, { once: true });
    return map;
  }
  let pine = botanical(75, 0, 450, 628),
    oak = botanical(625, 0, 629, 627),
    pink = botanical(0, 685, 612, 463),
    white = botanical(635, 746, 619, 381);
  let maps = [pine, pine, pine, oak],
    flowers = [pink, pink, white];
  const grain = texture(512, 256, (g, w, h) => {
    g.fillStyle = "#8e5732";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 1600; j++) {
      const y = rnd() * h,
        k = rnd() * 4,
        r = rnd();
      g.strokeStyle = r < 0.55 ? "rgba(52,21,8,.38)" : "rgba(239,184,103,.34)";
      g.lineWidth = 0.3 + rnd() * 1.8;
      g.beginPath();
      for (let x = 0; x <= w; x += 5)
        g.lineTo(
          x,
          y +
            k * sin(x * 0.023 + y * 0.08) +
            4 * sin(x * 0.011 + y * 0.02) +
            rnd() * 0.9,
        );
      g.stroke();
    }
  });
  const cut = texture(256, 256, (g, w, h) => {
    g.fillStyle = "#83502c";
    g.fillRect(0, 0, w, h);
    for (let j = 116; j > 0; j -= 9) {
      g.fillStyle = j % 2 ? "#efc58e" : "#965526";
      g.beginPath();
      for (let a = 0; a <= 6.32; a += 0.055) {
        const r = j + sin(a * 5 + j * 0.03) * 2 + rnd();
        g.lineTo(128 + r * cos(a), 128 + r * sin(a));
      }
      g.fill();
    }
  });
  const masonry = texture(768, 512, (g, w, h) => {
    g.fillStyle = "#4b483d";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) {
      let x0 = -rnd() * 70;
      while (x0 < w) {
        const len = 32 + rnd() * 75,
          y = j * 32,
          m = 98 + rnd() * 89;
        g.fillStyle = "rgb(" + [m + 9, m + 3, m - 7] + ")";
        g.beginPath();
        g.moveTo(x0 + 4, y + 1);
        g.lineTo(x0 + len - 4, y + 1);
        g.lineTo(x0 + len - 1, y + 7);
        g.lineTo(x0 + len - 1, y + 28);
        g.lineTo(x0 + len - 5, y + 31);
        g.lineTo(x0 + 2, y + 29);
        g.lineTo(x0 + 1, y + 7);
        g.closePath();
        g.fill();
        g.fillStyle = "#fff8cc44";
        g.fillRect(x0 + 4, y + 1, len - 7, 2);
        x0 += len;
      }
    }
    for (let i = 0; i < 85000; i++) {
      g.fillStyle = rnd() < 0.5 ? "#fffddb33" : "#18171043";
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2);
    }
  });
  masonry.wrapS = masonry.wrapT = T.RepeatWrapping;
  masonry.anisotropy = 4;
  const dimples = texture(768, 384, (g, w, h) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++)
      for (let j = 0; j < 44; j++) {
        const x = ((j + (i % 2) * 0.5) * w) / 44,
          y = ((i + 0.5) * h) / 22;
        let d = g.createRadialGradient(x, y, 0, x, y, 8);
        d.addColorStop(0, "#555");
        d.addColorStop(1, "#fff");
        g.fillStyle = d;
        g.fillRect(x - 8, y - 8, 16, 16);
      }
  });
  let recover,previousTime=0;
  const mainLane={value:new T.Vector4()},shotLane={value:new T.Vector4()},opening={value:0};
  // Clip only the obstructing portion of a billboard, rope or stand.
  function windowMaterial(shader, foliage=false){
    Object.assign(shader.uniforms,{mainLane,shotLane,opening});
    const common=`
      uniform vec4 mainLane,shotLane;
      uniform float opening;
      varying vec3 recoveryPosition;
      float laneDist(vec2 x,vec4 ends){
        vec2 d=ends.zw-ends.xy;
        float t=clamp(dot(x-ends.xy,d)/max(.0001,dot(d,d)),0.,1.);
        return length(x-ends.xy-t*d);
      }
      float laneGap(vec2 p){return min(laneDist(p,mainLane),laneDist(p,shotLane));}
    `;
    shader.vertexShader=common+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 rp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        rp=instanceMatrix*rp;
      #endif
      recoveryPosition=(modelMatrix*rp).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader=common+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(opening>.001){
        float d=laneGap(recoveryPosition.xz);
        d+=.13*sin(dot(recoveryPosition,vec3(4.,2.,3.)))+.085*cos(dot(recoveryPosition,vec3(-2.,5.,6.)));
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(d<opening*(${foliage?'1.08+.46*noise':'2.5'}))discard;
      }
    `);
  }
  function clearable(mesh){
    mesh.material.onBeforeCompile=shader=>windowMaterial(shader);
    return mesh;
  }
  let crowd,
    waterCamera = new T.PerspectiveCamera(),
    reflected = new T.WebGLRenderTarget(768, 432),
    mirrorStamp = -1;
  const clipPlane = new T.Plane(VECTOR(), 1.42);
  function VECTOR() {
    return new T.Vector3(0, 1, 0);
  }
  let skyMap = texture(2048, 512, (g, w, h) => {
    let grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#427fb7");
    grad.addColorStop(0.7, "#93c9ec");
    grad.addColorStop(1, "#e6f3ef");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      let x = rnd() * w,
        y = rnd() * 440;
      for (let j = 0; j < 68; j++) {
        g.fillStyle = "rgba(255,255,255,.055)";
        g.beginPath();
        g.ellipse(
          x + rnd() * 190,
          y + rnd() * 14,
          6 + rnd() * 42,
          2 + rnd() * 10,
          0,
          0,
          PI * 2,
        );
        g.fill();
      }
    }
  });
  let sky = new T.Mesh(
    new T.CylinderGeometry(410, 410, 290, 64, 1, true),
    new T.MeshBasicMaterial({ map: skyMap, side: T.BackSide, fog: false }),
  );
  scene.add(sky);
  let world, c, ball, shadow, stick, flag, grid, aimLine, water, trail, wx;
  function mesh(geo, color, x, y, z, parent = world) {
    let m = new T.Mesh(
      geo,
      typeof color === "object"
        ? color
        : new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function box(x, y, z, w, h, d, color) {
    return mesh(new T.BoxGeometry(w, h, d), color, x, y, z);
  }
  function line(points, color, width = 0.6, parent = world) {
    let m = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color, transparent: true, opacity: width }),
    );
    parent.add(m);
    return m;
  }
  const V = (...args) => new T.Vector3(...args);
  let lineBall = null,
    lineAim = NaN;
  function build(course, weather) {
    if (
      world &&
      c.i === course.i &&
      c.tee === course.tee &&
      c.start.x === course.start.x &&
      c.pin.x === course.pin.x &&
      c.pin.z === course.pin.z
    ) {
      c = course;
      wx = weather;
      return;
    }
    lineBall = null;
    if (world) {
      flag?.material.map?.dispose();
      scene.remove(world);
      world.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose();
      });
    }
    world = new T.Group();
    scene.add(world);
    c = course;
    wx = weather;
    seed = 875 + c.i;
    let { height: H, pin: P, tee } = c;
    const i = c.i,
      layout = Landscape.plan(c, rnd),
      masks = [];
    recover=Recovery.controller(c,layout);
    const shadeMap = document.createElement("canvas");
    shadeMap.width = 660;
    shadeMap.height = (tee + 170) * 3;
    const pen = shadeMap.getContext("2d", { willReadFrequently: true });
    pen.scale(3, 3);
    pen.translate(110, 90);
    for (const [x, z, w, h] of [...layout.trees, ...layout.bloom]) {
      for (let j = 0; j < 12; j++) {
        const r = w * (0.14 + 0.13 * rnd());
        pen.fillStyle = "rgba(0,0,0,.35)";
        pen.beginPath();
        pen.ellipse(
          x + h * 0.49 + (rnd() - 0.5) * w * 0.88,
          z + h * 0.18 + (rnd() - 0.5) * w * 0.7,
          r,
          r * 0.71,
          0.37,
          0,
          2 * PI,
        );
        pen.fill();
      }
    }
    for (const [x, z] of layout.gallery) {
      pen.fillStyle = "#0006";
      pen.beginPath();
      pen.ellipse(x + 0.43, z + 0.14, 0.78, 0.27, 0.32, 0, PI * 2);
      pen.fill();
    }
    const shadows = pen.getImageData(
      0,
      0,
      shadeMap.width,
      shadeMap.height,
    ).data;
    function sampleShade(x, z) {
      return (
        shadows[
          (Math.floor((z + 90) * 3) * 660 + Math.floor((x + 110) * 3)) * 4 + 3
        ] / 255 || 0
      );
    }
    let xs = [],
      zs = [];
    for (
      let x = -110;
      x < 110;
      x += abs(x) < 23 ? 0.34 : abs(x) < 42 ? 1.1 : 2.4
    )
      xs.push(x);
    for (
      let z = -90;
      z < tee + 56;
      z +=
        abs(z) < 24
          ? 0.34
          : abs(z - tee) < 18
            ? 0.84
            : i === 2 && z < 54
              ? 0.56
              : i === 3 && z < 150
                ? 1.35
                : 2.35
    )
      zs.push(z);
    let geom = new T.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1),
      pos = geom.attributes.position,
      colors = [];
    let pal = {
      Green: 0xa8c473,
      Fringe: 0x65903d,
      Fairway: 0x75a148,
      Bunker: 0xfff1ce,
      Rough: 0x466c2e,
      Tee: 0x86ae49,
      Water: 0x547632,
    };
    // Terrain lighting only. Sample each vertex height once, with centered
    // differences from adjacent vertices. The scoring surface is unchanged.
    const elevations = new Float32Array(pos.count),
      stride = xs.length;
    for (let j = 0; j < pos.count; j++)
      elevations[j] = H(xs[j % stride], zs[Math.floor(j / stride)]);
    for (let j = 0; j < pos.count; j++) {
      let x = xs[j % xs.length],
        z = zs[Math.floor(j / xs.length)],
        h = elevations[j],
        ix = j % stride,
        iz = Math.floor(j / stride),
        sx =
          ix > 0 && ix < stride - 1
            ? (elevations[j + 1] - elevations[j - 1]) /
              (xs[ix + 1] - xs[ix - 1])
            : 0,
        sz =
          iz > 0 && iz < zs.length - 1
            ? (elevations[j + stride] - elevations[j - stride]) /
              (zs[iz + 1] - zs[iz - 1])
            : 0,
        l = c.lie(x, z),
        col = new T.Color(pal[l]);
      if (i === 2 && x < -40 && z > 34) {
        if (hypot((x + 62) / 15, (z - 58) / 16) < 1) col.setHex(0xb3ca7e);
        if (hypot((x + 45) / 5, (z - 54) / 8) < 1) col.setHex(0xfff7df);
      }
      let shade =
        1.06 +
        0.038 * sin(x * 0.32 + z * 0.25) * sin(z * 0.17) +
        0.04 * sin(x * 0.11 - z * 0.19) +
        0.035 * rnd() +
        Golf.clamp(0.74 * sx - 0.51 * sz, -0.36, 0.38);
      if (l === "Green")
        shade *=
          1 +
          0.024 * Math.tanh(6 * sin(0.63 * x + 0.4 * z)) +
          0.021 * cos(0.73 * z - 0.37 * x);
      else if (l === "Bunker") shade = 1.29 + 0.2 * sx - 0.12 * sz;
      else if (l === "Fringe") shade *= 0.91;
      else {
        shade *= 1 + 0.048 * Math.tanh(6 * sin(0.39 * z - 0.12 * x));
        const shadow = sampleShade(x, z);
        shade *= 1 - 0.44 * shadow;
        if (shadow > 0.25) {
          col.r *= 0.91;
          col.b *= 1.17;
        }
        if (l === "Tee") shade *= 1.05 + 0.04 * Math.tanh(5 * sin(x * 1.35));
        if (l === "Rough") shade *= 0.92 + 0.08 * sin(x * 0.29 + z * 0.16);
      }
      if (z < -35) h += min(6, (-35 - z) * 0.18);
      if (c.shore(x, z) > 0 && h <= -1.42) h = -1.38;
      masks.push(
        c.sand(x, z),
        c.green(x, z),
        c.shore(x, z),
        Golf.clamp(1 + 0.84 * sx - 0.66 * sz, 0.57, 1.25),
      );
      pos.setXYZ(j, x, h, z);
      geom.attributes.uv.setXY(j, x / 2.6, z / 2.6);
      colors.push(...col.multiplyScalar(shade).toArray());
    }
    geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geom.setAttribute("mask", new T.Float32BufferAttribute(masks, 4));
    const surface = new T.MeshBasicMaterial({
      vertexColors: true,
      map: turf,
      side: T.DoubleSide,
    });
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.cupCenter = { value: new T.Vector2(P.x, P.z) };
      shader.vertexShader =
        "attribute vec4 mask;varying vec4 m;varying vec2 ground;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n m=mask;ground=position.xz;",
        );
      shader.fragmentShader =
        "uniform vec2 cupCenter;varying vec4 m;varying vec2 ground;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        if(distance(ground,cupCenter)<.05903) discard;
        float grain=texture2D(map,ground*.123).r;
        float fleck=sin(ground.x*1.35+ground.y*.41)*cos(ground.y*1.04-ground.x*.27);
        if(m.x<1.09){
          float lip=smoothstep(.95,1.,m.x);
          vec3 sand=vec3(1.,.954,.824)*(.936+.079*grain+.022*fleck+.012*sin(ground.x*10.+ground.y*9.));
          sand*=(1.-.2*lip)*(.92*m.w+.08);
          diffuseColor.rgb=mix(sand,vec3(.097,.206,.041)*(.79+grain*.3),smoothstep(.996,1.012,m.x));
        }
        if(m.y<1.12){
          float collar=smoothstep(.995,1.005,m.y);
          float stripe=clamp(6.*sin(.77*ground.x+.48*ground.y),-1.,1.);
          float crosscut=clamp(5.*sin(.67*ground.y-.49*ground.x),-1.,1.);
          vec3 putting=vec3(.35,.51,.139)*(.93+.15*grain+.019*fleck+.042*stripe+.023*crosscut)*pow(m.w,1.42);
          diffuseColor.rgb=mix(putting,vec3(.151,.288,.059)*(.86+.2*grain),collar)*(.78+.23*texture2D(map,ground*.59).r);
        }
        if(m.z<1.1)diffuseColor.rgb*=mix(vec3(.33,.36,.24),vec3(1.),smoothstep(.05,.97,m.z));
      `,
        );
    };
    mesh(geom, surface, 0, 0, 0);
    water = null;
    if (c.i >= 2) {
      water = mesh(
        new T.PlaneGeometry(218, 204),
        new T.ShaderMaterial({
          uniforms: {
            time: { value: 0 },
            reflection: { value: reflected.texture },
          },
          vertexShader: `varying vec3 p; varying vec4 projected; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projected=projectionMatrix*viewMatrix*vec4(p,1.);}`,
          fragmentShader: `varying vec3 p;varying vec4 projected; uniform float time;uniform sampler2D reflection;
        void main(){
          float v=sin(14.*p.z+sin(p.x*2.+time)+time)+.55*sin(35.*p.z+p.x*1.8-time)+.36*sin(76.*p.z+p.x*4.);
          vec2 uv=projected.xy/projected.w*.5+.5;
          float f=abs(normalize(cameraPosition-p).y);
          vec3 refl=texture2D(reflection,vec2(uv.x+.002*v,1.-uv.y+.006*v)).rgb;
          vec3 col=mix(${c.i === 2 ? "vec3(.013,.055,.032)" : "vec3(.024,.12,.16)"},refl,.76-.41*f)+vec3(.016,.027,.04)*(.4+v*.12);
          gl_FragColor=vec4(col+smoothstep(1.68,1.9,v)*.34,1.);
          #include <colorspace_fragment>
        }`,
        }),
        0,
        -1.42,
        61,
      );
      water.rotation.x = -PI / 2;
      mirrorStamp = -1;
    }
    function grove(list, textures) {
      let sets = textures.map(() => []);
      for (let [x, z, w, h] of list)
        sets[
          textures === maps && c.i === 3 && h >= 22
            ? 0
            : Math.floor(rnd() * sets.length)
        ].push([x, z, w, h]);
      sets.forEach((set, i) => {
        let tree = new T.InstancedMesh(
            new T.PlaneGeometry(1, 1,textures===flowers?10:1,textures===flowers?5:1),
            new T.MeshBasicMaterial({
              map: textures[i],
              alphaTest: 0.42,
              side: T.DoubleSide,
            }),
            set.length,
          ),
          obj = new T.Object3D();
        tree.material.customProgramCacheKey=()=>textures===flowers?"azalea-clear":"pine-clear";
        tree.material.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace(
              "#include <begin_vertex>",
              `
            vec3 center=instanceMatrix[3].xyz;
            vec3 toward=normalize(vec3(cameraPosition.x-center.x,0.,cameraPosition.z-center.z));
            vec3 right=vec3(toward.z,0.,-toward.x);
            vec3 transformed=vec3(position.x*length(instanceMatrix[0].xyz)*right.x,position.y*instanceMatrix[1].y,position.x*length(instanceMatrix[0].xyz)*right.z)+center;
          `,
            )
            .replace(
              "#include <project_vertex>",
              `
            recoveryPosition=transformed;
            vec4 mvPosition = viewMatrix*vec4(transformed,1.);
            gl_Position=projectionMatrix*mvPosition;
          `,
            );
          windowMaterial(shader,true);
          if(textures===flowers)shader.vertexShader=shader.vertexShader.replace('recoveryPosition=transformed;',`
            if(opening>.001){
              vec2 axis=normalize(mainLane.zw-mainLane.xy);
              vec2 side=vec2(-axis.y,axis.x);
              float weight=opening*(1.-smoothstep(.85,2.55,laneGap(transformed.xz)))*smoothstep(-.5,.32,position.y);
              transformed.xz+=side*sign(dot(transformed.xz-mainLane.xy,side))*.84*weight;
              transformed.y-=weight*.42;
            }
            recoveryPosition=transformed;`);
        };
        set.forEach(([x, z, w, h], j) => {
          obj.position.set(
            x,
            H(x, z) + min(6, max(0, (-35 - z) * 0.18)) + h * 0.472 - 0.09,
            z,
          );
          obj.rotation.y =
            (rnd() - 0.5) * 0.88 + (z > 20 && abs(x) > 25 ? 1.25 : 0);
          obj.scale.set(
            textures === maps
              ? c.i === 3 && h >= 22
                ? w
                : max(w, h * 0.55)
              : w,
            h,
            1,
          );
          obj.updateMatrix();
          tree.setMatrixAt(j, obj.matrix);
          tree.setColorAt(j, new T.Color().setScalar(0.56 + rnd() * 0.7));
        });
        world.add(tree);
      });
    }
    grove(layout.trees, maps);
    grove(layout.bloom, flowers);
    if (c.i === 2) {
      // Both crossings follow the bend in the creek. The three barrel vaults
      // share the same arch profile as the exposed masonry on either face.
      for (const { x, z, run, skew, width, rise } of Landscape.crossings) {
        const point = (u, v, h) => [x + skew * u + v, h, z + u];
        const arch = (u) => {
          const a = Math.abs(u - 4 * Math.round(u / 4));
          return (
            -1.83 +
            (Math.abs(u) < 6 && a < 1.83
              ? (rise + 0.89) * Math.sqrt(Math.max(0, 1 - (a / 1.83) ** 2))
              : 0)
          );
        };
        const deck = (u) => -0.46 + (rise + 0.46) * cos((u * PI) / run);
        function face(a, b, tint, grass = false) {
          const pos = [],
            uv = [],
            idx = [];
          const N = 360;
          for (let j = 0; j <= N; j++) {
            const u = run * (j / N - 0.5);
            for (const [v, o] of [a, b]) {
              const h = o == null ? arch(u) : deck(u) + o;
              pos.push(...point(u, v, h));
              uv.push(u / 5, (a[0] === b[0] ? h : v) / 3);
            }
            const k = 2 * j;
            if (j) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
          }
          const geo = new T.BufferGeometry();
          geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
          geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
          geo.setIndex(idx);
          mesh(
            geo,
            new T.MeshBasicMaterial({
              map: grass ? turf : masonry,
              color: tint,
              side: T.DoubleSide,
            }),
            0,
            0,
            0,
          );
        }
        face([-width, 0], [width, 0], 0x9ab557, true);
        face([-width, null], [width, null], 0x393938);
        for (let sign of [-1, 1]) {
          let edge = sign * width,
            inside = sign * (width - 0.17);
          face([edge, null], [edge, 0.13], 0x989592);
          face([inside, 0], [inside, 0.13], 0x777766);
          face([edge, 0.13], [inside, 0.13], 0xd3cdb4);
        }
      }
      // Recessed green observation shelter above the two rear bunkers.
      const y = H(1, -20);
      box(1, y + 1, -20, 3.2, 2, 2.5, 0x195842);
      box(1, y + 1.36, -18.72, 2.9, 0.93, 0.05, 0x102c28);
      mesh(
        new T.CylinderGeometry(0.12, 2.79, 0.79, 4),
        0x227959,
        1,
        y + 2.35,
        -20,
      ).rotation.y = PI / 4;
    }
    let py = H(P.x, P.z);
    // Local yards. A 4.25-inch opening, a painted edge and a recessed liner.
    const cup = new T.Group(),
      R = 4.25 / 72,
      depth = 0.116;
    world.add(cup);
    const [gx, gz] = c.slope(P.x, P.z);
    cup.position.set(P.x, py, P.z);
    cup.quaternion.setFromUnitVectors(V(0, 1, 0), V(-gx, 1, -gz).normalize());
    const lining = new T.CylinderGeometry(R, R, depth, 64, 1, true);
    const shade = [];
    for (let j = 0; j < lining.attributes.position.count; j++) {
      const u = lining.attributes.uv.getY(j);
      const l =
        (0.1 + 0.9 * u) *
        (0.89 + 0.11 * cos(2 * PI * lining.attributes.uv.getX(j)));
      shade.push(l, l, l * 0.98);
    }
    lining.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
    mesh(
      lining,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
      0,
      0.001 - depth / 2,
      0,
      cup,
    );
    mesh(
      new T.RingGeometry(R - 0.001, R + 0.004, 72),
      0xfffef7,
      0,
      0.001,
      0,
      cup,
    ).rotation.x = -PI / 2;
    const base = new T.Shape();
    base.absarc(0, 0, R, 0, 2 * PI, false);
    for (let j = 0; j < 3; j++) {
      const drain = new T.Path(),
        a = (2 * PI * j) / 3;
      drain.absarc(0.033 * sin(a), 0.033 * cos(a), 0.009, 0, 2 * PI, true);
      base.holes.push(drain);
    }
    mesh(
      new T.ShapeGeometry(base, 32),
      0x8e9692,
      0,
      -0.113,
      0,
      cup,
    ).rotation.x = -PI / 2;
    mesh(new T.CircleGeometry(R, 64), 0x111915, 0, -0.118, 0, cup).rotation.x =
      -PI / 2;
    mesh(
      new T.CylinderGeometry(0.014, 0.017, 0.026, 28),
      0x343c38,
      0,
      -0.1,
      0,
      cup,
    );
    stick = new T.Group();
    world.add(stick);
    stick.position.set(P.x, py, P.z);
    let flagShade = [];
    for (let j = 0; j <= 20; j++) {
      let x = P.x + j * 0.076,
        z = P.z + j * 0.042;
      flagShade.push(V(x - P.x, H(x, z) - py + 0.003, z - P.z));
    }
    line(flagShade, 0x274012, 0.44, stick);
    const pole = (r1, r2, y, h, color, metalness = 0) =>
      mesh(
        new T.CylinderGeometry(r1, r2, h, 24),
        new T.MeshStandardMaterial({
          color,
          metalness,
          roughness: metalness ? 0.32 : 0.52,
        }),
        0,
        y + h / 2,
        0,
        stick,
      );
    pole(0.009, 0.011, -0.09, 0.13, 0xb6bcb7, 0.44);
    pole(0.008, 0.008, 0.04, 0.39, 0x1b2826);
    pole(0.011, 0.008, 0.43, 1.46, 0xfffdf3);
    pole(0.008, 0.011, 1.89, 0.64, 0xfffef9);
    pole(0.012, 0.012, 1.96, 0.03, 0xb99350, 0.34);
    pole(0.016, 0.016, 2.52, 0.024, 0xc6a45b, 0.42);
    mesh(new T.SphereGeometry(0.019, 16, 12), 0xe1bc59, 0, 2.55, 0, stick);
    const weave = texture(512, 320, (g, w, h) => {
      let fill = g.createLinearGradient(0, 0, w, h);
      fill.addColorStop(0, "#ffdd32");
      fill.addColorStop(0.5, "#ffcc09");
      fill.addColorStop(1, "#efaf04");
      g.fillStyle = fill;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff15";
      for (let j = 0; j < 320; j += 3) g.fillRect(0, j, w, 1);
      g.strokeStyle = "#ab6d2788";
      g.setLineDash([4, 3]);
      g.lineWidth = 2;
      g.strokeRect(14, 7, w - 21, h - 14);
      g.fillStyle = "#ffe16b";
      g.fillRect(0, 0, 12, h);
      g.font = "bold 194px Georgia";
      g.fillStyle = "#a92719";
      g.textAlign = "center";
      g.fillText(c.number, 264, 226);
    });
    flag = mesh(
      new T.PlaneGeometry(0.84, 0.53, 24, 7),
      new T.MeshStandardMaterial({
        map: weave,
        side: T.DoubleSide,
        roughness: 0.96,
        emissive: 0x402c00,
      }),
      0,
      2.255,
      0,
      stick,
    );
    flag.geometry.translate(0.42, 0, 0);
    for (let s of [-1, 1]) {
      let x = c.start.x + s * 2.86,
        h = H(x, tee);
      let marker = mesh(
        new T.CylinderGeometry(0.142, 0.148, 0.49, 32, 1, true),
        new T.MeshStandardMaterial({ map: grain, roughness: 0.86 }),
        x,
        h + 0.068,
        tee,
      );
      marker.rotation.set(PI / 2, s * 0.16, 0, "YXZ");
      marker.geometry.attributes.uv.array.forEach((v, i, arr) => {
        if (i % 2 === 0) {
          arr[i] = arr[i + 1];
          arr[i + 1] = v;
        }
      });
      const end = mesh(
        new T.CircleGeometry(0.143, 32),
        new T.MeshStandardMaterial({ map: cut, roughness: 0.86 }),
        x + s * 0.04,
        h + 0.068,
        tee + 0.25,
      );
      end.rotation.y = s * 0.16;
      const foot = mesh(
        new T.CircleGeometry(1, 28),
        new T.MeshBasicMaterial({
          color: 0x101f10,
          transparent: true,
          opacity: 0.55,
        }),
        x + 0.08,
        h + 0.011,
        tee + 0.04,
      );
      foot.rotation.x = -PI / 2;
      foot.scale.set(0.22, 0.31, 1);
    }
    for (let [x, y, z, w] of layout.stands) {
      clearable(box(x, y - 0.09, z, w, 0.18, 1, 0x225344));
      clearable(box(x, y - 0.59, z, w, 1, 0.94, 0x103b2f));
    }
    const posts = [];
    for (let [x, z, X, Z] of layout.ropes) {
      const steps = Math.ceil(hypot(x - X, z - Z) / 4.6),
        points = [];
      for (let j = 0; j <= steps * 4; j++) {
        const f = j / (steps * 4),
          a = x + (X - x) * f,
          b = z + (Z - z) * f,
          h = H(a, b);
        if (j % 4 === 0) posts.push([a, h, b]);
        points.push(V(a, h + 0.78 - 0.075 * sin((PI * (j % 4)) / 4), b));
      }
      clearable(line(points, 0xfff1ca, 0.66));
    }
    const sticks = new T.InstancedMesh(
      new T.CylinderGeometry(0.027, 0.031, 0.88, 5),
      new T.MeshBasicMaterial({ color: 0x164331 }),
      posts.length,
    );
    posts.forEach(([a, h, b], j) =>
      sticks.setMatrixAt(j, new T.Matrix4().makeTranslation(a, h + 0.41, b)),
    );
    world.add(clearable(sticks));
    crowd = Park.gallery(T, world, c, rnd, layout.gallery);
    crowd(0, 0);
    // Fine triangular blades around the tee in the near field.
    const blades = [],
      tints = [];
    const padH = H(c.start.x, tee);
    for (let j = 0; j < 34000; j++) {
      const x = c.start.x + (rnd() - 0.5) * 14,
        z = tee + (rnd() - 0.5) * 13,
        h = padH,
        len = 0.008 + rnd() * 0.017;
      if (hypot(x - c.start.x, z - tee) < 0.14) continue;
      blades.push(
        x - 0.008,
        h - 0.003,
        z,
        x + 0.008,
        h - 0.003,
        z,
        x + len * 0.45,
        h + len,
        z - 0.009,
      );
      let col = new T.Color(0x698f39).multiplyScalar(0.32 + rnd() * 0.77);
      tints.push(
        ...col.toArray(),
        ...col.toArray(),
        ...col.multiplyScalar(1.86).toArray(),
      );
    }
    let bladeGeo = new T.BufferGeometry();
    bladeGeo.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
    bladeGeo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
    mesh(
      bladeGeo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      0,
      0,
      0,
    );
    ball = mesh(
      new T.SphereGeometry(1, 26, 18),
      new T.MeshStandardMaterial({
        roughness: 0.53,
        bumpMap: dimples,
        bumpScale: 0.006,
      }),
      0,
      0,
      0,
    );
    shadow = mesh(
      new T.CircleGeometry(1, 24),
      new T.MeshBasicMaterial({
        color: 0x192609,
        transparent: true,
        opacity: 0.48,
      }),
      0,
      0,
      0,
    );
    shadow.rotation.x = -PI / 2;
    const lines = [];
    for (let k = -22; k <= 22; k++)
      for (let axis of [0, 1]) {
        let prev = null;
        for (let q = -88; q <= 88; q++) {
          const x = axis ? k : q / 4,
            z = axis ? q / 4 : k;
          if (c.green(x, z) >= 1.08) {
            prev = null;
            continue;
          }
          const point = V(x, H(x, z) + 0.026, z);
          if (prev) lines.push(prev, point);
          prev = point;
        }
      }
    grid = new T.LineSegments(
      new T.BufferGeometry().setFromPoints(lines),
      new T.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.37,
      }),
    );
    world.add(grid);
    let dots = [];
    for (let x = -22; x < 23; x++)
      for (let z = -22; z < 23; z++)
        if (c.green(x, z) < 1) dots.push([x, z, ...c.slope(x, z)]);
    let flow = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(new Float32Array(dots.length * 3), 3),
      ),
      new T.PointsMaterial({ color: 0xffffac, size: 0.055 }),
    );
    grid.add(flow);
    grid.userData = { flow, dots };

    function dynamicLine(capacity, color, opacity) {
      const m = line([], color, opacity);
      m.frustumCulled = false;
      m.geometry.setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(3 * capacity), 3).setUsage(
          T.DynamicDrawUsage,
        ),
      );
      m.geometry.setDrawRange(0, 0);
      return m;
    }
    aimLine = dynamicLine(65, 0xfffaac, 0.96);
    trail = dynamicLine(25, 0xfffff8, 0.9);
  }
  scene.add(new T.HemisphereLight(0xffffff, 0x9eac86, 1.7));
  let sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-4, 7, 2);
  scene.add(sun);
  function render(b, aim, flight, over, stamp, fly, settle=false) {
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    cam.aspect = w / h;
    let time = stamp * 0.001,
      H = c.height,
      P = c.pin,
      dist = c.distance(b),
      theta = c.angle(b),
      put = c.info(b).put,
      short = dist < 38,
      dir = theta + aim * Golf.rad;
    let [x, y, z] = flight ? flight.xyz : [b.x, H(b.x, b.z), b.z],
      ground = H(x, z);
    let dx = sin(theta),
      dz = -cos(theta),
      mobile = w < h;
    let back = put ? 2.7 : short ? 4.8 : [13.6, 18.8, 13.4, 14.2][c.i],
      up = put ? 1.05 : short ? 1.48 : [2.17, 5.1, 2.13, 2.56][c.i];
    cam.fov = put ? 46 : short ? 40 : mobile ? 38 : 29;
    cam.position.set(b.x - dx * back, H(b.x, b.z) + up, b.z - dz * back);
    let tilt = Math.tan(
      Math.atan(up / back) -
        Math.atan(
          (put ? (mobile ? 0.19 : 0.3) : mobile ? 0.15 : 0.205) *
            Math.tan((cam.fov * PI) / 360),
        ),
    );
    cam.lookAt(
      cam.position.x + dx * 10,
      cam.position.y - tilt * 10,
      cam.position.z + dz * 10,
    );
    if (b.z === c.tee && b.x === c.start.x) {
      Landscape.teeCamera(cam, c);
    }
    if (!put && b.z!==c.tee) {
      // Lift the recovery camera over high banks without moving the ball.
      let lift=0;
      for(let j=1;j<=12;j++){
        const f=j/12;
        lift=max(lift,(H(b.x-dx*back*f,b.z-dz*back*f)-H(b.x,b.z)+.045)/f-up);
      }
      if(lift>0){
        cam.position.y+=lift;
        cam.lookAt(b.x,H(b.x,b.z)+.15*(up+lift),b.z);
      }
    }
    if (flight && !put) {
      let f = Golf.clamp(flight.elapsed / 1.15, 0, 1);
      f = f * f * (3 - 2 * f);
      cam.position.lerp(V(x - dx * 9, max(y + 3, ground + 5), z - dz * 9), f);
      cam.lookAt(x, y + 1, z);
      cam.fov += (40 - cam.fov) * f;
    }
    if (flight?.zoom) {
      const amount = flight.zoom;
      const h = H(P.x, P.z),
        distToCup = hypot(x - P.x, z - P.z);
      const span = max(1.3, distToCup * (mobile ? 2.1 : 1.4));
      const focus = V((x + P.x) / 2, (h + y) / 2 + 0.04, (z + P.z) / 2);
      const close = V(
        focus.x + (dz * 0.52 - dx * 0.92) * span,
        focus.y + 0.74 * span,
        focus.z + (-dx * 0.52 - dz * 0.92) * span,
      );
      const target = cam
        .getWorldDirection(V())
        .multiplyScalar(put ? 2.8 : 9)
        .add(cam.position);
      cam.position.lerp(close, amount);
      cam.lookAt(target.lerp(focus, amount));
      cam.fov += ((mobile ? 52 : 41) - cam.fov) * amount;
    }
    // Frame the lip from above for the final roll. Pull the pin for the drop.
    if (flight?.r.sunk && !flight.reduced && !over) {
      const remain = flight.r.path.at(-1)[3] - flight.elapsed;
      const q = Golf.clamp(1 - remain / (put ? 0.62 : 0.84), 0, 1);
      const t = q * q * (3 - 2 * q);
      if (t > 0) {
        let focus = cam
          .getWorldDirection(V())
          .multiplyScalar(1.4)
          .add(cam.position);
        cam.position.lerp(
          V(
            P.x - 0.105 * dx + 0.034 * dz,
            H(P.x, P.z) + 0.51,
            P.z - 0.105 * dz - 0.034 * dx,
          ),
          t,
        );
        cam.lookAt(focus.lerp(V(P.x, H(P.x, P.z) - 0.018, P.z), t));
        cam.fov += (43 - cam.fov) * t;
      }
    }
    // Hold on the cup through the drop, then cut to a gallery-facing camera.
    if (flight?.cheer && !flight.reduced && flight.celebration > 0.53) {
      const [a, b, u, v] = [
        [-6, -15, -4, -28],
        [15, 1, 26, 3],
        [c.start.x + 2, c.tee - 25, c.start.x + 12, c.tee - 14],
        [-27, 13, -43, 15],
      ][c.i];
      const targetHeight =
        c.i === 2 ? H(u, v) + 1.34 : c.i === 0 ? 3.35 : H(u, v) + 1.37;
      cam.position.set(a, targetHeight + 0.33, b);
      cam.lookAt(u, targetHeight, v);
      cam.fov = (mobile ? 44 : 31) - min(3, (flight.celebration - 0.53) * 1.8);
    }
    if (over) {
      if (put) {
        const alt = max(5, dist * 2.55) / overview.zoom,
          cx = (b.x + P.x) / 2,
          cz = (b.z + P.z) / 2;
        cam.position.set(cx - dx * alt * 0.46, alt, cz - dz * alt * 0.46);
        cam.lookAt(cx, 0, cz);
        cam.fov = mobile ? 68 : 54;
      } else {
        const range = [62, 62, 55, 65][c.i] / min(1.2, cam.aspect);
        const a = overview.azimuth,
          rangeY = (range * 0.96) / overview.zoom;
        cam.position.set(
          rangeY * 0.61 * sin(a),
          rangeY,
          rangeY * 0.61 * cos(a),
        );
        cam.lookAt(0, 0, c.i === 2 ? 1.6 : 0);
        cam.fov = mobile ? 50 : 56;
      }
    }
    if (fly != null) {
      const q = fly * fly * (3 - 2 * fly),
        arc = sin(PI * q);
      const [side, finish, distance, peak, high, lookX, lookZ] = [
        [-12, 6, 52, 16, 10, 0, 3],
        [9, -7, 49, 11, 9, 1, 4],
        [-15, -6, 49, 15, 10, -1, 5],
        [-18, -15, 57, 14, 10, -2, 4],
      ][c.i];
      const extra = mobile
        ? max(8, [48, 46, 47, 48][c.i] / cam.aspect - distance - 9)
        : 0;
      const sweep = c.i === 2 ? arc * q * 1.6 : 0;
      const z = (c.tee + 34) * (1 - q) + q * (distance + extra);
      const x = c.start.x * (1 - q) + side * arc + finish * q;
      cam.position.set(
        x,
        (H(c.start.x, c.tee) + 13) * (1 - q) +
          (high + (mobile ? 16 : 0)) * q +
          arc * peak,
        z,
      );
      cam.lookAt(
        lookX * q - 14 * sweep,
        1.1 + arc * 1.75,
        lookZ * q + arc * 6 + 5 * sweep + (c.tee - 22) * (1 - q) ** 5,
      );
      cam.fov = (mobile ? 57 : 36) + arc * 9 + q * (mobile ? 2 : 4);
    }
    if (fly != null && overview.angle === "tee") {
      Landscape.teeCamera(cam, c, true);
    } else if (fly != null && overview.angle === "water") {
      if (c.i === 2) {
        cam.position.set(-47, 5.9, 48);
        cam.lookAt(4, 3.8, 4);
        cam.fov = mobile ? 64 : 31;
      } else {
        cam.position.set(-1, 7.25, 103);
        cam.lookAt(-8, 5.4, 1);
        cam.fov = mobile ? 55 : 26;
      }
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    sky.position.y += 99;
    let radius = max(
      0.023,
      cam.position.distanceTo(V(x, y, z)) *
        (flight ? 0.005 : put ? 0.011 : 0.008),
    );
    ball.scale.setScalar(radius);
    ball.position.set(x, y + radius, z);
    if (flight?.drop) ball.position.y -= flight.drop * 0.113;
    shadow.visible = !flight?.drop;
    shadow.position.set(x + radius * 0.36, ground + 0.013, z);
    shadow.scale.set(radius * 1.25, radius * 0.86, 1);
    grid.visible =
      (over ? overview.grid : put) &&
      fly == null &&
      !flight?.zoom &&
      !flight?.cheer;
    ball.visible = (!over || put) && fly == null && !(flight?.drop >= 1);
    shadow.visible = (!over || put) && fly == null && !flight?.drop;
    stick.visible =
      (!put || over || fly != null) &&
      !(
        flight &&
        (put ||
          (flight.r.sunk && flight.r.path.at(-1)[3] - flight.elapsed < 0.62))
      );
    flag.visible = true;
    if (grid.visible) {
      let { dots, flow } = grid.userData,
        att = flow.geometry.attributes.position;
      dots.forEach(([x, z, s, t], j) => {
        let l = hypot(s, t) || 1,
          f =
            typeof reduced !== "undefined" && reduced.matches
              ? 0.45
              : (time * min(0.98, l * 16)) % 1;
        x -= (s / l) * f;
        z -= (t / l) * f;
        att.setXYZ(j, x, H(x, z) + 0.042, z);
      });
      att.needsUpdate = true;
      flow.frustumCulled = false;
    }
    aimLine.visible = (!over || put) && !flight && fly == null;
    trail.visible = !!flight && !put && flight.zoom < 0.55;
    if (aimLine.visible && (lineBall !== b || lineAim !== aim)) {
      lineBall = b;
      lineAim = aim;
      const pts = aimLine.geometry.attributes.position;
      for (let j = 0; j <= 64; j++) {
        const r = (j / 64) * (put ? dist : short ? min(10, dist) : 19),
          X = x + sin(dir) * r,
          Z = z - cos(dir) * r;
        pts.setXYZ(j, X, put ? H(X, Z) + 0.038 : y + 0.05 + r * 0.14, Z);
      }
      pts.needsUpdate = true;
      aimLine.geometry.setDrawRange(0, 65);
    } else if (trail.visible) {
      const pts = trail.geometry.attributes.position;
      const n = min(25, flight.tail.length);
      for (let j = 0; j < n; j++) {
        const p = flight.tail[flight.tail.length - n + j];
        pts.setXYZ(j, p[0], p[1] + 0.04, p[2]);
      }
      pts.needsUpdate = true;
      trail.geometry.setDrawRange(0, n);
    }
    if (water) water.material.uniforms.time.value = time;
    let att = flag.geometry.attributes.position;
    const breeze = Golf.clamp(wx.speed / 14, 0.05, 1),
      phase = time * (2.2 + 4 * breeze);
    for (let j = 0; j < att.count; j++) {
      const x = att.getX(j),
        v = flag.geometry.attributes.uv.getY(j);
      att.setY(
        j,
        (v - 0.5) * 0.53 -
          x * x * (0.23 - 0.17 * breeze) +
          0.024 * x * sin(10 * x - phase),
      );
      att.setZ(
        j,
        x *
          (0.048 + 0.095 * breeze) *
          (sin(10 * x - phase + v * 0.9) + 0.26 * sin(19 * x - 1.7 * phase)),
      );
    }
    att.needsUpdate = true;
    flag.geometry.computeVertexNormals();
    const flip = sin(c.wind - theta) < 0;
    flag.rotation.y = -theta + (flip ? PI : 0) + 0.33 * cos(c.wind - theta);
    flag.material.map.repeat.x = flip ? -1 : 1;
    flag.material.map.offset.x = flip ? 1 : 0;
    const {lane,active}=recover(b,aim,flight,time,settle||typeof reduced!=="undefined"&&reduced.matches);
    const amount=lane&&fly==null&&!over?1:0;
    const dt=max(0,time-previousTime);previousTime=time;
    opening.value=(!amount||!flight||dt>.4||flight.reduced)?amount:min(1,opening.value+dt*3.4);
    if(lane){
      mainLane.value.fromArray(lane.main);
      shotLane.value.fromArray(lane.shot);
    }
    crowd(
      flight?.cheer || (flight?.applause ? 1 : 0),
      time,
      flight?.celebration || 0,active,
    );
    if (
      water &&
      cam.position.y > -1.2 &&
      (mirrorStamp < 0 ||
        stamp - mirrorStamp > (over || flight || fly != null ? 55 : 900))
    ) {
      mirrorStamp = stamp;
      waterCamera.copy(cam);
      waterCamera.position.y = -2.84 - cam.position.y;
      let dir = cam.getWorldDirection(V());
      dir.y *= -1;
      waterCamera.lookAt(waterCamera.position.clone().add(dir));
      water.visible = false;
      renderer.setRenderTarget(reflected);
      renderer.clippingPlanes = [clipPlane];
      renderer.render(scene, waterCamera);
      renderer.setRenderTarget(null);
      renderer.clippingPlanes = [];
      water.visible = true;
    }
    renderer.render(scene, cam);
    let screen = V(
      P.x,
      H(P.x, P.z) + (put && !over ? 0.17 : 2.55),
      P.z,
    ).project(cam);
    return [((1 + screen.x) * w) / 2, ((1 - screen.y) * h) / 2];
  }
  function project(x, z) {
    const v = V(x, c.height(x, z) + 0.028, z).project(cam);
    if (v.z > 1 || v.z < -1) return [-100, -100];
    return [
      ((v.x + 1) * canvas.clientWidth) / 2,
      ((1 - v.y) * canvas.clientHeight) / 2,
    ];
  }
  return { build, render, project };
}
