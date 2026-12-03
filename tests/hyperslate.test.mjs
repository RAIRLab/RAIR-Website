import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseProblem,equal,neg} from '../src/web/formula.js';
import {search,checkProof,proofLines} from '../src/web/logic.js';
import {ruleInfo} from '../src/web/rules.js';

const samples={
 '∀I':'∀x (P(x) ∧ Q(x)) ⊢ ∀x Q(x)','∀E':'∀x R(x) ⊢ R(f(a))',
 '∃I':'P(f(a)) ⊢ ∃x P(x)','∃E':'∃z (K(z) ∧ H(z)) ⊢ ∃z H(z)',
 '¬I':'Q → P, Q → ¬P ⊢ ¬Q','¬E':'¬Q → P, ¬Q → ¬P ⊢ Q',
 '∧I':'P, Q ⊢ P ∧ Q','∧E':'P ∧ Q ⊢ Q','∨I':'Q ⊢ P ∨ Q','∨E':'P ∨ Q, P → R, Q → R ⊢ R',
 '→I':'⊢ P → P','→E':'P → Q, P ⊢ Q','↔I':'P → Q, Q → P ⊢ P ↔ Q','↔E':'P ↔ Q, Q ⊢ P'
};
function solve(s){
 const p=parseProblem(s),it=search(p);let step;const events=[];
 while(!(step=it.next()).done)events.push(step.value);
 assert.equal(step.value.type,'done',s);
 return {proof:step.value.proof,p,events};
}
test('the ten connective and four first-order schemas finish as that rule, and no other rule is named',()=>{
 assert.deepEqual(Object.keys(ruleInfo).sort(),Object.keys(samples).sort());
 for(const [rule,s] of Object.entries(samples)){
  const {proof,p,events}=solve(s);assert.equal(proof.rule,rule,s);
  assert.ok(checkProof(proof,p.premises));
  assert.ok(events.every(e=>!e.rule||Object.hasOwn(samples,e.rule)));
  assert.ok(proofLines(proof).every(l=>Object.hasOwn(samples,l.rule)));
 }
});
test('both negation schemas really require complementary results under the same hypothesis',()=>{
 for(const rule of ['¬I','¬E']){
  const {proof,p}=solve(samples[rule]),[yes,no]=proof.kids,[h]=proof.bind;
  assert.ok(equal(neg(yes.f),no.f));assert.ok(yes.required.includes(h.name)&&no.required.includes(h.name));
  assert.deepEqual(proof.required,['A1','A2']);
  assert.equal(checkProof({...proof,kids:[yes,yes]},p.premises),false);
  assert.equal(checkProof({...proof,kids:[no]},p.premises),false);
  assert.equal(checkProof({...proof,bind:[{...h,f:neg(h.f)}]},p.premises),false);
 }
});
test('biconditional rules use separately scoped branches and direct two-input elimination',()=>{
 const {proof,p}=solve(samples['↔I']);
 assert.deepEqual(proof.kids.map(k=>k.rule),['→E','→E']);
 const [l,r]=proof.bind;assert.ok(proof.kids[0].required.includes(l.name));assert.ok(proof.kids[1].required.includes(r.name));
 const bad=structuredClone(proof);bad.kids[0].kids[1].ref=r.name;assert.equal(checkProof(bad,p.premises),false);
 for(const text of ['P ↔ Q, P ⊢ Q','P ↔ Q, Q ⊢ P']){
  const {proof:q,p:problem}=solve(text);assert.deepEqual(q.kids.map(k=>k.ref),['A1','A2']);
  assert.equal(checkProof({...q,kids:q.kids.slice(0,1)},problem.premises),false);
 }
});
test('reading an assumption makes no proof line or copy node, including repeated and local uses',()=>{
 for(const s of ['P ⊢ P','P ⊢ P ∧ P','⊢ P → P ∧ P']){
  const {proof,events}=solve(s),uses=events.filter(e=>e.type==='use');
  const name=s.startsWith('⊢')?'H1':'A1';assert.ok(uses.every(u=>u.ref===name));
  assert.ok(!events.some(e=>e.type==='open'&&e.formula==='P'));
  if(proof.ref){assert.equal(events.length,1);assert.deepEqual(proofLines(proof),[])}
  else assert.deepEqual(proofLines(proof)[0].deps,[name,name]);
 }
 const {proof,p}=solve('P ⊢ P');assert.equal(checkProof({...proof,rule:'given'},p.premises),false);
});
test('the supplied ASCII conjunction and disjunction are accepted',()=>{
 assert.ok(equal(parseProblem(String.raw`(P /\ Q) \/ ~R`).goal,parseProblem('(P ∧ Q) ∨ ¬R').goal));
});
test('the screenshot proof discharges the witness, depends only on the premise, and never copies either',()=>{
 const {proof:p,events}=solve('∃z (K(z) ∧ H(z)) ⊢ ∃z H(z)');
 const [base,sub]=p.kids,[h]=p.bind;
 assert.equal(p.rule,'∃E');assert.equal(base.ref,'A1');assert.equal(sub.rule,'∃I');
 assert.equal(sub.term,p.term);assert.equal(sub.kids[0].rule,'∧E');
 assert.equal(sub.kids[0].kids[0].ref,h.name);
 assert.deepEqual(sub.required,[h.name]);assert.deepEqual(p.required,['A1']);
 const uses=events.filter(e=>e.type==='use');
 assert.deepEqual(uses.map(e=>e.ref),['A1',h.name]);
 assert.ok(!uses[0].scope.some(e=>e.name===h.name));
 assert.ok(uses[1].scope.some(e=>e.name===h.name));
 assert.deepEqual(proofLines(p).map(l=>l.rule),['∧E','∃I','∃E']);
});
test('a witness cannot escape, depend on an outer name, or identify two different existential witnesses',()=>{
 const f=s=>parseProblem(s).goal,t=f('R(k)'),ex=f('∃x R(x)'),ref=(f,ref)=>({f,ref,kids:[]});
 const bogus={f:t,rule:'∃E',term:'k',bind:[{name:'H1',f:t}],kids:[ref(ex,'A1'),ref(t,'H1')]};
 assert.equal(checkProof(bogus,[ex]),false);
 const {proof:p,p:problem}=solve('∃x (P(x) ∧ Q(x)) ⊢ ∃x Q(x)');
 assert.equal(checkProof(p,[...problem.premises,f('S('+p.term+')')]),false);
 const bad=structuredClone(p);bad.kids[0].ref=p.bind[0].name;
 assert.equal(checkProof(bad,problem.premises),false);
 assert.notEqual(solve('S(k), ∃x (P(x) ∧ Q(x)) ⊢ ∃x Q(x)').proof.term,'k');
 for(const s of ['∃x P(x) ⊢ P(k)','P(k) ⊢ ∀x P(x)','∃x P(x) ⊢ ∀x P(x)','∃x P(x), ∃x Q(x) ⊢ ∃x (P(x) ∧ Q(x))']){
  const it=search(parseProblem(s));let r;while(!(r=it.next()).done){}assert.equal(r.value.type,'limit',s);
 }
});
