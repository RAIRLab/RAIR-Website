// All set definitions used by the search are visible premises. Membership
// itself has no built-in axioms, so Russell's puzzle needs no set to exist.
const puzzle=(id,title,question,note,clues,goal)=>({
  id,group:'Set theory',title,question,
  note:'Read x ∈ a as “x belongs to a” and x ∉ a as “x does not belong to a.” '+note,
  premises:clues.map(([f])=>f),glosses:clues.map(([,text])=>text),goal
});

export const setChallenges=[
  puzzle('exclusive-invitation','The exclusive invitation',
    'Two clubs are throwing a party. Only people who belong to exactly one club get an invitation. A guest from the first club was invited. Could they belong to the second club too?',
    'The rosters are a and b. Their union (a ∪ b) includes members of either club; their intersection (a ∩ b) includes only members of both. The invitation list d leaves out that overlap.',
    [['∀x (x ∈ d ↔ (x ∈ a ∪ b ∧ x ∉ a ∩ b))','Invite members of the union who are outside the intersection.'],
     ['∀x (x ∈ a ∩ b ↔ (x ∈ a ∧ x ∈ b))','A guest is in the overlap exactly when they belong to both clubs.'],
     ['c ∈ d ∧ c ∈ a','The guest was invited and belongs to the first club.']],
    'c ∉ b'),
  puzzle('power-set-empty','An empty bag of marbles',
    'A power set is the collection of all subsets of a set. Does the empty set belong to the power set of your marbles, even if you own no marbles?',
    'Here a is your set of marbles, ∅ is the empty set, and p is the power set of a. To be a subset of a, every member of ∅ must also be a member of a.',
    [['∀x (x ∉ ∅)','Nothing belongs to the empty set.'],
     ['∀y ((∀x (x ∈ y → x ∈ a)) ↔ y ∈ p)','A set belongs to the power set exactly when every one of its members belongs to a.']],
    '∅ ∈ p'),
  puzzle('russells-paradox','Russell’s paradox',
    'A barber shaves exactly the people who do not shave themselves. Does the barber shave himself?',
    'In the set version, imagine a catalogue r that lists exactly the catalogues that do not list themselves. Read x ∈ r as “r lists x.” What does the listing rule say when x is r?',
    [],'¬∃r ∀x (x ∈ r ↔ x ∉ x)'),
  puzzle('cantors-guest-list','Cantor’s missing guest list',
    'Everyone writes a guest list. Make a new list of just the people who left themselves off their own list. Pick any author: can their list match the new one?',
    'Here f(x) is the list written by x, d is the new list, and a is any chosen author. This is Cantor’s diagonal argument: compare the two lists at a’s own entry.',
    [['∀x (x ∈ d ↔ x ∉ f(x))','Put a person on the new list exactly when they left themselves off their own.'],
     ['a ∉ f(a) ∨ a ∈ f(a)','The chosen author either omitted or included their own name.']],
    '¬∀x (x ∈ d ↔ x ∈ f(a))')
];
