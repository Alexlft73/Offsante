// S41 - Barre laterale BPM : patch APPLIQUE AU CODE COMPILE (artifact publie).
// Sans babel (reseau coupe), ce script transforme le bloc app inline du HTML.
// usage: node patch-compiled-sidebar.cjs <index.html|offisante-complete.html>
// Idempotent (garde "bpm-layout"). Deterministe : meme script + memes fichiers
// => md5 identique (utilise aussi par la GitHub Action apply-patch).
const fs = require("fs");
const f = process.argv[2];
if (!f) { console.error("usage: node patch-compiled-sidebar.cjs <html>"); process.exit(1); }
let s = fs.readFileSync(f, "utf8");
if (s.includes("bpm-layout")) { console.log("P0 deja applique - rien a faire (" + f + ")"); process.exit(0); }

// ---- localisation du bloc <script> contenant le stepper BPM compile
const STEP_KEY = "mt-3 flex flex-wrap items-center gap-1.5";
const iStep = s.indexOf(STEP_KEY);
if (iStep < 0) { console.error("stepper introuvable"); process.exit(2); }
let bStart = s.lastIndexOf("<script>", iStep);
let bEnd = s.indexOf("</script>", iStep);
if (bStart < 0 || bEnd < 0) { console.error("bloc script introuvable"); process.exit(2); }
let blk = s.slice(bStart + 8, bEnd);
const cnt = (x) => blk.split(x).length - 1;
const rep1 = (x, y, n) => {
  const c = cnt(x);
  if (c !== (n || 1)) { console.error("ANCRE " + c + " occurrence(s) (attendu " + (n || 1) + ") : " + String(x).slice(0, 70)); process.exit(2); }
  blk = blk.split(x).join(y);
};

// ---- extraction du stepper (argument complet, virgule d appel incluse)
const S1 = ',/*#__PURE__*/React.createElement("div",{className:"mt-3 flex flex-wrap items-center gap-1.5"}';
const i1 = blk.indexOf(S1);
if (i1 < 0) { console.error("S1 introuvable"); process.exit(2); }
const i2 = blk.indexOf(",msg&&", i1);
if (i2 < 0) { console.error("fin du stepper introuvable"); process.exit(2); }
let nav = blk.slice(i1, i2); // ",/*#__PURE__*/React.createElement(...)"
blk = blk.slice(0, i1) + blk.slice(i2);

// ---- transformation du stepper en barre laterale
const navOps = [
  ['React.createElement("div",{className:"mt-3 flex flex-wrap items-center gap-1.5"}',
   'React.createElement("nav",{"aria-label":String.fromCharCode(201) + "crans du bilan",className:"no-print w-full space-y-1.5 lg:sticky lg:top-[128px] lg:w-60 lg:shrink-0 lg:self-start"}'],
  ['className:"flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition "',
   'className:"flex w-full flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition "'],
  ['React.createElement("span",{"aria-hidden":"true"},g.icon)',
   'React.createElement("span",{"aria-hidden":"true",className:"text-base"},g.icon)'],
  ['),g.lbl,gDone&&',
   '),/*#__PURE__*/React.createElement("span",{className:"flex-1"},g.lbl),gDone&&'],
  ['"ml-1 flex items-center gap-1"',
   '"ml-1 flex basis-full flex-wrap items-center justify-start gap-1 pt-1"'],
  ['"ml-auto flex items-center gap-2"',
   '"flex items-center gap-2 pt-1"'],
];
for (const op of navOps) {
  const c = nav.split(op[0]).length - 1;
  if (c !== 1) { console.error("ANCRE NAV " + c + " : " + op[0].slice(0, 70)); process.exit(2); }
  nav = nav.split(op[0]).join(op[1]);
}
nav = nav.slice(1); // retirer la virgule d appel de l ancien header

// ---- wrapper : nav laterale + main
const MAIN_OLD = '/*#__PURE__*/React.createElement("main",{className:"mx-auto max-w-5xl px-4 py-6"},screenNodes[screen])';
const MAIN_NEW = '/*#__PURE__*/React.createElement("div",{className:"bpm-layout mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 lg:flex-row"},' + nav + ',/*#__PURE__*/React.createElement("main",{className:"min-w-0 flex-1"},screenNodes[screen]))';
rep1(MAIN_OLD, MAIN_NEW);

// ---- CSS print : la wrapper ne doit pas imprimer ses paddings (8 occurrences : 1 par module)
rep1("main { padding: 0 !important; max-width: none !important; }",
    "main, .bpm-layout { padding: 0 !important; max-width: none !important; } .bpm-layout { display: block !important; }", 8);

s = s.slice(0, bStart + 8) + blk + s.slice(bEnd);
fs.writeFileSync(f, s);
console.log("S41 barre laterale compilee : OK (" + f + ", bloc " + blk.length + " chars)");
