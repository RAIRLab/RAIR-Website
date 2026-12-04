import {generate,format,proofLines,proofInputs,namedPremises,goalSequent,formatSequent,dependencyText} from './logic.js';
import {witnessExample} from './problems.js';
import {parseProblem} from './formula.js';
import {ruleColor,ruleName} from './rules.js';
import {enableChallenges} from './challenge-picker.js';
import {challengeById,challengeHints,challengeProblem,challengeRotation} from './challenges.js';

const $=id=>document.getElementById(id),stage=$('proof-stage'),status=$('proof-status'),caption=$('activity'),details=$('proof-record');
const picker=$('branch-picker'),input=$('formula-input'),auto=$('autoplay'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const TOUR_MS=8200,names=ns=>ns.length?ns.join(', '):'∅';
let scene,worker,timer,watchdog,frame,run=0,paused=false,manualView=false,state='idle',problem,watching=null,live=0,elapsed=0,lastTime=0,lastSecond=-1,retries=0;
const branches=new Map(),key=new Map(),discharges=new Map(),rules=new Set(),recentPatterns=[];
const goalLine=$('goal'),measure=document.createElement('canvas').getContext('2d');
const nextChallenge=challengeRotation();
const formulas=$('formula-dialog'),inspector=$('inspector-dialog');
const examples=new Map([['witness',witnessExample],['drawer','K ∧ C ⊢ K'],['drawer-if','⊢ (K ∧ C) → K']]);
let generated=false,challengeUI,activeChallenge;
function addNames(items=[],addOptions=true){
 for(const h of items){if(key.has(h.name))continue;key.set(h.name,h.formula);
  const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');box.dataset.kind=h.name.startsWith('A')?'premise':'hypothesis';dt.textContent=(h.name.startsWith('A')?'Premise ':'Hypothesis ')+h.name;dd.textContent=h.formula+(discharges.has(h.name)?' · discharged by '+discharges.get(h.name):'');box.append(dt,dd);$('assumption-key').append(box);
  if(addOptions&&h.name.startsWith('H'))picker.add(new Option('Hypothesis '+h.name+' · '+h.formula,h.name))}
}
function inspect(id){
 watching=id;picker.value=id==null?'':String(id);describe();manageTour();
}
function describe(){
 if(typeof watching==='string'){
  const label=watching.startsWith('A')?'Given premise ':'Temporary hypothesis ';
  const status=watching.startsWith('A')?'':discharges.has(watching)?' · Discharged by '+discharges.get(watching):' · Local to its subproof';
  $('branch-summary').textContent=label+watching+': '+key.get(watching)+status;
  return;
 }
 const b=branches.get(watching??live);if(!b)return;
 const s=state==='done'&&b.id===0?'Conclusion':'Branch '+(b.id+1);
 const parts=[s+': '+formatSequent(b.scope,b.formula)];
 if(b.required)parts.push(dependencyText(b.required));
 else parts.push(b.failed?'No derivation on this branch':'Required assumptions not yet known');
 if(b.discharged?.length)parts.push('Discharged: '+names(b.discharged));
 if(b.via)parts.push('Connection: '+b.via+' ('+ruleName(b.via)+')');
 $('branch-summary').textContent=parts.join(' · ');
}
function edgeLegend(r){
 if(!r||rules.has(r))return;
 if(!rules.size){const title=document.createElement('strong');title.textContent='Connections';$('rule-legend').append(title)}
 rules.add(r);
 const span=document.createElement('span'),line=document.createElement('i');line.style.borderColor=ruleColor(r);
 span.append(line,document.createTextNode(r+' '+ruleName(r)));$('rule-legend').append(span);
}
function showLines(proof){
 $('proof-lines').replaceChildren(...proofLines(proof).map(l=>{
  const li=document.createElement('li'),f=document.createElement('span'),r=document.createElement('span');
  f.className='math';r.className='reason';f.textContent=l.formula;r.textContent=l.rule+' · from '+proofInputs(l)+' · '+dependencyText(l.required)+(l.discharged.length?' · discharge '+names(l.discharged):'');
  li.append(f,r);return li;
 }));
}
function finishInspector(proof,ids){
 const keep=new Set(ids),used=new Set();
 function references(p){if(p.ref)used.add(p.ref);p.kids.forEach(references)}references(proof);
 // Keep an inspected surviving branch selected. If its attempt disappears,
 // show its nearest surviving ancestor without releasing the camera hold.
 while(typeof watching==='number'&&!keep.has(watching))watching=branches.get(watching)?.parent??proof.id;
 if(typeof watching==='string'&&!used.has(watching))watching=proof.ref??proof.id;
 for(const opt of [...picker.options]){
  if(!opt.value)opt.textContent='Show conclusion';
  else if(/^[AH]/.test(opt.value)?!used.has(opt.value):!keep.has(Number(opt.value)))opt.remove();
 }
 picker.value=watching==null?'':String(watching);
 for(const id of branches.keys())if(!keep.has(id))branches.delete(id);
 key.clear();rules.clear();$('assumption-key').replaceChildren();$('rule-legend').replaceChildren();
 // The goal still has its full original context. Only the winning subproofs
 // contribute temporary hypotheses and rule colors to the finished display.
 addNames(namedPremises(problem.premises).map(h=>({name:h.name,formula:format(h.f)})));
 function visit(p){
  addNames(p.bind?.map(h=>({name:h.name,formula:format(h.f)})),false);
  if(p.rule)edgeLegend(p.rule);
  p.kids.forEach(visit);
 }
 visit(proof);
}
function stopWorker(){clearTimeout(timer);clearTimeout(watchdog);worker?.terminate();worker=null}
function fallback(){scene?.stop();scene=null;stage.hidden=true;$('text-proof').append(details);details.open=true;$('orbit-hint').hidden=true}
function canTour(){return state==='done'&&auto.checked&&!paused&&!manualView&&watching===null&&!challengeUI.reading()&&!formulas.open&&!inspector.open&&!document.hidden}
function playbackNote(text=''){
 const note=$('playback-note');note.textContent=text;note.hidden=!text;
}
function manageTour(){
 cancelAnimationFrame(frame);lastTime=0;lastSecond=-1;
 if(state==='done'){
  $('pause').disabled=!auto.checked;
  $('pause').textContent=manualView||paused||watching!==null?'Resume tour':'Pause';
 }
 if(canTour()){frame=requestAnimationFrame(tick);return}
 playbackNote(manualView?'Manual view':state==='done'?(auto.checked?'Next goal on hold':'Auto-advance off'):'');
}
function holdCamera(){
 // Per-proof hold: the worker may finish, but it may not move the user's
 // camera or replace this proof. A new tour starts at the hand-set angle.
 manualView=true;elapsed=0;manageTour();
}
function tick(t){
 if(!canTour()){manageTour();return}
 if(scene?.arranging){playbackNote('Arranging proof');lastTime=0;frame=requestAnimationFrame(tick);return}
 if(lastTime)elapsed+=Math.min(t-lastTime,120);lastTime=t;
 const phase=Math.min(1,elapsed/TOUR_MS);
 if(scene&&!reduced.matches)scene.orbit(phase);const remaining=Math.ceil((TOUR_MS-elapsed)/1000);
 if(remaining!==lastSecond){playbackNote('Next goal in '+remaining+' s');lastSecond=remaining}
 if(phase>=1){randomGoal();return}frame=requestAnimationFrame(tick);
}
function stopped(text,captionText){
 stopWorker();state='stopped';status.textContent=text;caption.textContent=captionText;$('record-note').textContent=captionText;
 $('pause').disabled=true;manageTour();describe();
}
function request(type,data={}){
 if(!worker)return;const token=run;
 clearTimeout(watchdog);watchdog=setTimeout(()=>{if(token===run)stopped('Search limit','Time limit reached; the formula remains undecided.')},3500);
 worker.postMessage({type,...data});
}
function next(delay=75){clearTimeout(timer);if(state==='search'&&!paused)timer=setTimeout(()=>request('next'),scene?(branches.size>30?12:delay):0)}
function onEvent(e,token){
 if(token!==run)return;clearTimeout(watchdog);
 if(e.type==='error')return stopped('Search unavailable','The search could not finish. Try a smaller formula.');
 if(e.type==='limit')return stopped('No proof found','No proof found within the search bounds. This is inconclusive.');
 let b=branches.get(e.id);if(e.type==='open'){
  const parent=branches.get(e.parent);b={...e,via:parent?.attempt};branches.set(e.id,b);addNames(e.scope);edgeLegend(b.via);
  const opt=document.createElement('option');opt.value=e.id;opt.textContent=(e.id+1)+'. '+e.formula;picker.append(opt);
  caption.textContent='Seeking '+e.formula;
 }else if(e.type==='use'){
  addNames(e.scope);if(e.parent===null)branches.set(e.id,{...e,required:[e.ref]});
  caption.textContent='Using '+e.ref+' · '+e.formula;
 }else if(e.type==='try'){b.attempt=e.rule;caption.textContent='Trying '+e.rule+' · '+ruleName(e.rule)}
 else if(e.type==='close'){for(const name of e.discharged)discharges.set(name,e.rule);Object.assign(b,{required:e.required,discharged:e.discharged});caption.textContent='Subgoal proved by '+e.rule}
 else if(e.type==='fail'){b.failed=true;caption.textContent='No derivation on this branch.'}
 else if(e.type==='backtrack'){retries++;caption.textContent='Backtracking · trying another inference'}
 scene?.event(e);live=(e.type==='use'?e.parent:e.id)??0;
 if(e.type==='done'){
  stopWorker();state='done';live=0;finishInspector(e.proof,e.ids);showLines(e.proof);status.textContent='Proof verified';$('proof-panel').dataset.status='verified';
  const count=$('proof-lines').childElementCount;caption.textContent=e.proof.ref?'Goal is assumption '+e.proof.ref:count+' inference'+(count===1?'':'s')+' · '+retries+' backtrack'+(retries===1?'':'s');
  $('record-note').textContent=e.proof.ref?'The goal is '+e.proof.ref+'. No inference is needed.':'Inputs are numbered proof lines or named assumptions. Each line lists the assumptions it still requires.';describe();manageTour();return
 }
 describe();next(e.type==='backtrack'||e.type==='fail'?280:e.type==='open'?125:65);
}
function start(p,isGenerated=false,challenge){
 run++;const token=run;stopWorker();cancelAnimationFrame(frame);problem=p;generated=isGenerated;activeChallenge=challenge;state='search';paused=false;manualView=false;watching=null;live=0;elapsed=0;lastTime=0;retries=0;
 branches.clear();key.clear();discharges.clear();rules.clear();picker.replaceChildren(new Option('Follow search',''));
 for(const id of ['proof-lines','assumption-key','rule-legend'])$(id).replaceChildren();
 const premises=namedPremises(p.premises).map(h=>({name:h.name,formula:format(h.f)}));
 addNames(premises);
 document.querySelector('.scope-guide .given').title=scene&&premises.length>6?'Select a blue dot to read its clue':'';
 for(const h of premises)picker.add(new Option('Premise '+h.name+' · '+h.formula,h.name));
 challengeUI.present(challenge,p);
 $('formula-error').textContent='';input.removeAttribute('aria-invalid');
 paintGoal(p,challenge);
 $('branch-summary').textContent=formatSequent(premises,format(p.goal));$('record-note').textContent='The derivation will appear here when the search finishes.';
 scene?.begin(premises);$('proof-panel').dataset.status='live';status.textContent='Searching';caption.textContent='Opening the goal';$('pause').textContent='Pause';$('pause').disabled=false;manageTour();
 worker=new Worker(new URL('./search-worker.js',import.meta.url),{type:'module'});worker.onmessage=({data})=>onEvent(data,token);
 worker.onerror=()=>{if(token===run)stopped('Search unavailable','The search worker could not finish.')};request('start',{problem:p,hints:challenge&&challengeHints(challenge)});
}
function paintGoal(p,challenge){
 const long=challenge&&p.premises.length&&(p.premises.length>4||!fitsGoal(p));
 goalLine.classList.toggle('long-sequent',!!long);
 goalLine.textContent=goalSequent(p);
 if(long){
  const givens=document.createElement('span'),end=document.createElement('span');
  givens.className='scroll-premises';givens.tabIndex=0;givens.setAttribute('role','group');givens.setAttribute('aria-label','Given premises; scroll to read or see Notation and premises in About this problem');
  givens.textContent=p.premises.map(f=>format(f)).join(', ');end.className='conclusion';end.textContent=format(p.goal);
  goalLine.replaceChildren(givens,' ⊢ ',end);
 }
}
function fitsGoal(p){
 const font=getComputedStyle(goalLine);
 measure.font=[font.fontStyle,font.fontWeight,font.fontSize,font.fontFamily].join(' ');
 return measure.measureText(goalSequent(p)).width<=goalLine.clientWidth-3;
}
function randomGoal(){
 const c=nextChallenge((p,c)=>c!==activeChallenge
  &&(fitsGoal(p)||(p.premises.length&&measure.measureText(format(p.goal)).width<=goalLine.clientWidth*.66)));
 if(c){start(challengeProblem(c),true,c);return}
 let pattern;
 const p=generate(crypto.getRandomValues(new Uint32Array(1))[0],(candidate,schema)=>{
  if((!problem&&!candidate.premises.length)||recentPatterns.includes(schema)||!fitsGoal(candidate))return false;
  pattern=schema;return true;
 });
 recentPatterns.push(pattern);if(recentPatterns.length>4)recentPatterns.shift();
 start(p,true);
}
$('new-goal').onclick=randomGoal;
function openDialog(dialog,focus){
 if(!dialog.open)dialog.showModal();
 focus.focus();manageTour();
}
$('edit-goal').onclick=()=>openDialog(formulas,input);
$('inspect-proof').onclick=e=>{e.preventDefault();openDialog(inspector,picker.hidden?inspector.querySelector('button'):picker)};
for(const dialog of [inspector,formulas])dialog.addEventListener('close',manageTour);
function returnToGraph(){formulas.close();$('proof-title').focus()}
$('pause').onclick=()=>{
 if(state==='done'&&(manualView||paused||watching!==null)){
  manualView=false;paused=false;inspect(null);return;
 }
 paused=!paused;$('pause').textContent=paused?'Resume':'Pause';if(state==='search'){status.textContent=paused?'Paused':'Searching';if(paused)clearTimeout(timer);else next()}manageTour()};
auto.onchange=()=>{if(auto.checked)manualView=false;manageTour()};picker.onchange=()=>inspect(picker.value===''?null:/^[AH]/.test(picker.value)?picker.value:Number(picker.value));
$('challenge-clues').addEventListener('toggle',manageTour);
$('challenge-explanation').addEventListener('toggle',manageTour);
document.addEventListener('visibilitychange',manageTour);
$('formula-form').onsubmit=e=>{e.preventDefault();
 try{const p=parseProblem(input.value);const c=challengeUI.match(input.value);if(c)challengeUI.selectChallenge(c);else start(p);returnToGraph()}
 catch(err){input.setAttribute('aria-invalid','true');$('formula-error').textContent=err.message;input.focus()}
};
for(const btn of document.querySelectorAll('[data-formula]'))btn.onclick=()=>{input.value=btn.dataset.formula;input.focus()};
async function init(){
 if(!window.Worker)return;
 if(!reduced.matches){
  try{const {makeScene}=await import('./scene.js');stage.hidden=false;scene=makeScene(stage,id=>{inspect(id);openDialog(inspector,picker)},holdCamera);inspector.append(details);details.open=false;$('orbit-hint').hidden=false}
  catch{fallback()}
 }else fallback();
 for(const id of ['auto-control','pause','new-goal','problem-entry','branch-picker','edit-goal','challenge-picker'])$(id).hidden=false;
 challengeUI=enableChallenges((p,c)=>start(p,false,c));
 const params=new URLSearchParams(location.search),challenge=challengeById(params.get('challenge'));
 if(challenge)challengeUI.selectChallenge(challenge);
 else if(examples.has(params.get('example'))){
  const id=params.get('example');input.value=examples.get(id);
  if(id.startsWith('drawer'))auto.checked=false; // Keep the worked example available to inspect.
  start(parseProblem(input.value));
 }
 else randomGoal();
 // Refit an unattended demo after a resize; never replace a visitor's own
 // formula or interrupt a proof they have paused or grabbed to inspect.
 new ResizeObserver(()=>{
  if(activeChallenge){paintGoal(problem,activeChallenge);return}
  if(generated&&auto.checked&&!paused&&!manualView&&watching===null&&!fitsGoal(problem))randomGoal()}).observe(goalLine);
 reduced.addEventListener('change',e=>{if(e.matches&&scene){fallback();manageTour()}});
 stage.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();manageTour()},true);
}
init();
