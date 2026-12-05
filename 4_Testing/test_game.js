// GreenGrid logic tests. Run with:  node test_game.js ../index.html
// Loads the game's own script with a tiny fake browser, so the real code is tested.
const fs = require("fs"), vm = require("vm");
const file = process.argv[2] || "../index.html";
const html = fs.readFileSync(file, "utf8");
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];

const els = {};
function El(){ return {children:[], style:{}, dataset:{}, innerHTML:"", textContent:"", className:"",
  classList:{add(){},remove(){},toggle(){}}, setAttribute(){}, appendChild(c){this.children.push(c)}, offsetWidth:0}; }
const store = {};
const ctx = vm.createContext({
  document:{getElementById:id=>els[id]||(els[id]=El()), querySelectorAll:()=>[], createElement:()=>El()},
  localStorage:{getItem:k=>store[k]??null, setItem:(k,v)=>{store[k]=v}},
  performance:{now:()=>Date.now()}, requestAnimationFrame:f=>f(Date.now()+1000), console
});
vm.runInContext(code, ctx);
const run = s => vm.runInContext(s, ctx);

let pass = 0, fail = 0; const rows = [];
function test(name, fn){ let ok=false, note=""; try { ok = !!fn(); } catch(e){ note = e.message; }
  (ok?pass++:fail++); rows.push([ok?"PASS":"FAIL", name, note]); console.log((ok?"PASS  ":"FAIL  ")+name+(note?"  ("+note+")":"")); }
const msg = () => els.msg.textContent;
function fresh(l=0){ run(`init(${l})`); }
// Level 1 map: row0 "OOBBOOBB" row2 "RRRRRRRR" row3 "OOORROOO"; cell index = row*8+col
test("T01 Tree on open land is placed and cost is deducted", ()=>{ fresh(); run(`choose("tree");place(0)`); return run("budget")===4850 && run("cells[0].fac")==="tree"; });
test("T02 Tree on a road is rejected", ()=>{ fresh(); run(`choose("tree");place(16)`); return run("budget")===5000 && run("cells[16].fac")===null && msg().includes("open land"); });
test("T03 Solar panel on a building roof is placed", ()=>{ fresh(); run(`choose("solar");place(2)`); return run("cells[2].fac")==="solar" && run("budget")===4200; });
test("T04 Solar panel on open land is placed", ()=>{ fresh(); run(`choose("solar");place(0)`); return run("cells[0].fac")==="solar"; });
test("T05 Rainwater harvesting on open land is rejected", ()=>{ fresh(); run(`choose("rain");place(0)`); return run("cells[0].fac")===null; });
test("T06 Rainwater harvesting on a building is placed", ()=>{ fresh(); run(`choose("rain");place(2)`); return run("cells[2].fac")==="rain" && run("budget")===4400; });
test("T07 Cycle track on a road is placed", ()=>{ fresh(); run(`choose("cycle");place(16)`); return run("cells[16].fac")==="cycle" && run("budget")===4700; });
test("T08 Cycle track on open land is rejected", ()=>{ fresh(); run(`choose("cycle");place(0)`); return run("cells[0].fac")===null; });
test("T09 Waste bin next to a road is placed", ()=>{ fresh(); run(`choose("bin");place(24)`); return run("cells[24].fac")==="bin"; });
test("T10 Waste bin far from buildings and roads is rejected", ()=>{ fresh(); run(`choose("bin");place(0)`); return run("cells[0].fac")===null; });
test("T11 Placing on an occupied cell is rejected", ()=>{ fresh(); run(`choose("tree");place(0);place(0)`); return run("budget")===4850 && msg().includes("already"); });
test("T12 Not enough budget blocks placement", ()=>{ fresh(); run(`budget=50;choose("tree");place(0)`); return run("cells[0].fac")===null && msg().includes("budget"); });
test("T13 Removing a facility refunds 50%", ()=>{ fresh(); run(`choose("solar");place(2);choose("remove");place(2)`); return run("cells[2].fac")===null && run("budget")===4600; });
test("T14 No facility selected shows a hint", ()=>{ fresh(); run(`place(0)`); return msg().includes("Select a facility"); });
test("T15 Score is 0 on an empty campus", ()=>{ fresh(); return run("score(totals())")===0; });
test("T16 Score matches the formula (2 solar + 2 rain + 1 tree = 35)", ()=>{ fresh(); run(`choose("solar");place(2);place(3);choose("rain");place(6);place(7);choose("tree");place(0)`); return run("score(totals())")===35; });
test("T17 Score never exceeds 100", ()=>{ fresh(); run(`cells.forEach(c=>c.fac=null);for(let i=0;i<64;i++)cells[i].fac="solar";`); return run("score(totals())")<=100; });
test("T18 Reset restores budget and empties the grid", ()=>{ fresh(); run(`choose("tree");place(0);init(0)`); return run("budget")===5000 && run("cells.every(c=>c.fac===null)"); });
test("T19 Level 2 and 3 are locked at the start", ()=>{ run("best=[0,0,0]"); return run("unlocked(1)")===false && run("unlocked(2)")===false && run("unlocked(0)")===true; });
test("T20 Reaching 50 on a level unlocks the next level", ()=>{ run("best=[50,0,0]"); const a=run("unlocked(1)")===true && run("unlocked(2)")===false; run("best=[0,0,0]"); return a; });
test("T21 Each level has an 8x8 map and a positive budget", ()=>run("LEVELS.every(L=>L.map.length===8&&L.map.every(r=>r.length===8)&&L.budget>0)"));
test("T22 Finish saves the best score", ()=>{ run("best=[0,0,0]"); fresh(); run(`choose("solar");place(2);place(3);choose("rain");place(6);place(7);choose("tree");place(0)`); els.finish.onclick(); return run("best[0]")===35; });
test("T23 Level switch loads the new level's budget", ()=>{ fresh(1); return run("budget")===4500 && run("lvl")===1; });
console.log(`\n${pass} passed, ${fail} failed, ${pass+fail} total`);
fs.writeFileSync("test_results.txt", rows.map(r=>r.join(" | ")).join("\n")+`\n\n${pass} passed, ${fail} failed, ${pass+fail} total\n`);
process.exit(fail?1:0);
