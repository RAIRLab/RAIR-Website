import {search} from './logic.js';
let iterator;
onmessage=({data})=>{
  try{
    if(data.type==='start')iterator=search(data.problem,undefined,data.hints);
    if(iterator) {const step=iterator.next();postMessage(step.value);if(step.done)iterator=null}
  }catch{postMessage({type:'error'});iterator=null}
};
