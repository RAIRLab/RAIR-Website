function theorem(id,title,goal,question,note){
 return {id,group:'Tautologies',title,goal,question,note,premises:[]};
}

export const tautologies=[
 theorem('explosion','Principle of explosion','(P ∧ ¬P) → Q',
  'Suppose a set of claims tells you both P and its negation. Can you derive Q even if it has nothing to do with P?',
  'Assume the conjunction and take it apart. In the indirect proof of Q, the two halves already contradict each other.'),
 theorem('peirces-law','Peirce’s law','((P → Q) → P) → P',
  'Suppose all you need in order to prove P is a proof of “if P, then Q.” Can you use that promise to prove P?',
  'Try assuming ¬P. Under that assumption, a temporary P gives a contradiction, so you can derive Q and establish P → Q. Now use the promise.'),
 theorem('excluded-middle','Law of excluded middle','P ∨ ¬P',
  'Can you prove that either P or its negation holds without knowing which one?',
  'Deny the whole disjunction. A temporary P would establish the disjunction, so you can derive ¬P. But that establishes the disjunction too.'),
 theorem('noncontradiction','Law of noncontradiction','¬(P ∧ ¬P)',
  'Can a statement and its negation both hold?',
  'Assume the conjunction. Its two parts are exactly the pair you need to discharge that assumption by negation introduction.'),
 theorem('double-negation','Double-negation elimination','¬¬P → P',
  'If denying P leads to a contradiction, what can you conclude about P in classical logic?',
  'Assume ¬¬P. A temporary assumption of ¬P immediately contradicts it.'),
 theorem('contraposition','Contraposition','(P → Q) ↔ (¬Q → ¬P)',
  'Does “if P, then Q” say the same thing as “if not Q, then not P”?',
  'The biconditional asks for both directions. In the reverse direction, assume P and try denying Q.'),
 theorem('de-morgan','De Morgan’s law for disjunction','¬(P ∨ Q) ↔ (¬P ∧ ¬Q)',
  'Is denying “P or Q” the same as denying each of P and Q?',
  'In one direction, try each disjunct separately. In the other, split a supposed P ∨ Q into cases: each case contradicts one of the two denials.')
];
