import {parseProblem} from './formula.js';
import {setChallenges} from './set-challenges.js';
import {zfChallenges} from './zf-challenges.js';
import {algebraChallenges} from './algebra-challenges.js';
import {tautologies} from './tautologies.js';

const mansion = [
 '∃x (L(x) ∧ K(x,a))',
 'L(a)', 'L(b)', 'L(c)',
 '∀x (L(x) → (x = a ∨ (x = b ∨ x = c)))',
 '∀x y. (K(x,y) → H(x,y))',
 '∀x y. (K(x,y) → ¬R(x,y))',
 '∀x (H(a,x) → ¬H(c,x))',
 '∀x (x ≠ b → H(a,x))',
 '∀x (¬R(x,a) → H(b,x))',
 '∀x (H(a,x) → H(b,x))',
 '∀x ∃y ¬H(x,y)', 'a ≠ b',
 // Identity is not a primitive inference in this exhibit. State the two
 // instances of substitutivity that this argument needs, as visible premises.
 '∀x y. (x = y → (K(x,a) → K(y,a)))',
 '∀x (x = b → (H(b,b) → H(b,x)))'
];
const mansionClues=[
 'A resident killed Agatha.', 'Agatha lives there.', 'The butler lives there.', 'Charles lives there.',
 'Every resident is one of the three suspects.', 'Killers hate their victims.', 'Killers are never richer than their victims.',
 'Charles hates nobody Agatha hates.', 'Agatha hates everyone except possibly the butler.',
 'The butler hates anyone who is not richer than Agatha.', 'The butler hates anyone Agatha hates.',
 'Each person has someone they do not hate.', 'Agatha and the butler are different people.',
 'Equality: exchange two names for the killer.', 'Equality: exchange two names for the person the butler hates.'
];
const noZero='∀x (s(x) ≠ 0)', injective='∀x y. (s(x) = s(y) → x = y)';
const addZero='∀x (x + 0 = x)';
const addNext='∀x y z. (x + y = z → x + s(y) = s(z))';
const additionClues=[[addZero,'Adding zero leaves a number unchanged.'],[addNext,'One more step in the second addend advances the sum by one.']];
function peanoPuzzle(id,title,question,clues,goal,note='s(n) denotes the successor of n.'){
 return {id,group:'Peano arithmetic',title,question,note,premises:clues.map(([f])=>f),glosses:clues.map(([,text])=>text),goal};
}

// Each speaker contributes exactly one biconditional: their statement is
// true if and only if they are a knight. Silence contributes no premise.
function islandPuzzle(id,title,cast,statements,goal,splitOn){
 const names={a:'Ada',b:'Ben',c:'Cy'};
 const glosses=statements.map(([who,quote])=>names[who]+' says, “'+quote+'”');
 const question=glosses.join(' ')+' Who is a knight, and who is a knave?';
 const premises=statements.map(([who,,claim])=>'K('+who+') ↔ ('+claim+')');
 if(splitOn){
  premises.push('K('+splitOn+') ∨ ¬K('+splitOn+')');
  glosses.push(names[splitOn]+' must be either a knight or a knave.');
 }
 const key=[...cast].map(k=>k+' = '+names[k]).join(', ');
 const note='Knights always tell the truth; knaves always lie. Everyone is one or the other. Here '+key+'. K(x) means “x is a knight.” Each ↔ connects a speaker to what they said.';
 return {id,group:'Knights and Knaves',title,question,note,premises,glosses,goal};
}
export const challenges=[
 ...tautologies,
 {id:'dreadbury',group:'Logic puzzles',title:'Dreadbury Mansion',question:'Aunt Agatha was killed. Can the clues rule out Charles and the butler?',note:'a = Agatha, b = the butler, c = Charles. L(x): x lives in the mansion. K(x,y): x killed y. H(x,y): x hates y. R(x,y): x is richer than y. The last two premises let the proof exchange names for the same person. The search uses case hints to choose witnesses and suspects; it still has to prove every step.',source:['TPTP benchmark PUZ001+1','https://seetptp.tptp.org/file/TPTPWorld/TPTP/Problems/PUZ/PUZ001%2B1.p'],premises:mansion,glosses:mansionClues,goal:'K(a,a)',
 hints:[
  {from:mansion[0],as:'suspect'},
  {from:'suspect = a ∨ (suspect = b ∨ suspect = c)'},
  {from:'suspect = b ∨ suspect = c'},
  {from:'∃y ¬H(b,y)',as:'exception'},
  {lemma:'exception = b'}
 ]},
 {id:'witnesses',group:'Logic puzzles',title:'Two witnesses, one meeting',question:'Someone guides everyone, and someone is a student. Can you prove there is a guide and a student they guide, without knowing either name?',premises:['∃x ∀y Guides(x,y)','∃y Studies(y)'],goal:'∃x ∃y (Studies(y) ∧ Guides(x,y))'},
 islandPuzzle('knights-at-the-gate','Two at the gate','ab',[
  ['a','Ben and I are both knights.','K(a) ∧ K(b)'],
  ['b','Ada is a knave.','¬K(a)']
 ],'¬K(a) ∧ K(b)'),
 islandPuzzle('knights-silent-ferryman','The silent ferryman','ab',[
  ['a','At least one of us is a knave: either Ben the ferryman or me.','¬K(a) ∨ ¬K(b)']
 ],'K(a) ∧ ¬K(b)','a'),
 islandPuzzle('knights-same-kind','The same kind','abc',[
  ['a','Ben is a knight.','K(b)'],
  ['b','Cy is a knave.','¬K(c)'],
  ['c','Ada and Ben are the same kind.','K(a) ↔ K(b)']
 ],'¬K(a) ∧ ¬K(b) ∧ K(c)'),
 islandPuzzle('knights-vouch','A chain of endorsements','abc',[
  ['a','Ben is a knight.','K(b)'],
  ['b','Cy is a knight.','K(c)'],
  ['c','Ada is a knave and Ben is a knight.','¬K(a) ∧ K(b)']
 ],'¬K(a) ∧ ¬K(b) ∧ ¬K(c)'),
 ...setChallenges,
 ...zfChallenges,
 {id:'two-is-not-one',group:'Peano arithmetic',title:'2 ≠ 1',question:'If two equaled one, cancelling a successor would make one equal to zero. Can a successor be zero?',premises:[noZero,injective],goal:'2 ≠ 1'},
 peanoPuzzle('two-plus-two','2 + 2 = 4',
  'Adding zero leaves a number unchanged: 1 + 0 = 1. Start the same way with 2 + 0 = 2. How do you get from there to 2 + 2?',
  additionClues,'2 + 2 = 4'),
 {id:'add-one',group:'Peano arithmetic',title:'For every n, n + 1 is its successor',question:'Can the same argument work for any starting number? Here the goal is a statement about every natural number.',premises:[addZero,addNext],goal:'∀n (n + 1 = s(n))'},
 {id:'zero-times-two',group:'Peano arithmetic',title:'0 × 2 = 0',question:'What happens when you add zero to a running total twice?',note:'Here s(y) is the successor of y. The multiplication step specializes repeated addition to zero as the first factor. Each new successor adds one more zero to the previous product.',premises:[addZero,'∀y z w. (0 × y = z → (z + 0 = w → 0 × s(y) = w))','∀x (x × 0 = 0)'],goal:'0 × 2 = 0'},
 peanoPuzzle('missing-dial','The missing dial setting','One click advances an unknown dial setting to 4; two clicks advance it to 5. Find a single starting number that fits both readings.',
  additionClues,'∃n (n + 1 = 4 ∧ n + 2 = 5)','The existential goal asks for a witness: one value of n that makes both equations true.'),
 peanoPuzzle('egg-carton','Turn the egg carton','Two rows of three eggs become three rows of two when you turn the carton. Can you count six both ways without assuming multiplication commutes?',[
  ['∀x (x × 0 = 0)','Zero rows hold zero eggs.'],
  ['∀n r. (2 × n = r → 2 × s(n) = s(s(r)))','A new row of two adds two successor steps.'],
  ['∀n r. (3 × n = r → 3 × s(n) = s(s(s(r))))','A new row of three adds three successor steps.']
 ],'2 × 3 = 6 ∧ 3 × 2 = 6'),
 peanoPuzzle('odd-sock','The odd sock','Five socks come out of the dryer. Can you pair them all without leaving a sock behind?',[
  ['E(0)','Zero socks can be paired with none left over.'],
  ['∀n (E(s(n)) ↔ ¬E(n))','Adding one sock switches the count between even and odd.']
 ],'¬E(5)','E(n) means n is even. The two premises define parity recursively.'),
 peanoPuzzle('fibonacci-pairs','Fibonacci pairs','Start with 0 and 1. At each step, keep the second number and add the two numbers to get its new partner. Can you reach the pair (2, 3)?',[
  ...additionClues,['F(0,1)','The starting pair is (0, 1).'],
  ['∀x y z. (F(x,y) → (x + y = z → F(y,z)))','From a pair (x, y) and its sum z, form the pair (y, z).']
 ],'F(2,3)','F(x, y) means x and y occur consecutively in that order in the Fibonacci sequence. Each transition needs a proof of the sum.'),
 peanoPuzzle('successor-fixed-point','Can a counter stand still?','Prove that advancing a natural number by one always changes it, no matter how large the number is.',[
  [noZero,'Zero is never a successor.'],[injective,'Equal successors have equal predecessors.'],
  ['(1 ≠ 0 ∧ (∀n (s(n) ≠ n → s(s(n)) ≠ s(n)))) → (∀n (s(n) ≠ n))','Induction for this claim: prove it at zero and show that it passes from n to its successor.']
 ],'∀n (s(n) ≠ n)','This is induction on the property “s(n) differs from n.” The induction instance is a premise; the prover must establish both the base case and the induction step.'),
 ...algebraChallenges
];
// Old bookmarks open the merged problem without adding a second menu or tour entry.
const mergedIds=new Map([['barber','russells-paradox'],['russells-catalogue','russells-paradox'],['one-plus-zero','two-plus-two']]);
export function challengeById(id){
 const current=mergedIds.get(id)??id;
 return challenges.find(c=>c.id===current);
}
export const challengeText=c=>c.premises.join('; ')+' ⊢ '+c.goal;
export function challengeProblem(c){return parseProblem(challengeText(c))}
// Hints select proof obligations; they are never added to the givens.
export function challengeHints(c){
 const plan=c.hints?.map(h=>h.witness?h:{...h,f:parseProblem(h.from??h.lemma??h.clash).goal});
 return c.via?{via:c.via.map(t=>parseProblem('T('+t+')').goal.args[0]),plan}:plan;
}

// Draw twice from the picker, then generate one goal. Give each eligible
// challenge a turn before repeating one, even when a resize changes what fits.
export function challengeRotation(random=Math.random){
 let slot=0,turn=0;
 const lastSeen=new Map();
 return fits=>{
  slot=(slot+1)%3;
  if(slot===0)return null;
  const candidates=challenges.filter(c=>fits(challengeProblem(c),c));
  if(!candidates.length)return null;
  const oldest=Math.min(...candidates.map(c=>lastSeen.get(c.id)??0));
  const choices=candidates.filter(c=>(lastSeen.get(c.id)??0)===oldest);
  const c=choices[Math.floor(random()*choices.length)];lastSeen.set(c.id,++turn);return c;
 };
}
