// Print-Brick site: shared header and footer, the one place the order email lives, and the
// brand effects the site keeps: contour lines (HueLite back art), blob hover, purge blobs (empty
// states), spaghetti (404) and the prime tower (order tracker).
// Bryce's order address (2026-11-25), the same one printed on every print's back.
const SITE = { name: "Print-Brick", ORDER_EMAIL: "printbrick3d@gmail.com" };
const NAV = [["index.html", "Home"], ["print.html", "Order a print"], ["huelite.html", "How it's made"], ["track.html", "Track an order"], ["faq.html", "FAQ"], ["build-plate.html", "Build Plate"]];
const here = location.pathname.split("/").pop() || "index.html";
const lockup = '<span class="lockup" role="img" aria-label="Print-Brick"><svg class="bars" viewBox="0 0 207 152" aria-hidden="true"><rect width="207" height="50" fill="#8fc796"/><rect x="12" y="51" width="183" height="50" fill="#2c7a2e"/><rect x="24" y="102" width="159" height="50" fill="#0b39b5"/></svg><span class="wm"><b>PRINT</b><b>BRICK</b></span></span>';

const head = document.getElementById("site-header");
if (head) head.outerHTML = `
<header class="site-header ink"><div class="wrap">
  <a class="brand" href="index.html" aria-label="${SITE.name} home">${lockup}</a>
  <nav aria-label="Main">${NAV.slice(2).map(([href, label]) =>
    `<a class="cal${href === here ? " is-on" : ""}" href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
  <a class="b2 b2-go b2-sm" href="${here === "index.html" ? "#print" : "index.html#print"}"><span class="hd-long">Start your print</span><span class="hd-short">Order</span> <span aria-hidden="true">→</span></a>
  <a class="cart-link${here === "order.html" ? " is-on" : ""}" href="order.html"${here === "order.html" ? ' aria-current="page"' : ""}><span>Cart</span><b id="cartCount">0</b></a>
</div></header>`;

const foot = document.getElementById("site-footer");
if (foot) foot.outerHTML = `
<footer class="site-footer ink">
  <div class="bed" aria-hidden="true">
    <canvas class="bed-topo" data-seed="Print-Brick footer" data-line="#eeebe3" data-alpha="0.22" data-fine="1" data-scale="3"></canvas>
    <canvas class="bed-print"></canvas>
    <div class="wrap bed-hud"><span>Drag to print</span><button type="button" class="bed-clear" tabindex="-1">Clear bed</button></div>
  </div>
  <div class="wrap foot">
    <p class="foot-mail"><span>Questions?</span> <a data-email href="#"></a></p>
    <nav aria-label="Footer">${NAV.map(([h, l]) => `<a class="cal" href="${h}">${l}</a>`).join("")}<a class="cal" href="waiver.html">Photo release</a></nav>
    <p class="note">Made with <a href="huelite.html">HueLite</a>, our own software.</p>
  </div>
  <div class="wrap foot-base"><span class="label on-ink">&ldquo;Whatever you do, work heartily.&rdquo; Colossians 3:23</span><span class="label on-ink">© 2026 Print-Brick</span></div>
</footer>`;
document.querySelectorAll("[data-email]").forEach((el) => { el.textContent = SITE.ORDER_EMAIL; el.href = `mailto:${SITE.ORDER_EMAIL}`; });
/** Opens the visitor's own mail app with a prefilled message. Nothing is sent anywhere by this site. */
const mailto = (subject, body) => `mailto:${SITE.ORDER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const FIL = { Ink: "#151514", Paper: "#eeebe3", Cobalt: "#1a3fb0", Green: "#2e7a30", Sage: "#93c795", Silver: "#b9bdbf" };
// Three sizes (Bryce's sizes, 2026-11-25). Keys "200" and "keepsake" are old names kept so saved carts and the
// server keep matching. Sizes shown in mm (Andrew, 2026-12-01).
// w/h in mm draw the to-scale picker; for "fit" sizes w is the long side and the short side follows the
// customer's photo (no crop). The Brick is a fixed shape, so its photo is cropped. mm = long side Bryce slices at.
const SIZES = {
  200: { name: "The Signature", price: 55, label: "200 × 200 mm", w: 200, h: 200, mm: "200 mm", shape: "square", fit: true },
  keepsake: { name: "The Block", price: 35, label: "150 × 150 mm", w: 150, h: 150, mm: "150 mm", shape: "square", fit: true },
  brick: { name: "The Brick", price: 25, label: "75 × 115 mm", w: 75, h: 115, mm: "75 × 115 mm", shape: "brick", tag: "Most popular" },
};
// Customer photos wait in this browser (IndexedDB) until checkout; localStorage is too small for them.
const photos = (() => {
  const db = () => new Promise((res, rej) => { const r = indexedDB.open("pb", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("photos"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => {
    const t = d.transaction("photos", mode), q = fn(t.objectStore("photos")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { put: (k, blob) => tx("readwrite", (s) => s.put(blob, k)), get: (k) => tx("readonly", (s) => s.get(k)), del: (k) => tx("readwrite", (s) => s.delete(k)) };
})();
// server/serve.py answers /api/* locally and on Cloud Run (*.run.app); anywhere else (plain files, a static host) the site falls back to email.
// ponytail: hostname list; add any new domain here.
const hasServer = /^(localhost|127\.0\.0\.1)$|\.run\.app$|^(www\.)?printbrick3d\.com$/.test(location.hostname);
// The checkout stand-in shows on any web host; without the local server its Pay button is a demo (nothing sent, nothing charged).
const checkout = location.protocol.startsWith("http");
// header cart count; order.html calls it again after a removal
const cartCount = () => {
  const el = document.getElementById("cartCount"); if (!el) return;
  let n = 0; try { n = JSON.parse(localStorage.getItem("pb-cart") || "[]").filter((it) => SIZES[it.size]?.price).length; } catch {}
  el.textContent = n; el.parentNode.classList.toggle("has", n > 0);
  el.parentNode.setAttribute("aria-label", `Cart, ${n} print${n === 1 ? "" : "s"}`);
};
cartCount(); addEventListener("pageshow", cartCount); addEventListener("storage", cartCount);
window.PB = { SITE, mailto, FIL, SIZES, photos, hasServer, checkout, cartCount };

// Seeded topo lines, ported from huelite-mobile/src/engine/backart.js (topoField):
// a few long waves, a domain warp and one hill, all from a name.
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function topoField(W,H,seed){
  const r=rng(seed),span=Math.max(W,H),waves=[];
  for(let i=0;i<5;i++){const len=(0.45+r()*0.75)*Math.max(60,span),a=r()*Math.PI*2,k=2*Math.PI/len;
    waves.push({kx:Math.cos(a)*k,ky:Math.sin(a)*k,ph:r()*6.283,amp:len/60});}
  const warpK=2*Math.PI/(30+r()*25),warpA=4+r()*3,wph=r()*6.283;
  const hx=W*(0.25+r()*0.3),hy=H*(0.3+r()*0.35),hr=Math.max(8,span*(0.1+r()*0.08)),hamp=span/9;
  return(x,y)=>{const wx=x+warpA*Math.sin(y*warpK+wph),wy=y+warpA*Math.sin(x*warpK*1.3-wph);
    let s=0;for(const q of waves)s+=q.amp*Math.sin(q.kx*wx+q.ky*wy+q.ph);
    const dx=(wx-hx)/hr,dy=(wy-hy)/hr;return s+hamp*Math.exp(-(dx*dx+dy*dy)/2);};
}
// Same rules as the app's back art (huelite-mobile/src/engine/backart.js, LOOK): drawn as on a
// 75 mm card and scaled up with the size, levels thinned where they crowd under 2.6 mm.
const WIDTHS=[0.6,0.9,0.6,1.4], SPACING=2.6, LEVEL_FRAC=0.022, DESIGN_SPAN=75;   // mm
function hex(c){return[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));}
function drawTopo(cv){
  const box=cv.getBoundingClientRect(); if(!box.width) return;
  const dpr=Math.min(2,window.devicePixelRatio||1), w=Math.round(box.width*dpr), h=Math.round(box.height*dpr);
  cv.width=w; cv.height=h;
  const pxPerMm=cv.dataset.mm ? w/ +cv.dataset.mm : (+cv.dataset.scale||4)*dpr, Wmm=w/pxPerMm, Hmm=h/pxPerMm;
  const span=Math.max(Wmm,Hmm), f=topoField(Wmm,Hmm,hash(cv.dataset.seed||"x")), e=0.02;
  const step=LEVEL_FRAC*span, grow=cv.dataset.fine?1:Math.max(1,span/DESIGN_SPAN), sp=SPACING*grow;
  const [R,G,B]=hex(cv.dataset.line||"#151514"), alpha=+(cv.dataset.alpha||1);
  const ctx=cv.getContext("2d"), img=ctx.createImageData(w,h), d=img.data;
  for(let y=0;y<h;y++){const ym=y/pxPerMm;
    for(let x=0;x<w;x++){const xm=x/pxPerMm, v=f(xm,ym);
      const gx=(f(xm+e,ym)-v)/e, gy=(f(xm,ym+e)-v)/e, g=Math.hypot(gx,gy)||1e-6;
      const gap=step/g, k=gap>=sp?1:gap*2>=sp?2:gap*4>=sp?4:8;                 // keep every k-th level
      const t=v/(step*k), n=Math.round(t), dist=Math.abs(t-n)*step*k/g;         // mm to the nearest kept line
      const half=WIDTHS[((n%4)+4)%4]*grow/2, px=1/pxPerMm;
      const cov=Math.max(0,Math.min(1,(half-dist)/px+0.5));                    // hard edge, 1px antialias
      if(cov>0){const o=(y*w+x)*4;d[o]=R;d[o+1]=G;d[o+2]=B;d[o+3]=cov*alpha*255;}
    }}
  ctx.putImageData(img,0,0);
}

// purge blobs: lumpy knots with two or three filaments marbled through, 4 px cells
const PURGE = (() => {
  const F = Object.values(FIL).slice(1), C = 4;
  function knot(g, cx, cy, r, cols) {
    const lobes = Array.from({ length: 3 + Math.random() * 4 | 0 }, () => [cx + (Math.random() - .5) * r * 1.2, cy + (Math.random() - .5) * r * .9, r * (.45 + Math.random() * .5)]);
    const tw = Math.random() * 6.28, f = .25 + Math.random() * .35;
    for (let y = cy - r * 2; y < cy + r * 2; y++) for (let x = cx - r * 2; x < cx + r * 2; x++) {
      let inside = 0; for (const [lx, ly, lr] of lobes) inside = Math.max(inside, 1 - Math.hypot(x - lx, y - ly) / lr);
      if (inside <= Math.random() * .12) continue;
      const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy), band = Math.sin(d * f + a * 2 + tw) + Math.sin(a * 3 - d * .2);
      g.fillStyle = cols[band > .6 ? 0 : band > -.6 ? 1 : (cols[2] ? 2 : 0)]; g.fillRect(x, y, 1, 1);
    }
  }
  const pick = () => F.slice().sort(() => Math.random() - .5).slice(0, 2 + (Math.random() < .5));
  function fill(el, { n, rMin, rMax, row }) {
    el.querySelector(":scope > canvas.purge")?.remove();
    if (el.clientWidth < 40 || el.clientHeight < 16) return;      // not laid out yet: a 1-cell canvas would stretch into a block
    const cv = document.createElement("canvas"); cv.className = "purge";
    const w = Math.max(1, Math.round(el.clientWidth / C)), h = Math.max(1, Math.round(el.clientHeight / C));
    cv.width = w; cv.height = h; el.prepend(cv); const g = cv.getContext("2d");
    const count = n || Math.max(6, Math.round(w / 22));
    for (let i = 0; i < count; i++) {
      const r = rMin + Math.random() * (rMax - rMin);
      knot(g, row ? (i + .5) * w / count + (Math.random() - .5) * 6 : r + Math.random() * (w - 2 * r), row ? h / 2 : r + Math.random() * (h - 2 * r), r, pick());
    }
  }
  return { fill };
})();
const fillPurges = () => {
  document.querySelectorAll("[data-purge]").forEach((el) => PURGE.fill(el, { n: +el.dataset.purge || 8, rMin: 5, rMax: 11 }));
};

// hover prints a layer of the next filament (--next) over a control, in random growing blobs
function blobHover(el) {
  if (el.querySelector(":scope > canvas.layer")) return;
  const cv = document.createElement("canvas"); cv.className = "layer"; el.prepend(cv);
  const host = el.closest("label") || el, CELL = 4, STEPS = 10; let field = null, t = 0, dir = 0, timer = 0;
  const setup = () => {
    const w = Math.ceil(el.offsetWidth / CELL), h = Math.ceil(el.offsetHeight / CELL);
    cv.width = w; cv.height = h; field = new Float32Array(w * h);
    const blobs = Array.from({ length: 4 + Math.floor(Math.random() * 9) }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 1.5 + Math.random() ** 2 * 12, a: Math.random() * Math.PI, e: 1 + Math.random() * 1.8 }));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let d = 1e9;
      for (const b of blobs) { const dx = x - b.x, dy = (y - b.y) * 1.4, c = Math.cos(b.a), sn = Math.sin(b.a);
        d = Math.min(d, Math.hypot(dx * c + dy * sn, (dy * c - dx * sn) * b.e) / b.r); }
      field[y * w + x] = Math.random() < 0.04 ? Math.random() * 0.5 : d + Math.random() * 1.3;
    }
    let mx = 0; for (const v of field) mx = Math.max(mx, v); field = field.map((v) => v / mx);
  };
  const paint = () => {
    const g = cv.getContext("2d"), cut = t / STEPS; g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = getComputedStyle(el).getPropertyValue("--next");
    for (let i = 0; i < field.length; i++) if (field[i] <= cut) g.fillRect(i % cv.width, (i / cv.width) | 0, 1, 1);
  };
  const tick = () => { t += dir; paint(); if ((dir > 0 && t < STEPS) || (dir < 0 && t > 0)) timer = setTimeout(tick, 40); };
  const go = (d) => { if (el.disabled || el.getAttribute("aria-disabled") === "true" || host.querySelector("input:checked") || el.getAttribute("aria-selected") === "true") d = -1;
    if (d > 0 && t === 0) setup(); if (!field) return; dir = d; clearTimeout(timer); tick(); };
  host.addEventListener("pointerenter", () => go(1)); host.addEventListener("pointerleave", () => go(-1));
  el.addEventListener("focus", () => go(1)); el.addEventListener("blur", () => go(-1));
  host.addEventListener("click", () => setTimeout(() => go(-1)));
}
const BLOB_SEL = ".b2, .pp-tabs button";

// 404: loose strands, the nest a print leaves when it comes off the plate
function spaghetti(el) {
  const cv = el.querySelector(":scope > canvas.spag-c") || el.insertBefore(Object.assign(document.createElement("canvas"), { className: "spag-c" }), el.firstChild);
  const w = cv.width = el.clientWidth, h = cv.height = el.clientHeight, g = cv.getContext("2d"), F = [FIL.Cobalt, FIL.Green, FIL.Sage, FIL.Paper];
  g.clearRect(0, 0, w, h); g.lineCap = "round"; g.lineJoin = "round";
  for (let s = 0; s < 9; s++) {
    g.strokeStyle = F[s % 4]; g.lineWidth = 3;
    let x = w * (.3 + Math.random() * .6), y = h * (.15 + Math.random() * .7), a = Math.random() * 6.28;
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 320; i++) { a += (Math.random() - .5) * .9; x += Math.cos(a) * 6; y += Math.sin(a) * 6;
      if (x < 10 || x > w - 10) a = Math.PI - a; if (y < 10 || y > h - 10) a = -a; g.lineTo(x, y); }
    g.stroke();
  }
}

// prime tower: a stripe per layer in the order's filaments, base at the bottom
function tower(el, layers, fils, swaps) {
  const bar = el.querySelector("i") || el.appendChild(document.createElement("i"));
  // on a phone the tower lies on its side (base on the left) so it doesn't push the text off screen
  const flat = matchMedia("(max-width: 719px)").matches;
  bar.style.height = flat ? "" : layers / 55 * 100 + "%"; bar.style.width = flat ? layers / 55 * 100 + "%" : "";
  const st = []; for (let i = 0; i < layers; i++) { let k = 0; while (k + 1 < swaps.length && i >= swaps[k + 1]) k++;
    st.push(`${FIL[fils[k]]} ${i / layers * 100}% ${(i + 1) / layers * 100}%`); }
  bar.style.background = layers ? `linear-gradient(to ${flat ? "right" : "top"}, ${st.join(",")})` : "none";
}
Object.assign(window.PB, { PURGE, blobHover, spaghetti, tower });

// footer bed: a playground. Press and drag to print domes of stepped layers (Ink, Cobalt, Sage,
// Paper, toned the way build.js stacks them), lumpy at the edges from the same topo field as the
// bed's contour lines. The gantry follows the pointer. Clear builds it down one layer at a time.
function bedPlay(bed) {
  const cv = bed.querySelector(".bed-print"), g = cv.getContext("2d");
  const L = 55, FILS = [FIL.Ink, FIL.Cobalt, FIL.Sage, FIL.Paper], SW = [0, 16, 32, 44];
  const tone = []; let c0 = hex(FIL.Ink);
  for (let l = 0; l <= L; l++) { let b = 0; while (b + 1 < SW.length && l >= SW[b + 1]) b++;
    const f = hex(FILS[b]); c0 = c0.map((v, i) => v + (f[i] - v) * 0.3); tone.push(c0.map(Math.round)); }
  let C, w, h, hm, img, f, ptr = null, down = false, timer = 0, top = 0;
  const size = () => {
    C = matchMedia("(max-width: 719px)").matches ? 5 : 6;
    const nw = Math.ceil(bed.clientWidth / C), nh = Math.ceil(cv.clientHeight / C), old = hm, ow = w;
    hm = new Uint8Array(nw * nh);
    if (old) for (let y = 0; y < Math.min(nh, old.length / ow); y++) for (let x = 0; x < Math.min(nw, ow); x++) hm[y * nw + x] = old[y * ow + x];
    w = cv.width = nw; h = cv.height = nh; img = g.createImageData(w, h); f = topoField(w, h, hash("Print-Brick footer")); draw();
  };
  function draw() {
    const d = img.data; top = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 4, s = hm[i]; top = Math.max(top, s);
      if (!s) { d[o + 3] = 0; continue; }                                            // bare bed: contour lines show
      let [r, gg, b] = tone[s];
      if (x && y) { const k = Math.max(-3, Math.min(3, s - hm[i - w - 1])) * 0.09;    // light from the top left
        r += (k > 0 ? 255 - r : r) * k; gg += (k > 0 ? 255 - gg : gg) * k; b += (k > 0 ? 255 - b : b) * k; }
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (ptr) {                                                                         // gantry and toolhead
      const [px, py] = ptr.map(Math.floor), b = SW.findLastIndex((v) => top >= v);
      g.fillStyle = FIL.Paper; g.fillRect(0, py, w, 1);
      g.fillRect(px - 3, py - 2, 7, 5); g.fillStyle = FILS[Math.min(3, b)]; g.fillRect(px - 2, py - 1, 5, 3);
    }
    bed.classList.toggle("printed", top > 0);
  }
  // one tick: every cell under the nozzle goes up 5 layers, capped by a dome around the pointer
  const R = () => Math.max(6, h * 0.28);
  function lay() {
    const [px, py] = ptr, r = R();
    for (let y = Math.max(0, py - r * 1.4 | 0); y < Math.min(h, py + r * 1.4); y++) for (let x = Math.max(0, px - r * 1.4 | 0); x < Math.min(w, px + r * 1.4); x++) {
      const q = Math.hypot(x - px, y - py) / (r * (1 + 0.22 * Math.sin(f(x, y) * 0.6))); if (q >= 1) continue;
      const i = y * w + x, cap = Math.round(L * Math.sqrt(1 - q * q)); if (hm[i] < cap) hm[i] = Math.min(cap, hm[i] + 5);
    }
    draw();
  }
  const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / C, (e.clientY - b.top) / C]; };
  const hold = () => { clearInterval(timer); timer = setInterval(() => ptr && down && lay(), 40); };
  cv.addEventListener("pointerdown", (e) => { down = true; ptr = at(e); lay(); hold(); });
  cv.addEventListener("pointermove", (e) => { ptr = at(e); down ? lay() : draw(); });
  const up = () => { down = false; clearInterval(timer); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", () => { up(); ptr = null; draw(); });
  cv.addEventListener("pointerleave", () => { up(); ptr = null; draw(); });
  bed.querySelector(".bed-clear").addEventListener("click", () => {
    up(); const t = setInterval(() => { for (let i = 0; i < hm.length; i++) if (hm[i] > top - 1) hm[i] = Math.max(0, top - 1);
      draw(); if (!top) clearInterval(t); }, 25);
  });
  size(); new ResizeObserver(size).observe(bed);
}
document.querySelectorAll(".bed").forEach(bedPlay);

const topos = () => document.querySelectorAll("canvas[data-seed]").forEach(drawTopo);
document.fonts.ready.then(() => {
  topos(); fillPurges();
  document.querySelectorAll(BLOB_SEL).forEach((el) => { if (!el.closest(".hero")) blobHover(el); });   // hero buttons are printed (assets/build.js)
  document.querySelectorAll(".spag").forEach(spaghetti);
});
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { topos(); fillPurges(); }, 200); });
