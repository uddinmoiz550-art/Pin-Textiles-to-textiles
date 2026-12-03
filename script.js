/* ===== EDIT THESE TO ADJUST POSITIONS (both images are 1600 x 1199) ===== */
const CONFIG = {
  routeA: "M328 635 L1095 975 C1200 1020 1340 1065 1500 1120",   // entrance -> past beds 1-3 -> out round the end
  routeB: "M130 985 C250 1030 360 1070 450 1035 S660 955 750 905 S820 850 795 790 S765 750 755 720", // arrive -> aisle between beds 5 & 6
  routeC: "M755 720 C720 705 670 695 626 678",   // branch to bed 5
  routeD: "M755 720 C768 670 790 615 817 572",   // branch to bed 6
  dest5: { x: 624, y: 683 },                     // tip of the Bed 5 pin
  dest6: { x: 817, y: 571 },                     // tip of the Bed 6 pin
  focus: { x: 750, y: 700 },                     // centre of the final zoom
  zoom: 1.8,
  walkMsA: 3600, walkMsB: 3000, walkMsBranch: 1300
};
/* Tip: add ?debug=1 to the page link, then click the picture to see x,y coordinates. */

const $ = id => document.getElementById(id);
const stage = $("stage"), inner = $("inner"), status = $("status");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let token = 0, zoomed = false;
const wait = ms => new Promise(r => setTimeout(r, reduce ? 10 : ms));
const say = t => status.textContent = t;

function mk(id, d) {                       // set up one route
  const route = $("route" + id), base = $("base" + id), flow = $("flow" + id);
  [route, base, flow].forEach(p => p.setAttribute("d", d));
  const len = route.getTotalLength();
  const first = route.getPointAtLength(0), start = $("start" + id);
  if (start) start.setAttribute("transform", `translate(${first.x},${first.y})`);
  return { route, base, flow, len, walker: $("walker" + id), start };
}
const A = mk("A", CONFIG.routeA), B = mk("B", CONFIG.routeB), C = mk("C", CONFIG.routeC), D = mk("D", CONFIG.routeD);
$("dest5").setAttribute("transform", `translate(${CONFIG.dest5.x},${CONFIG.dest5.y})`);
$("dest6").setAttribute("transform", `translate(${CONFIG.dest6.x},${CONFIG.dest6.y})`);

const FX = CONFIG.focus.x, FY = CONFIG.focus.y;
const Z = () => stage.clientWidth < 600 ? 1.35 : CONFIG.zoom;   // gentler zoom on phones
function fit() {                           // keep dots, labels and pin readable on small screens
  const k = stage.clientWidth / 1600;
  inner.style.setProperty("--f", Math.min(1.6, Math.max(1, 0.58 / k)).toFixed(3));
}
function setView(scale, animate = true) {
  const w = stage.clientWidth, h = stage.clientHeight, k = w / 1600;
  inner.style.transition = animate ? "" : "none";
  inner.style.transform = scale === 1 ? "translate(0,0) scale(1)"
    : `translate(${w / 2 - FX * k * scale}px,${h / 2 - FY * k * scale}px) scale(${scale})`;
}

function prep(r) {
  r.route.style.transition = "none";
  r.route.style.strokeDasharray = r.len; r.route.style.strokeDashoffset = r.len;
  r.base.style.opacity = 0; r.flow.classList.remove("run");
  r.walker.style.opacity = 0; if (r.start) r.start.style.opacity = 0;
}
function reset() {
  prep(A); prep(B); prep(C); prep(D);
  $("sceneA").style.opacity = 1; $("sceneB").style.opacity = 0;
  $("dim").style.opacity = 0; document.querySelectorAll(".glow").forEach(g => g.style.opacity = 0);
  document.querySelectorAll(".dest").forEach(d => { d.style.opacity = 0; d.classList.remove("show"); });
  setView(1, false); zoomed = false; $("zoomBtn").textContent = "⤢ Full view";
}

function walk(r, ms, alive) {              // draw the route while the dot walks
  if (r.start) r.start.style.opacity = 1; r.base.style.opacity = .85; r.walker.style.opacity = 1;
  const t0 = performance.now(), dur = reduce ? 1 : ms;
  return new Promise(res => (function step(now) {
    if (!alive()) return res();
    const p = Math.min((now - t0) / dur, 1);
    const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const pt = r.route.getPointAtLength(r.len * e);
    r.route.style.strokeDashoffset = r.len * (1 - e);
    r.walker.setAttribute("transform", `translate(${pt.x},${pt.y})`);
    p < 1 ? requestAnimationFrame(step) : res();
  })(t0));
}

async function play() {
  const me = ++token, alive = () => me === token;
  reset(); await wait(80);

  say("Start at the entrance — walk past Beds 1, 2 & 3");
  await wait(700); if (!alive()) return;
  await walk(A, CONFIG.walkMsA, alive); if (!alive()) return;
  A.flow.classList.add("run"); A.walker.style.opacity = 0;

  say("Go around the end of the booth");
  await wait(900); if (!alive()) return;
  $("sceneB").style.opacity = 1; $("sceneA").style.opacity = 0;
  await wait(1000); if (!alive()) return;

  $("dim").style.opacity = .38;
  say("Beds 5 & 6 are on this side");
  await walk(B, CONFIG.walkMsB, alive); if (!alive()) return;
  B.walker.style.opacity = 0; B.flow.classList.add("run");
  await Promise.all([walk(C, CONFIG.walkMsBranch, alive), walk(D, CONFIG.walkMsBranch, alive)]); if (!alive()) return;
  [C, D].forEach(r => { r.walker.style.opacity = 0; r.flow.classList.add("run"); });

  say("Bed 5 & 6 — TEXTILE TO TEXTILE");
  document.querySelectorAll(".glow").forEach(g => g.style.opacity = 1);
  document.querySelectorAll(".dest").forEach(d => { d.style.opacity = 1; d.classList.add("show"); });
  await wait(600); if (!alive()) return;
  setView(Z()); zoomed = true;
}

$("replay").onclick = play;
$("zoomBtn").onclick = () => {
  if (zoomed) { setView(1); zoomed = false; $("zoomBtn").textContent = "⤡ Zoom to Bed 5 & 6"; }
  else { setView(Z()); zoomed = true; $("zoomBtn").textContent = "⤢ Full view"; }
};
addEventListener("resize", () => { fit(); zoomed && setView(Z(), false); });
addEventListener("orientationchange", () => setTimeout(() => { fit(); zoomed && setView(Z(), false); }, 300));
fit();

if (new URLSearchParams(location.search).has("debug")) {
  stage.addEventListener("click", e => {
    const r = inner.getBoundingClientRect();
    say(`x: ${Math.round((e.clientX - r.left) / (r.width / 1600))}  y: ${Math.round((e.clientY - r.top) / (r.height / 1199))}`);
  });
}

// Start once the two booth pictures are ready (never wait for the logo; give up waiting after 15 s)
const maps = [...document.querySelectorAll(".scene img")];
const ready = img => img.complete ? Promise.resolve() : new Promise(r => { img.addEventListener("load", r); img.addEventListener("error", r); });
Promise.race([Promise.all(maps.map(ready)), new Promise(r => setTimeout(r, 15000))]).then(() => {
  $("loading").classList.add("hide");
  play();
});
