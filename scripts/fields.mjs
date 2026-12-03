export const fields = {
  CS: {mark: '*', name: 'Computer Science'},
  CogSci: {mark: '†', name: 'Cognitive Science'}
};

export function fieldMarks(codes = []) {
  if (!codes.length) return '';
  const entries = codes.map(code => fields[code]);
  const names = entries.map(field => field.name).join(' and ');
  return '<sup class="field-marks" aria-hidden="true" title="'+names+'">'+entries.map(field => field.mark).join('')+'</sup><span class="visually-hidden"> ('+names+')</span>';
}

export const fieldKey = '<p class="field-key">'+Object.values(fields).map(({mark,name})=>'<span>'+mark+' = '+name+'</span>').join(' ')+'</p>';
