const banner=document.querySelector('.sponsor-banner');
const track=banner.querySelector('.sponsor-track');
const toggle=banner.querySelector('.sponsor-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// The duplicate stays clickable but out of the tab order and accessibility tree.
const copy=track.firstElementChild.cloneNode(true);
copy.setAttribute('aria-hidden','true');
for(const link of copy.querySelectorAll('a')) link.tabIndex=-1;
track.append(copy);

let paused=false;
function update() {
  banner.dataset.scrolling=String(!reduced.matches && !paused);
  toggle.hidden=reduced.matches;
  toggle.textContent=paused?'Resume':'Pause';
  toggle.setAttribute('aria-label',paused?'Resume sponsor scrolling':'Pause sponsor scrolling');
}
toggle.addEventListener('click',()=>{paused=!paused;update()});
reduced.addEventListener('change',update);
update();
