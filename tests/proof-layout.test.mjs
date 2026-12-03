import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseProblem} from '../src/web/formula.js';
import {search} from '../src/web/logic.js';
import {patterns} from '../src/web/problems.js';
import {challenges,challengeProblem,challengeHints} from '../src/web/challenges.js';
import {proofLayout,edgeLabelBox} from '../src/web/proof-layout.js';

function run(statement){
 const it=search(parseProblem(statement)),events=[];let s;
 while(!(s=it.next()).done)events.push(s.value);
 return {...s.value,events};
}
test('a successful detour and failed nodes do not occupy space in the final layout',()=>{
 const {proof,ids,events}=run('P ∧ (Q ∨ R) ⊢ (P ∧ Q) ∨ (P ∧ R)');
 const {positions}=proofLayout(proof);
 assert.ok(events.some(e=>e.type==='close'&&!ids.includes(e.id)));
 assert.ok(events.some(e=>e.type==='fail'));
 assert.deepEqual([...positions.keys()],ids);
 assert.equal(positions.get(proof.id).depth,0);
});
test('final deductions have centered parents, distinct nodes per level, and rule-premise order',()=>{
 for(const s of [...patterns,'P, P → Q ⊢ Q','P ⊢ P']){
  const {proof}=run(s),{positions,depth}=proofLayout(proof),levels=new Map();
  function walk(p,d){
   const here=positions.get(p.id);
   assert.equal(here.depth,d);
   assert.ok(Math.abs(here.x)<=.500001&&Math.abs(here.z)<=.500001);
   if(!levels.has(d))levels.set(d,new Set());
   const floor=[here.x,here.z].join(',');
   assert.ok(!levels.get(d).has(floor),s);levels.get(d).add(floor);
   const xs=p.kids.map(c=>positions.get(c.id).x);
   for(let i=1;i<xs.length;i++)assert.ok(xs[i]>xs[i-1],s);
   for(const axis of ['x','z'])if(xs.length){
    const ends=[p.kids[0],p.kids.at(-1)].map(c=>positions.get(c.id)[axis]);
    assert.ok(Math.abs(here[axis]-(ends[0]+ends[1])/2)<1e-8,s);
   }
   p.kids.forEach(c=>walk(c,d+1));
  }
  walk(proof,0);assert.equal(depth,levels.size-1);
 }
});

test('finished premises join the branches that cite them, once per name',()=>{
 const {proof}=run('Unused, R, P, Q ⊢ P ∧ (Q ∧ R)');
 const {vertices}=proofLayout(proof);
 assert.ok(!vertices.has('A1'));
 assert.ok(vertices.get('A3').depth<vertices.get('A2').depth);
 assert.ok(vertices.get('A3').x<vertices.get('A4').x);
 const shared=run('P, Q ⊢ P ∧ (Q ∧ P)').proof,layout=proofLayout(shared);
 assert.equal(layout.vertices.size,4); // two inferences and the two named givens
 const {depth,x}=layout.vertices.get('A1');
 assert.equal(depth,2);
 assert.ok(x>=layout.vertices.get(shared.id).x&&x<=layout.vertices.get(shared.kids[1].id).x);
 const direct=proofLayout(run('P, R ⊢ R').proof);
 assert.deepEqual([...direct.vertices],[['A2',{x:0,z:0,depth:0}]]);
});

test('Dreadbury branches occupy both floor axes, even viewed edge-on',()=>{
 const c=challenges.find(c=>c.id==='dreadbury'),it=search(challengeProblem(c),undefined,challengeHints(c));
 let out;while(!(out=it.next()).done){}
 const {vertices}=proofLayout(out.value.proof),points=[...vertices.values()];
 function width(points,a){
  const projected=points.map(p=>p.x*Math.cos(a)+p.z*Math.sin(a));
  return Math.max(...projected)-Math.min(...projected);
 }
 // A slanted sheet can look wide from both front and side but vanishes at
 // an intermediate angle. Check the full orbit and actual sibling levels.
 for(let i=0;i<36;i++)assert.ok(width(points,i*Math.PI/36)>.7);
 const ranks=new Map();
 for(const p of points){if(!ranks.has(p.depth))ranks.set(p.depth,[]);ranks.get(p.depth).push(p)}
 const busy=[...ranks.values()].filter(rank=>rank.length>=6);
 assert.ok(busy.length>=4);
 for(const rank of busy)assert.ok(width(rank,Math.PI/2)>.45);
});

test('rule labels stay on visible, uncrowded parts of their own edge',()=>{
 const p={x:20,y:50},c={x:100,y:50},q={x:180,y:50};
 const place=free=>edgeLabelBox(p,c,q,20,12,200,100,free);
 assert.deepEqual(place(()=>true),{x:90,y:44,w:20,h:12});
 const moved=place(box=>Math.abs(box.x-90)>10);
 assert.ok(moved&&Math.abs(moved.x-90)>10);
 assert.ok(Math.abs(moved.y-44)<1e-9);
 assert.equal(place(()=>false),null);
 assert.equal(edgeLabelBox(p,c,q,20,12,200,40,()=>true),null);
 assert.equal(edgeLabelBox(p,p,{x:21,y:50},20,12,200,100,()=>true),null);
});
