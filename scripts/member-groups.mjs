export const memberGroups = [
  {id: 'current-members', name: 'Current members'},
  {id: 'associated-faculty', name: 'Affiliated Faculty'},
  {id: 'affiliated-researchers', name: 'Affiliated Researchers'}
];

export const membersInGroup = (people, id) =>
  people.filter(p => (p.group ?? 'current-members') === id);
