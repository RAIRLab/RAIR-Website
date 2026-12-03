import {test} from 'node:test';
import assert from 'node:assert/strict';
import {challenges,challengeProblem,challengeHints,challengeRotation} from '../src/web/challenges.js';
import {parseProblem,equal,freeNames} from '../src/web/formula.js';
import {search,checkProof,proofLines} from '../src/web/logic.js';
function solve(p,hints){
 const it=search(p,undefined,hints);let out;
 while(!(out=it.next()).done){}
 return out.value;
}
test('all selectable challenges derive the stated conclusion within the live worker budget',()=>{
 for(const c of challenges){
  const p=challengeProblem(c),result=solve(p,challengeHints(c));
  assert.equal(result.type,'done',c.id);
  assert.ok(equal(result.proof.f,p.goal)&&checkProof(result.proof,p.premises),c.id);
  assert.ok(result.proof.required.every(name=>name.startsWith('A')),c.id);
  if(c.id==='dreadbury'){
   const rules=proofLines(result.proof).map(l=>l.rule);
   for(const r of ['∃E','∨E','∀E','¬E'])assert.ok(rules.includes(r),r);
   assert.equal(c.glosses.length,p.premises.length);
  }
 }
});
test('case hints cannot stand in for missing evidence or arbitrary lemmas',()=>{
 const c=challenges.find(c=>c.id==='dreadbury'),p=challengeProblem(c);
 // Without a resident killer, the remaining clues also allow no killings.
 p.premises.shift();assert.equal(solve(p,challengeHints(c)).type,'limit');
 const unknown=parseProblem('Secret').goal;
 assert.equal(solve(parseProblem('Secret → Result ⊢ Result'),[{lemma:'Secret',f:unknown}]).type,'limit');
});
test('witness and contradiction hints cannot supply a missing axiom or prove one side of a clash',()=>{
 const c=challenges.find(c=>c.id==='zf-no-universal-set'),hints=challengeHints(c);
 const p=challengeProblem(c),done=solve(p,hints);
 assert.deepEqual(done.proof.required,['A1']);
 const rules=proofLines(done.proof).map(l=>l.rule);
 for(const rule of ['∀E','∃E','∃I','¬I'])assert.ok(rules.includes(rule));
 assert.equal(solve({...p,premises:[]},hints).type,'limit');
 const tryHint=(s,h)=>solve(parseProblem(s),challengeHints({hints:[h]})).type;
 assert.equal(tryHint('P(a) ⊢ ∃x Q(x)',{witness:'a'}),'limit');
 assert.equal(tryHint('R ⊢ ¬P',{clash:'R'}),'limit');
});
test('each Knights and Knaves puzzle has exactly one consistent assignment, and its goal identifies everyone',()=>{
 function trueFor(f,knights){
  const sub=g=>trueFor(g,knights);
  switch(f.kind){
   case 'atom':assert.equal(f.name,'K');return knights.has(f.args[0]);
   case 'not':return !sub(f.body);
   case 'and':return sub(f.left)&&sub(f.right);
   case 'or':return sub(f.left)||sub(f.right);
   case 'iff':return sub(f.left)===sub(f.right);
   default:throw Error('Unexpected island formula: '+f.kind);
  }
 }
 const puzzles=challenges.filter(c=>c.group==='Knights and Knaves');assert.ok(puzzles.length>=2);
 for(const c of puzzles){
  const {premises,goal}=challengeProblem(c);
  const people=[...new Set([...premises,goal].flatMap(f=>freeNames(f)))];
  const assignments=Array.from({length:2**people.length},(_,bits)=>new Set(people.filter((_,i)=>bits&(1<<i))));
  const consistent=assignments.filter(roles=>premises.every(f=>trueFor(f,roles)));
  assert.equal(consistent.length,1,c.title);
  assert.deepEqual(assignments.filter(roles=>trueFor(goal,roles)),consistent,c.title);
 }
});
test('the recursion clauses do not prove 2 + 2 = 3',()=>{
 const p=challengeProblem(challenges.find(c=>c.id==='two-plus-two'));
 p.goal=parseProblem('add(s(s(zero)),s(s(zero))) = s(s(s(zero)))').goal;
 assert.equal(solve(p).type,'limit');
});

test('the tour draws two picker challenges per generated goal, cycling through every eligible challenge',()=>{
 const next=challengeRotation(()=>0.5),allowed=c=>['Tautologies','Set theory','ZF set theory'].includes(c.group)||c.id==='dreadbury';
 const eligible=challenges.filter(allowed).map(c=>c.id).sort();
 const selected=[];
 for(let i=0;i<eligible.length*3;i++){
  const c=next((_,c)=>allowed(c));assert.equal(!!c,i%3!==2);
  if(c)selected.push(c.id);
 }
 assert.equal(selected.length,eligible.length*2);
 for(let i=0;i<selected.length;i+=eligible.length)assert.deepEqual(selected.slice(i,i+eligible.length).sort(),eligible);
});

test('tautology proofs discharge every assumption, including explosion and Peirce’s law',()=>{
 const catalog=challenges.filter(c=>c.group==='Tautologies');
 for(const c of catalog){
  const p=challengeProblem(c);assert.deepEqual(p.premises,[],c.id);
  const result=solve(p);assert.equal(result.type,'done',c.id);
  assert.deepEqual(result.proof.required,[],c.id);
 }
 for(const [id,formula] of [['explosion','(P ∧ ¬P) → Q'],['peirces-law','((P → Q) → P) → P']]){
  assert.ok(equal(challengeProblem(catalog.find(c=>c.id===id)).goal,parseProblem(formula).goal));
 }
 // Retrying an implication under an indirect assumption must not prove
 // this near miss: with P false and Q true, the whole formula is false.
 assert.equal(solve(parseProblem('((P → Q) → Q) → P')).type,'limit');
});
test('algebra paths cannot replace a missing axiom, observation or typing premise',()=>{
 for(const c of challenges.filter(c=>c.group==='Group theory'||c.group==='Vector spaces')){
  const p=challengeProblem(c),hints=challengeHints(c);
  const done=solve(p,hints);
  assert.deepEqual(done.proof.required,p.premises.map((_,i)=>'A'+(i+1)),c.id);
  for(const [i,gloss] of c.glosses.entries()){
   if(gloss.startsWith('Equality'))continue;
   const reduced={...p,premises:p.premises.filter((_,j)=>j!==i)};
   assert.equal(solve(reduced,hints).type,'limit',c.id+': '+gloss);
  }
 }
 // Intermediate terms alone cannot even chain two equations without a
 // transitivity premise, or lift an equation through an arbitrary function.
 assert.equal(solve(parseProblem('a = b; b = c ⊢ a = c'),{via:['b']}).type,'limit');
 assert.equal(solve(parseProblem('a = b ⊢ f(a) = f(b)'),{via:[]}).type,'limit');
});
