import {challenges,challengeById,challengeProblem,challengeText} from './challenges.js';
import {format} from './formula.js';
export function enableChallenges(launch){
 const $=id=>document.getElementById(id),select=$('challenge-picker'),panel=$('challenge-explanation');
 const compact=matchMedia('(max-width:740px), (max-height:550px)');
 function placeDescription(){panel.open=!panel.hidden&&!compact.matches}
 compact.addEventListener('change',placeDescription);
 function present(c,p){
  $('challenge-clues').open=false;panel.hidden=!c;placeDescription();panel.scrollTop=0;
  if(!c)return;
  $('challenge-title').textContent=c.title;
  $('challenge-group').textContent=c.axioms?c.group+' · '+c.axioms:c.group;
  $('challenge-question').textContent=c.question;
  const note=c.note??(c.group==='Peano arithmetic'?'s(n) is the next number after n. '+(c.id==='two-is-not-one'?'No successor is zero, and equal successors have equal predecessors.':c.premises.length>1?'The addition rules say that adding zero keeps the starting number and that one more successor advances the sum by one.':'The premise is the zero rule for addition.'):'');
  $('challenge-note').replaceChildren(document.createTextNode(note));
  if(c.source){
   const a=document.createElement('a');a.href=c.source[1];a.textContent=c.source[0];$('challenge-note').append(' ',a,'.');
  }
  $('challenge-premises').replaceChildren(...p.premises.map((f,i)=>{
   const li=document.createElement('li'),span=document.createElement('span');span.className='math';span.textContent=format(f);
   if(c.glosses)li.append(c.glosses[i]+' ');
   li.append(span);return li;
  }));
  $('challenge-target').textContent=(p.premises.length?'Goal: ':'No premises. Goal: ')+format(p.goal);
 }
 function selectChallenge(c){
  launch(challengeProblem(c),c);
 }
 select.onchange=()=>{
  const choice=challengeById(select.value);
  select.value=''; // Keep the prompt available, including for a replay of the same challenge.
  if(choice)selectChallenge(choice);
 };
 const reading=()=>panel.open&&(compact.matches||$('challenge-clues').open);
 return {present,selectChallenge,reading,match:text=>challenges.find(c=>challengeText(c)===text.trim())};
}
