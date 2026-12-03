// Each search receives only these premises. A letter such as a denotes an
// arbitrary set unless the exercise says more about it.
const extensionality=['∀a b. ((∀x (x ∈ a ↔ x ∈ b)) → a = b)',
  'Extensionality: sets with exactly the same members are equal.'];
const pair=(a,b)=>'∃p ∀x (x ∈ p ↔ (x = '+a+' ∨ x = '+b+'))';
const subsets='∃p ∀x (x ∈ p ↔ ∀y (y ∈ x → y ∈ a))';
const minimal='∃y (y ∈ a ∧ ∀z (z ∈ a → z ∉ y))';
const separated='∃r ∀x (x ∈ r ↔ (x ∈ a ∧ x ∉ x))';

// Open the existential and try its fresh representative as the witness of
// the goal. The worker still has to derive both the existential and its use.
const useWitness=(from,as)=>[{from,as},{witness:as}];
function challenge(id,axioms,title,question,note,givens,goal,hints){
  return {id:'zf-'+id,group:'ZF set theory',axioms,title,question,note,
    source:['A guide to the ZF axioms (PDF)','https://math.colorado.edu/~mayr/teaching/math2001fall20/ZF.pdf'],
    premises:givens.map(([f])=>f),glosses:givens.map(([,text])=>text),goal,hints};
}
export const zfChallenges=[
  challenge('no-universal-set','Separation','Why there is no set of all sets',
    'Pick any set a. Can you construct a set that is missing from it?',
    'Separation gives us a set r containing exactly those members of a that do not contain themselves. Suppose r belonged to a. What would its defining rule say about r ∈ r?',
    [['∀a '+separated,'Separation, for the condition x ∉ x: collect precisely those members of a that are not members of themselves.']],
    '∃r (r ∉ a)',[...useWitness(separated,'r'),{clash:'r ∈ r'}]),
  challenge('empty-twins','Extensionality','Two names for nothing',
    'Two sets are both empty. Could they still be different sets?',
    'Call one set a and write ∅ for the empty set. The proof shows that a and ∅ have exactly the same members.',
    [extensionality,['∀x (x ∉ a ∧ x ∉ ∅)','Given: neither a nor ∅ has any members.']],
    'a = ∅'),
  challenge('singleton','Pairing','Pair a set with itself',
    'The Pairing axiom lets you put two sets into a new set. What if you give it the same set twice?',
    'Pair a with a. The goal asks for a set s with exactly one member: a itself.',
    [['∀a b. '+pair('a','b'),'Pairing: for any a and b there is a set whose members are exactly a and b.']],
    '∃s ∀x (x ∈ s ↔ x = a)',useWitness(pair('a','a'),'p')),
  challenge('power-set','Power Set','A set to hold any set',
    'Give me any set, even the empty set. Can I find a set that contains it as a member?',
    'Try the power set of a as the container. It holds all the subsets of a. Does a qualify as a subset of itself?',
    [['∀a '+subsets,'Power Set: for any a there is a set p whose members are exactly the subsets of a.']],
    '∃p (a ∈ p)',useWitness(subsets,'p')),
  challenge('foundation','Foundation','A member that misses itself',
    'Pick a nonempty set. Can you find a member of it that does not contain itself?',
    'Foundation supplies a member y with a ∩ y = ∅: the two sets have nothing in common. Try putting y inside itself and see where it would have to belong.',
    [['∀a ((∃x (x ∈ a)) → '+minimal+')','Foundation (Regularity): every nonempty set has a member disjoint from it.'],
     ['∃x (x ∈ a)','Given: a has at least one member.']],
    '∃y (y ∈ a ∧ y ∉ y)',useWitness(minimal,'m')),
  challenge('empty-union','Union and Extensionality','Unpack the empty set',
    'A union unpacks its members and gathers what was inside. What do you get when there are no sets to unpack?',
    '⋃∅ is the union of the empty family of sets. First show that nothing belongs to ⋃∅. Then use Extensionality to identify it.',
    [extensionality,['∀x (x ∉ ∅)','The empty set has no members.'],
     ['∀x (x ∈ ⋃∅ ↔ ∃y (y ∈ ∅ ∧ x ∈ y))','Union: a member of ⋃∅ would have to belong to some set in the empty family.']],
    '⋃∅ = ∅')
];
