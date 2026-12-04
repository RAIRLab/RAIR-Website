export function projectDirectory({sponsors,sponsorLabels,banner,projects}, logos, {esc,link}) {
  const sponsorMarks=banner.map(id=>{
    const {file,width,height,website}=logos[id];
    return '<li class="sponsor-cell" data-sponsor="'+esc(id)+'"><a href="'+esc(website)+'"><img src="/brand/sponsors/'+esc(file)+'" width="'+width+'" height="'+height+'" alt="'+esc(sponsors[id])+' ('+esc(id)+')"></a></li>';
  }).join('');
  const strip=`<section class="sponsor-banner" aria-labelledby="sponsor-heading">
    <div class="sponsor-bar"><h2 id="sponsor-heading">Past grant sponsors</h2>
      <button class="sponsor-toggle" type="button" aria-label="Pause sponsor scrolling" hidden>Pause</button></div>
    <div class="sponsor-window"><div class="sponsor-track"><ul class="sponsor-list">${sponsorMarks}</ul></div></div>
  </section>`;
  const displaySponsors=ids=>[...new Set(ids.map(id=>sponsorLabels[id]??id))]
    .map(id=>'<abbr title="'+esc(sponsors[id])+'">'+esc(id)+'</abbr>').join(' · ');
  const entries=projects.map(p=>`<article class="grant-entry" aria-labelledby="${esc(p.id)}">
    <div class="grant-meta"><span class="grant-period">${esc(p.period)}</span>
      <span class="grant-sponsors">${displaySponsors(p.sponsors)}</span></div>
    <div class="grant-copy"><h3 id="${esc(p.id)}">${esc(p.title)}</h3><p>${esc(p.description)}</p>
      <ul class="grant-links" aria-label="Sources for ${esc(p.title)}">${p.links.map(l=>'<li>'+link(l.url,l.label)+'</li>').join('')}</ul></div>
  </article>`).join('');
  return strip+'<section class="grant-list" aria-labelledby="research-projects"><h2 id="research-projects">Research projects <span>'+projects.length+'</span></h2>'+entries+'</section><script type="module" src="/assets/sponsor-banner.js"></script>';
}
