"use strict";
// WebGL-free overhead rendering of the same lie, pin and slope functions.
function CourseMap(canvas) {
  const ctx = canvas.getContext("2d"),
    sheet = document.createElement("canvas"),
    g = sheet.getContext("2d");
  const { min, max, hypot, sin, cos, PI } = Math;
  const clean=document.createElement("canvas");
  let projection,recover;
  let c, layout, seed, patrons;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function circle(k, x, y, r, col) {
    k.beginPath();
    k.arc(x, y, r, 0, PI * 2);
    k.fillStyle = col;
    k.fill();
  }
  function path(k, points, color, w) {
    k.beginPath();
    for (const p of points) k.lineTo(...p);
    k.strokeStyle = color;
    k.lineWidth = w;
    k.stroke();
  }
  function ground(k, u, v, w, h, d) {
    const colors = {
      Green: [160, 193, 99],
      Fringe: [104, 153, 66],
      Bunker: [249, 239, 204],
      Fairway: [107, 158, 67],
      Rough: [64, 119, 58],
      Tee: [133, 177, 74],
      Water: [43, 105, 121],
    };
    const im = k.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let x = u + i / d,
          z = v + j / d,
          l = c.lie(x, z),
          col = colors[l],
          index = 4 * (j * w + i);
        let s =
          0.975 + rnd() * 0.064 + 0.032 * Math.sign(sin(x * 0.64 + z * 0.47));
        if (l === "Water")
          s =
            1 +
            0.08 * sin(z * 13 + sin(x * 0.8)) +
            0.08 * rnd() +
            0.24 * Math.exp(c.shore(x, z));
        else if (Math.abs(z) < 31 && Math.abs(x) < 32) {
          const [dx, dz] = c.slope(x, z);
          s += max(-0.26, min(0.2, dx * 0.77 + dz * 0.64));
        } else s += 0.046 * cos(x * 0.32 - z * 0.1);
        for (let n = 0; n < 3; n++) im.data[index + n] = col[n] * s;
        im.data[index + 3] = 255;
      }
    k.putImageData(im, 0, 0);
  }
  function build(course) {
    c = course;
    seed = 128 + c.i;
    layout = Landscape.plan(c, rnd);
    recover=Recovery.controller(c,layout);
    sheet.width = 3 * 320;
    sheet.height = 3 * (c.tee + 210);
    ground(g, -160, -110, sheet.width, sheet.height, 3);
    g.setTransform(3, 0, 0, 3, 480, 330);
    if (c.i === 2) {
      for (const { x, z, run, skew, width } of Landscape.crossings) {
        const pts = [-run / 2, run / 2].map((u) => [x + u * skew, z + u]);
        path(g, pts, "#3a3932", 2 * width + 0.45);
        path(g, pts, "#afba72", 2 * width - 0.18);
      }
    }
    clean.width=sheet.width;clean.height=sheet.height;
    clean.getContext("2d").drawImage(sheet,0,0);
    for (let [x, z, w, h] of [...layout.trees, ...layout.bloom]) {
      const r = w * 0.39;
      circle(g, x + 1.4, z + 1.2, r, "#062f2877");
      circle(g, x, z, r, "#173f2a");
      for (let j = 0; j < 19; j++) {
        const a = rnd() * PI * 2,
          d = r * rnd(),
          light = rnd() * 14 + 21 - 6 * cos(a);
        circle(
          g,
          x + d * cos(a),
          z + d * sin(a),
          r * (0.14 + 0.32 * rnd()),
          h < 5 && rnd() < 0.56
            ? "#da6682"
            : `hsl(${93 + rnd() * 39} 35% ${light}%)`,
        );
      }
    }
    for (let [x, z, X, Z] of layout.ropes)
      path(
        g,
        [
          [x, z],
          [X, Z],
        ],
        "#fff4c5",
        0.24,
      );
    patrons = layout.gallery.map(([x, z]) => {
      const col = [
        "#fff8ec",
        "#fff",
        "#74c3fd",
        "#e07968",
        "#e2dced",
        "#183043",
        "#ecd370",
      ][Math.floor(rnd() * 7)];
      const hat=rnd()<.34?"#006943":"#fffef0";
      return [x,z,rnd()*PI*2,col,hat];
    });
    for (const s of [-1, 1])
      circle(g, c.start.x + s * 2.9, c.tee, 0.46, "#844d30");
  }
  function applause(w, h, t, big) {
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "#112e22");
    shade.addColorStop(1, "#61914b");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    let size = min(w / 8, h / 5.6),
      n = Math.ceil(w / size) + 1;
    ctx.lineCap = "round";
    for (let row = 0; row < 8; row++)
      for (let i = 0; i < n; i++) {
        const j = row * n + i,
          [, , phase, col] = patrons[j % patrons.length];
        const skin = ["#ca8e65", "#f3c6a2", "#8f593d", "#e3a57b"][j % 4];
        ctx.save();
        ctx.translate(
          size * (i - 0.35 + 0.52 * (row % 2)),
          h * 0.16 +
            size *
              (row * 0.68 +
                0.069 * sin(phase) +
                0.024 * sin(t * 0.015 + phase)),
        );
        ctx.scale(size, size);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(-0.38, 0.25, 0.76, 0.89, 0.18);
        ctx.fill();
        circle(ctx, 0, 0.1, 0.238, skin);
        path(
          ctx,
          [
            [-0.166, 0.076],
            [0.166, 0.076],
          ],
          "#212e31",
          0.078,
        );
        path(
          ctx,
          [
            [-0.068, 0.22],
            [0, 0.242],
            [0.068, 0.22],
          ],
          "#fff3df",
          0.025,
        );
        const cap = j % 3 === 0 ? "#006943" : "#fff8e8";
        circle(ctx, 0, -0.108, 0.206, cap);
        path(
          ctx,
          [
            [-0.27, -0.034],
            [0.24, -0.034],
          ],
          cap,
          0.085,
        );
        for (let s of [-1, 1]) {
          const raise = big && phase > 3.6,
            elbow = [s * 0.4, raise ? -0.05 : 0.69];
          const hand = raise
            ? [s * (0.44 + 0.09 * cos(phase + t * 0.005)), -0.41]
            : [
                s *
                  (0.07 + 0.1 * (1 + sin(phase + t * (0.013 + 0.001 * phase)))),
                0.47,
              ];
          path(ctx, [[s * 0.26, 0.38], elbow], col, 0.164);
          path(ctx, [elbow, hand], skin, 0.109);
          circle(ctx, ...hand, 0.076, skin);
        }
        ctx.restore();
      }
    ctx.lineCap = "butt";
  }
  function render(b, aim, f, over, t, fly, settle=false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = min(2, devicePixelRatio);
    if (
      canvas.width !== Math.floor(w * dpr) ||
      canvas.height !== Math.floor(h * dpr)
    ) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#254e33";
    ctx.fillRect(0, 0, w, h);
    const P = c.pin,
      dist = c.distance(b),
      put = c.info(b).put,
      q = fly == null ? 0 : fly * fly * (3 - 2 * fly);
    const [x, y, z] = f ? f.xyz : [b.x, 0, b.z];
    let a = over && !put ? overview.azimuth : 0;
    let cx = (P.x + b.x) * 0.5,
      cz = (P.z + b.z) * 0.5,
      scale = min(
        w / max(12, Math.abs(P.x - b.x) * 1.65 + 5),
        h / max(11, Math.abs(P.z - b.z) * 1.76 + 6),
      ),
      mid = h * 0.48;
    if (dist > 38) scale = min(scale, w / 62);
    if ((over && !put) || fly != null) {
      cx = 0;
      cz = fly == null ? 0 : (1 - q) * c.tee;
      scale = min(w / 64, h / 82) * (fly == null ? overview.zoom : 1);
      mid = h * 0.51;
      if (fly != null && overview.angle === "water") {
        cx = c.i === 2 ? -2 : -10;
        cz = c.i === 2 ? 12 : 26;
        scale = min(w / 91, h / 117);
        a = c.i === 2 ? -0.32 : 0;
      } else if (fly != null && overview.angle === "tee") {
        cx = c.start.x;
        cz = c.tee - 6;
        scale = min(w / 52, h / 72);
      }
    } else if (f && !put) {
      cx = x;
      cz = z;
      mid = h * 0.5;
      scale = min(w / 64, h / 75) * (1 + 1.7 * (f.zoom || 0));
    }
    if (f?.cheer && f.celebration > 0.53 && !f.reduced) {
      applause(w, h, t, f.cheer === 2);
      return [-100, -100];
    }
    if (f?.r.sunk && !f.reduced) {
      const progress = min(
        1,
        max(0, 1 - (f.r.path.at(-1)[3] - f.elapsed) / 0.72),
      );
      const u = progress * progress * (3 - 2 * progress);
      cx += (P.x - cx) * u;
      cz += (P.z - cz) * u;
      scale += (min(w, h) * 0.78 - scale) * u * u * u;
    }
    if (put && over) scale *= overview.zoom;
    const project = (projection = (X, Z) => [
      w * 0.5 + scale * ((X - cx) * cos(a) - (Z - cz) * sin(a)),
      mid + scale * ((Z - cz) * cos(a) + (X - cx) * sin(a)),
    ]);
    ctx.save();
    ctx.translate(w / 2, mid);
    ctx.rotate(a);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cz);
    ctx.drawImage(sheet, -160, -110, 320, sheet.height / 3);
    const {lane,active}=recover(b,aim,f,t*.001,settle||reduced.matches);
    if(lane&&!over&&fly==null){
      // Feather the canopy with overlapping, irregular leaf clusters.
      for(const [width,alpha] of [[1.42,.24],[1.08,.48],[.68,.85],[.4,1]]){
        ctx.save();ctx.beginPath();
        for(const [sx,sz,ex,ez] of [lane.main,lane.shot]){
          const n=Math.ceil(hypot(ex-sx,ez-sz)/.44);
          for(let j=0;j<=n;j++){
            const u=j/n,a=sx+(ex-sx)*u,b=sz+(ez-sz)*u;
            const r=width*(1+.21*sin(a*4+b*3)+.11*cos(b*6-a));
            ctx.moveTo(a+r,b);ctx.arc(a,b,r,0,2*PI);
          }
        }
        ctx.clip();ctx.globalAlpha=alpha;
        ctx.drawImage(clean,-160,-110,320,sheet.height/3);
        ctx.restore();
      }
    }
    patrons.forEach(([X,Z,phase,col,hat],j)=>{
      const m=active.get(layout.gallery[j]),u=m?.x??X,v=m?.z??Z;
      if(Math.abs(u-cx)>w/scale+2||Math.abs(v-cz)>h/scale+2)return;
      ctx.globalAlpha=m?.opacity??1;
      circle(ctx,u+.16,v+.18,.4,"#10291899");
      circle(ctx,u,v,.335,col);circle(ctx,u,v,.17,hat);
    });ctx.globalAlpha=1;
    ctx.restore();
    if ((over ? overview.grid : put) && fly == null && !f?.cheer) {
      let gap = max(0.5, Math.ceil((36 / scale) * 2) / 2);
      for (let u = -13; u <= 13; u++)
        for (let v = -13; v <= 13; v++) {
          let X = cx + u * gap,
            Z = cz + v * gap;
          if (c.green(X, Z) > 1) continue;
          path(ctx, [project(X, Z), project(X + gap, Z)], "#ffffff5e", 0.85);
          path(ctx, [project(X, Z), project(X, Z + gap)], "#ffffff5e", 0.85);
          {
            let [sx, sz] = c.slope(X, Z),
              m = hypot(sx, sz) || 0.001,
              k = reduced.matches ? 0.45 : (t * 0.00018 * (1 + 12 * m)) % 1;
            circle(
              ctx,
              ...project(X - (gap * sx * k) / m, Z - (gap * sz * k) / m),
              1.35,
              "#ffffac",
            );
          }
        }
    }
    if (f?.cheer || f?.applause)
      for (const [u, v, phase, col] of patrons) {
        const [px, py] = project(u, v);
        if (px < 0 || px > w || py < 0 || py > h) continue;
        circle(ctx, px, py, scale * 0.31, col);
        for (let s of [-1, 1])
          circle(
            ctx,
            px + s * scale * (0.18 + 0.1 * cos(phase + t * 0.017)),
            py - scale * 0.27,
            scale * 0.09,
            "#ffd2a8",
          );
        circle(ctx, px, py + 0.05 * scale, 0.16 * scale, "#fffbe6");
      }
    const pin = project(P.x, P.z),
      ball = project(x, z);
    if (!over && !f && fly === null) {
      const angle = c.angle(b) + aim * Golf.rad,
        len = dist * 1.05;
      ctx.setLineDash([6, 5]);
      path(
        ctx,
        [ball, project(b.x + sin(angle) * len, b.z - cos(angle) * len)],
        "#ffffffda",
        2,
      );
      ctx.setLineDash([]);
    }
    if (f?.tail.length)
      path(
        ctx,
        f.tail.map(([u, , v]) => project(u, v)),
        "#fff",
        2,
      );
    const radius = max(5, scale * 0.059);
    circle(ctx, ...pin, radius + 1, "#fffffa");
    circle(ctx, ...pin, radius * 0.79, "#4e5852");
    for (let j = 0; j < 3; j++)
      circle(
        ctx,
        pin[0] + radius * 0.47 * sin((j * PI * 2) / 3),
        pin[1] + radius * 0.47 * cos((j * PI * 2) / 3),
        radius * 0.135,
        "#0e1716",
      );
    if (radius < 10 && (!put || over || fly != null)) {
      path(ctx, [pin, [pin[0], pin[1] - 27]], "#fff", 2);
      ctx.beginPath();
      ctx.moveTo(pin[0], pin[1] - 27);
      ctx.lineTo(pin[0] + 17, pin[1] - 22);
      ctx.lineTo(pin[0], pin[1] - 16);
      ctx.fillStyle = "#ffcf16";
      ctx.fill();
    }
    if (!(f?.drop >= 1)) {
      circle(ctx, ball[0] + 2, ball[1] + 2, 6, "#09291477");
      circle(ctx, ...ball, max(5.1, scale * 0.023), "white");
    }
    return [pin[0], pin[1] - (put ? 5 : 29)];
  }
  return { build, render, project: (x, z) => projection(x, z) };
}
