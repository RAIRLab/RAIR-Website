// The equality schemas are ordinary visible premises, just as in Dreadbury.
// A via list only suggests intermediate terms; it adds no equations.
const assoc=['∀x y z. ((x × y) × z = x × (y × z))','Group axiom · Associativity: regroup three factors without changing their order.'];
const leftId=['∀x (e × x = x)','Group axiom · Left identity: doing nothing before a move leaves it unchanged.'];
const rightId=['∀x (x × e = x)','Group axiom · Right identity: doing nothing after a move leaves it unchanged.'];
const leftInv=['∀x (inv(x) × x = e)','Group axiom · Left inverse: a move after its inverse gives the identity.'];
const sym=['∀x y. (x = y → y = x)','Equality · Read an equation in either direction.'];
const trans=['∀x y z. (x = y → (y = z → x = z))','Equality · Chain two equations through their common term.'];
const mulLeft=['∀x y z. (x = y → x × z = y × z)','Equality · Replace the left factor by an equal one.'];
const mulRight=['∀x y z. (x = y → z × x = z × y)','Equality · Replace the right factor by an equal one.'];
const addComm=['∀u v. (u + v = v + u)','Vector space axiom · Vector addition is commutative.'];
const oneVector=['v ∈ V','Given · Choose any vector v.'];

function puzzle(group,id,axioms,title,question,note,givens,goal,via,hints){
 return {group,id,axioms,title,question,note,goal,via,hints,
  premises:givens.map(([formula])=>formula),glosses:givens.map(([,gloss])=>gloss)};
}
const group=(...args)=>puzzle('Group theory',...args);
const vector=(...args)=>puzzle('Vector spaces',...args);
export const algebraChallenges=[
 group('group-identity','Identity','The move that fits anywhere',
  'Can you name one move that commutes with every move, even in a group where order matters?',
  'The product x × y means do x, then y. Try e, the identity, for the witness c. What do the two identity axioms say about the resulting products?',
  [leftId,rightId,['∀x y z. (x = z → (y = z → x = y))','Equality · Two elements equal to the same element are equal.']],
  '∃c ∀x (c × x = x × c)'),
 group('group-cup-swaps','Associativity, identity and inverse','Keep your eye on the cup',
  'A token starts on the left. Swap the left and middle cups (a), or the middle and right cups (b). Can these moves commute?',
  'Read products from left to right. Doing a, b, a sends the token to the right; b alone leaves it on the left. If a and b commuted, you could slide the first a past b. What would happen to the two adjacent swaps a?',
  [assoc,rightId,leftInv,['inv(a) = a','Given · The swap a is its own inverse.'],
   ['(a × b) × a ≠ b','Observation · These two shuffles leave the token under different cups.'],mulLeft,mulRight,sym,trans],
  'a × b ≠ b × a',['(b × a) × a','b × (a × a)','b × (inv(a) × a)','b × e'],[{clash:'(a × b) × a = b'}]),
 group('group-self-inverse','Associativity and identity','When every move undoes itself',
  'Suppose repeating any move restores the starting position. Must every pair of moves commute?',
  'The extra hypothesis also applies to the combined move a × b. The proof inserts two copies of a or b where their product is e, then regroups the factors. No rule for inverses of products is assumed.',
  [assoc,leftId,rightId,['∀x (x × x = e)','Hypothesis · Every element squares to the identity. An arbitrary group need not have this property.'],
   mulLeft,mulRight,sym,trans],
  '∀a b. (a × b = b × a)',
  ['(a × b) × e','(a × b) × (a × a)','(a × b) × (a × (e × a))',
   '(a × b) × (a × ((b × b) × a))','(a × b) × (a × (b × (b × a)))',
   '(a × b) × ((a × b) × (b × a))','((a × b) × (a × b)) × (b × a)','e × (b × a)']),

 vector('vector-round-trip','Additive inverse and commutativity','Walk the round trip backwards',
  'A backward step followed by its forward step brings you home. Prove that the forward step followed by its opposite does too.',
  'Here every variable denotes a vector, −v points in the direction opposite to v, and 0 is the zero vector. Expand subtraction before changing the order of the steps.',
  [['∀u v. (u − v = u + (−v))','Definition · Subtracting a vector means adding its opposite.'],addComm,
   ['∀v (−v + v = 0)','Vector space axiom · Adding a vector to its additive inverse gives the zero vector.'],trans],
  '∀v (v − v = 0)',['v + (−v)','−v + v']),
 vector('vector-double-detour','Scalar addition, unit and vector commutativity','Double the detour',
  'A plotter takes steps u and v. Can you double its total displacement by walking the reversed route twice?',
  'Start by writing 2 as 1 + 1. Distribute those two coefficients over the same displacement. What does a coefficient of one do? The coefficients 1 and 2 act on vectors in V through the scalar field.',
  [['u ∈ V ∧ v ∈ V','Given · Choose any two vectors u and v.'],
   ['1 ∈ ℕ ∧ 2 = 1 + 1','Arithmetic · One is natural, and two is the sum of two ones.'],
   ['∀u v. (u ∈ V → (v ∈ V → u + v ∈ V))','Vector space operation · Adding two vectors gives a vector.'],
   ['∀r s w. (r ∈ ℕ → (s ∈ ℕ → (w ∈ V → (r + s)w = rw + sw)))','Vector space axiom · Scalar multiplication distributes over the sum of two coefficients.'],
   ['∀w (w ∈ V → 1w = w)','Vector space axiom · The scalar unit acts as the identity.'],
   ['∀u v. (u ∈ V → (v ∈ V → u + v = v + u))',addComm[1]],
   ['∀p q w. (p = q → p w = q w)','Equality · Equal coefficients give equal scalar actions.'],
   ['∀x y. (x = y → x + x = y + y)','Equality · Substitute equal vectors in both places in a sum.'],trans],
  '2(u + v) = (v + u) + (v + u)',
  ['(1 + 1)(u + v)','1(u + v) + 1(u + v)','(u + v) + (u + v)']),
 vector('vector-scaling-dials','Scalar compatibility and commutativity in ℕ','Two scaling dials',
  'Two dials have natural-number settings a and b. Starting with any arrow v, do you get the same arrow whichever dial you turn first?',
  'Read a(bv) from the inside out: apply b, then a. A dial setting acts through its image in the scalar field. Combine each pair of scalings into one and compare the two coefficients.',
  [['a ∈ ℕ ∧ b ∈ ℕ','Given · Choose any two natural-number settings.'],oneVector,
   ['∀r s. (r ∈ ℕ → (s ∈ ℕ → r × s = s × r))','Arithmetic · Multiplication of natural coefficients commutes.'],
   ['∀r s v. (r ∈ ℕ → (s ∈ ℕ → (v ∈ V → r(sv) = (r × s)v)))','Vector space axiom · Successive scalar actions agree with the action of their product.'],
   ['∀p q. (p = q → pv = qv)','Equality · Replace a coefficient by an equal one on the fixed vector v.'],sym,trans],
  'a(bv) = b(av)',['(a × b)v','(b × a)v'])
];
