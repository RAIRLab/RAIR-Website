import {degrees} from './content-tables.mjs';
import {fieldMarks} from './fields.mjs';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const family=a=>a.sortName??a.name.split(' ').at(-1);
const byFamily=(a,b)=>family(a).localeCompare(family(b),'en')||a.name.localeCompare(b.name,'en');
export const alumniInDirectoryOrder = alumni => [...alumni].sort((a,b)=>
  degrees.indexOf(a.degree)-degrees.indexOf(b.degree)||b.year-a.year||byFamily(a,b));

function graduateRow(a,anchor){
  const name=a.url?'<a href="'+esc(a.url)+'">'+esc(a.name)+'</a>':esc(a.name);
  const org=a.organization;
  const employer=org?.url?'<a href="'+esc(org.url)+'">'+esc(org.label)+'</a>':esc(org?.label);
  const placement=[employer,esc(a.title)].filter(Boolean).join(' — ');
  return '<tr class="graduate" id="'+esc(anchor)+'"><th scope="row">'+name+fieldMarks(a.fields)+'</th><td class="graduation-year">'+esc(a.year)+(a.expected?' (expected)':'')+'</td><td>'+placement+'</td></tr>';
}

export function graduateList(alumni,degree){
  const id=degree.toLowerCase(),graduates=alumniInDirectoryOrder(alumni.filter(a=>a.degree===degree));
  if(degree==='Other'&&!graduates.length)return '';
  // Keep the first degree's existing permalink when someone earned multiple degrees.
  const row=a=>graduateRow(a,alumni.find(r=>r.slug===a.slug)===a?a.slug:a.slug+'-'+id);
  const rows=graduates.length?
    '<div class="alumni-scroll" tabindex="0" role="region" aria-labelledby="'+id+'-title"><table class="alumni-table" aria-labelledby="'+id+'-title"><thead><tr><th scope="col">Name</th><th scope="col" aria-sort="descending">Year</th><th scope="col">Now at</th></tr></thead><tbody>'+graduates.map(row).join('')+'</tbody></table></div>':
    '<p class="empty-degree">No graduates listed.</p>';
  return '<section class="graduates" id="'+id+'"><h3 class="section-title" id="'+id+'-title">'+degree+' alumni</h3>'+rows+'</section>';
}
