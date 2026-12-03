const banner=document.querySelector('.sponsor-banner');
const track=banner.querySelector('.sponsor-track');
const toggle=banner.querySelector('.sponsor-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// Only the original list is announced. The duplicate completes the visual loop.
const copy=track.firstElementChild.cloneNode(true);
copy.setAttribute('aria-hidden','true');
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
