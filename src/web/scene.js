import {ruleInfo,ruleColor,ruleName} from './rules.js';
import {contextBrackets} from './logic.js';
import {branchLayout,proofLayout} from './proof-layout.js';
import * as THREE from '../vendor/three/three.module.min.js';

// Each assumption owns one vertex. A use is an edge from that vertex to
// the inference; occurrence slots only reserve space during tree layout.
export function makeScene(host,inspect,holdCamera) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x000000,0);
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
  const scene=new THREE.Scene(), world=new THREE.Group();scene.add(world);
  const camera=new THREE.OrthographicCamera(-8,8,5,-5,.1,100);
  let grid;
  scene.fog=new THREE.FogExp2();
  const nodes=new Map(), sphere=new THREE.SphereGeometry(.105,14,10), outer=new THREE.RingGeometry(.16,.185,36);
  const diamond=new THREE.CircleGeometry(.145,4),diamondRing=new THREE.RingGeometry(.17,.19,4);
  const dotMat=new Map(['premise','hypothesis','discharged','open','close','fail','selected']
    .map(state=>[state,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})]));
  function applyPalette(){
    const style=getComputedStyle(host),get=name=>style.getPropertyValue('--proof-'+name).trim();
    for(const [state,material] of dotMat)material.color.set(get(state));
    scene.fog.color.set(get('fog'));
    scene.fog.density=Number(get('fog-density'));
    if(grid){scene.remove(grid);grid.dispose()}
    grid=new THREE.GridHelper(70,70,get('grid-axis'),get('grid'));
    grid.position.y=-2.75;grid.material.transparent=true;grid.material.opacity=Number(get('grid-opacity'));
    grid.material.depthWrite=false;scene.add(grid);schedule();
  }
  // Projection and camera are Three.js; SVG gives each directed edge a
  // persistent arrowhead and an independently positioned, accessible label.
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const overlay=svg('svg'),defs=svg('defs');overlay.classList.add('proof-arrows');overlay.setAttribute('aria-label','Inference arrows');overlay.append(defs);host.append(overlay);
  for(const rule of Object.keys(ruleInfo)){
    const marker=svg('marker');marker.id='arrow-'+rule.codePointAt(0)+'-'+rule.at(-1);
    for(const [k,v] of Object.entries({viewBox:'0 0 8 8',refX:7,refY:4,markerWidth:7,markerHeight:7,orient:'auto'}))marker.setAttribute(k,v);
    const tip=svg('path');tip.setAttribute('d','M0 0 L8 4 L0 8 L2 4 Z');tip.setAttribute('fill',ruleColor(rule));marker.append(tip);defs.append(marker);
  }
  const labelLayer=document.createElement('div');labelLayer.className='labels';host.append(labelLayer);
  const slots=new Map(),edges=new Map(),localOwners=new Map();
  let yaw=-.14, tilt=.27, focus=null, finalLayout=null, fold=null, dragging=null, wasDragged=false, raf=0, last=0;
  let width=0,height=0,span=8,active=true,flight=null,manyPremises=false;
  function orbit(fraction){
    if(!flight)flight={yaw,tilt};
    const t=Math.min(1,Math.max(0,fraction)),s=t*t*(3-2*t);
    yaw=flight.yaw+2*Math.PI*s;tilt=flight.tilt+.24*Math.sin(Math.PI*s)**2;
    view();schedule();
  }
  const temp=new THREE.Vector3(), look=new THREE.Vector3(0,0,0);
  function view(){
    if(!width||!height)return;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
    const radius=Math.max(18,1.5*span);camera.far=radius*3;
    camera.position.set(radius*sy*ct,radius*st,radius*cy*ct);
    camera.lookAt(look);camera.updateMatrixWorld();
    // Keep ample room at the usual angle. At steeper angles or on a narrow
    // screen, expand only as far as the projected vertex bounds require.
    const ratio=width/height,roomX=Math.max(.6,1-32/width),roomY=Math.max(.6,1-40/height);
    let h=Math.max(6.9,span/ratio);
    for(const {target:{x,y,z}} of nodes.values()){
      h=Math.max(h,2*Math.abs(x*cy-z*sy)/(ratio*roomX),2*Math.abs(y*ct-(x*sy+z*cy)*st)/roomY);
    }
    if(fold)h=THREE.MathUtils.lerp(fold.oldHeight,h,fold.mix);
    camera.left=-h*ratio/2;camera.right=h*ratio/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();
  }
  function schedule(){if(!raf && active)raf=requestAnimationFrame(draw)}
  function resize(){width=host.clientWidth;height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);if(nodes.size)layout();else {view();schedule()}}
  function resetView(){flight=null;yaw=-.14;tilt=.27;view();schedule()}
  function layout(){
    if(!nodes.size)return;
    const root=slots.get(0),tree=finalLayout??(root?branchLayout(root):null);
    const maxDepth=tree?.depth??0,w=Math.max(3.8,6.7*width/Math.max(height,1)*.74);span=w+2;
    if(finalLayout){
      for(const n of nodes.values()){
        const {x,z,depth}=finalLayout.vertices.get(n.id),level=maxDepth?depth/maxDepth:.5;
        n.target.set(x*w,-2.25+4.7*level,z*w);
      }
      view();schedule();return;
    }
    const premises=[...nodes.values()].filter(n=>n.premise);
    // A high shelf of givens. Multiple rows recede into the scene. Skew
    // the shelf slightly so givens in one row still separate from the side.
    const cols=Math.max(1,Math.min(premises.length,Math.ceil(Math.sqrt(premises.length*1.7)),
      Math.max(2,Math.floor(width/(manyPremises?60:125)))));
    const rows=Math.ceil(premises.length/cols);
    premises.forEach((n,i)=>{
      const row=Math.floor(i/cols),count=Math.min(cols,premises.length-row*cols);
      const across=(i%cols+.5)/count-.5,back=rows>1?row/(rows-1)-.5:0;
      n.target.set((across+back*.14)*w,2.8+back*.28,(across*.38-back*.65)*w);
      n.mesh.position.copy(n.target);
    });
    const uses=new Map();
    for(const slot of slots.values()){
      if(!slot.ref?.startsWith('H'))continue;
      const points=uses.get(slot.ref)??[];points.push(tree.positions.get(slot.id));uses.set(slot.ref,points);
    }
    for(const n of nodes.values()){
      if(n.premise)continue;
      let {x,z,depth}=tree.positions.get(n.assumption?n.parent.id:n.id);
      if(n.assumption){
        const points=uses.get(n.id);
        if(points){
          x=points.reduce((s,p)=>s+p.x,0)/points.length;z=points.reduce((s,p)=>s+p.z,0)/points.length;
          depth=Math.max(...points.map(p=>p.depth));
        }else{x+=n.side*.085;z-=n.side*.075;depth++}
      }
      const level=maxDepth?Math.min(1,depth/maxDepth):.35;
      n.target.set(x*w,-2.1+(premises.length?3.35:4.1)*level,z*w);
    }
    view();schedule();
  }
  function removeNode(n){world.remove(n.mesh,n.ring);n.label.remove()}
  function removeEdge(e){e.group.remove();e.label.remove()}
  function clear(){
    for(const n of [...nodes.values(),...(fold?.ghosts??[])])removeNode(n);
    for(const e of edges.values())removeEdge(e);
    edges.clear();slots.clear();nodes.clear();localOwners.clear();focus=null;finalLayout=null;fold=null;resetView();
  }
  function addNode(id,formula,assumption,title,parent=null){
    const premise=assumption&&id.startsWith('A'),local=assumption&&!premise;
    const state=premise?'premise':local?'hypothesis':'open',mesh=new THREE.Mesh(local?diamond:sphere,dotMat.get(state)),ring=new THREE.Mesh(local?diamondRing:outer,dotMat.get(state));
    world.add(mesh,ring);mesh.position.copy(parent?.mesh.position??new THREE.Vector3(0,-1.5,0));
    const label=document.createElement('button'),expr=document.createElement('span'),deps=document.createElement('small');
    label.type='button';label.className='node-label';expr.textContent=formula;label.append(expr,deps);label.title=title;
    label.setAttribute('aria-label','Inspect '+(assumption?title:'branch '+(id+1)+': '+title));
    if(assumption){label.dataset.assumption=id;if(premise)label.dataset.premise=id;else label.dataset.hypothesis=id}
    label.onclick=e=>{if(!e.detail||!wasDragged)inspect(id)};labelLayer.append(label);
    const n={id,formula,assumption,premise,mesh,ring,label,deps,target:new THREE.Vector3(),parent,state};
    nodes.set(id,n);return n;
  }
  function addAssumption(h){
    if(nodes.has(h.name))return nodes.get(h.name);
    const owner=localOwners.get(h.name),suffix=' '+contextBrackets([h.name]);
    const n=addNode(h.name,h.formula,true,h.formula+suffix+(owner?' · Temporary hypothesis':' · Given premise'),owner?.node);
    n.deps.textContent=suffix;
    n.side=owner?.side??1;return n;
  }
  function addEdge(id,source,target,rule){
    const color=ruleColor(rule),group=svg('g'),path=svg('path'),leader=svg('path'),title=svg('title');
    title.textContent=ruleName(rule)+': '+source.formula+' to '+target.formula;
    path.setAttribute('stroke',color);path.setAttribute('marker-end','url(#arrow-'+rule.codePointAt(0)+'-'+rule.at(-1)+')');
    leader.setAttribute('stroke',color);leader.setAttribute('opacity','.65');group.append(title,path,leader);overlay.append(group);
    const label=document.createElement('span');label.className='edge-label';label.textContent=rule;label.title=title.textContent;label.style.color=color;labelLayer.append(label);
    group.dataset.rule=rule;group.dataset.source=source.id;group.dataset.target=target.id;
    const similar=[...edges.values()].filter(e=>e.source===source&&e.target===target);
    const e={id,source,target,rule,group,path,leader,label,lane:similar.length};edges.set(id,e);
  }
  function begin(premises){clear();manyPremises=premises.length>6;host.classList.toggle('many-premises',manyPremises);premises.forEach(addAssumption);layout()}
  function finish(proof){
    finalLayout=proofLayout(proof);focus=null;
    const keep=finalLayout.positions,refs=new Set([...keep.keys()].map(id=>slots.get(id).ref).filter(Boolean));
    const root=nodes.get(proof.ref??proof.id);
    fold={start:performance.now(),mix:0,oldHeight:camera.top*2,from:new Map(),ghosts:[]};
    for(const e of edges.values())e.retiring=!keep.has(e.id);
    for(const [id,n] of nodes){
      fold.from.set(id,n.mesh.position.clone());
      if(n.assumption?refs.has(id):keep.has(id)){if(!n.assumption)n.state='selected';continue}
      let anchor=n.parent;while(anchor&&!keep.has(anchor.id))anchor=anchor.parent;
      n.anchor=anchor??root;n.label.remove();nodes.delete(id);fold.ghosts.push(n);
    }
    layout();
  }
  function event(e){
    if(e.type==='open'||e.type==='use'){
      const parent=nodes.get(e.parent),slot={id:e.id,ref:e.ref,kids:[]};
      slots.set(e.id,slot);slots.get(e.parent)?.kids.push(slot);
      e.scope.filter(h=>h.name.startsWith('H')).forEach(addAssumption);
      let n;
      if(e.ref)n=nodes.get(e.ref);
      else{
        const names=e.scope.map(h=>h.name),title=e.formula+' '+contextBrackets(e.scope.map(h=>h.name+': '+h.formula));
        n=addNode(e.id,e.formula,false,title,parent);
        const locals=names.filter(n=>n.startsWith('H'));
        if(!parent)n.deps.textContent=' '+contextBrackets(names);
        else if(locals.length)n.deps.textContent=' · under '+locals.join(', ');
      }
      if(parent)addEdge(e.id,n,parent,parent.attempt);
      focus=n.id;layout();
    }else if(e.type==='done'){finish(e.proof)}
    else{
      const n=nodes.get(e.id);if(!n)return;focus=e.id;
      if(e.type==='try'){n.attempt=e.rule;e.introduced.forEach((h,i)=>localOwners.set(h.name,{node:n,side:i%2?1:-1}))}
      if(e.type==='close'){
        n.state='close';n.deps.textContent=' '+contextBrackets(e.required);n.label.title+=' · '+ruleName(e.rule);
        for(const name of e.discharged){
          const h=nodes.get(name);if(!h)continue;
          h.state='discharged';h.deps.textContent=' '+contextBrackets([name])+' · discharged';h.label.title+=' · Discharged by '+e.rule;
          h.label.setAttribute('aria-label','Inspect '+h.label.title);
        }
      }
      if(e.type==='fail')n.state='fail';
    }
    schedule();
  }
  const project=n=>{temp.copy(n.mesh.position).project(camera);return {x:(temp.x+1)*width/2,y:(1-temp.y)*height/2}};
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  function draw(time){
    raf=0;if(!width||!height||!active)return;
    const delta=Math.min(.06,Math.max(.008,(time-last)/1000));last=time;let moving=false;
    if(fold){
      const t=clamp((time-fold.start)/700,0,1);fold.mix=t*t*(3-2*t);
      for(const n of nodes.values())n.mesh.position.lerpVectors(fold.from.get(n.id),n.target,fold.mix);
      for(const n of fold.ghosts)n.mesh.position.lerpVectors(fold.from.get(n.id),n.anchor.mesh.position,fold.mix);
      if(t===1){fold.ghosts.forEach(removeNode);for(const [id,e] of edges)if(e.retiring){removeEdge(e);edges.delete(id)}fold=null}else moving=true;
      view();
    }else{
      for(const n of nodes.values()){n.mesh.position.lerp(n.target,1-Math.exp(-delta*12));if(n.mesh.position.distanceToSquared(n.target)>.0003)moving=true}
    }
    camera.updateMatrixWorld();
    for(const n of [...nodes.values(),...(fold?.ghosts??[])]){
      n.mesh.material=dotMat.get(n.state);n.ring.material=n.mesh.material;n.ring.position.copy(n.mesh.position);n.ring.quaternion.copy(camera.quaternion);
      if(n.assumption&&!n.premise)n.mesh.quaternion.copy(camera.quaternion);
      const hot=n.id===focus||n.id===0,scale=n.anchor?1-fold.mix:1;
      n.mesh.scale.setScalar(scale*(hot?1.5:1));n.ring.scale.setScalar(scale*(hot?1.3:.8));n.ring.visible=n.state!=='fail';n.screen=project(n);
    }
    const taken=[];
    const rect=(x,y,w,h)=>({x:clamp(x-w/2,2,width-w-2),y:clamp(y,1,height-h-1),w,h});
    const free=b=>!taken.some(a=>a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+1&&a.y+a.h+1>b.y);
    const labelAt=(el,b)=>{el.style.transform='translate('+b.x+'px,'+b.y+'px)';taken.push(b)};
    for(const n of [...nodes.values()].sort((a,b)=>Number(b.assumption)-Number(a.assumption)||Number(b.id===focus)-Number(a.id===focus))){
      const el=n.label,p=n.screen,w=el.offsetWidth,h=el.offsetHeight;
      let b=rect(p.x,p.y+9,w,h);
      if(n.assumption)while(!free(b)&&b.y+2*h+2<height)b.y+=h+2;
      const show=free(b);el.style.visibility=show?'visible':'hidden';el.dataset.state=n.state;if(show)labelAt(el,b);
    }
    for(const e of edges.values()){
      const a=e.source.screen,b=e.target.screen,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const ux=dx/len,uy=dy/len,bend=e.lane?(e.lane%2?1:-1)*Math.ceil(e.lane/2)*25:0;
      const trim=Math.min(10,len*.2),start=e.retiring?fold.mix:0;
      const p={x:a.x+dx*start+ux*trim*(1-start),y:a.y+dy*start+uy*trim*(1-start)};
      const q={x:b.x-ux*trim*(1-start),y:b.y-uy*trim*(1-start)};
      const c={x:(p.x+q.x)/2-uy*bend*(1-start),y:(p.y+q.y)/2+ux*bend*(1-start)};
      e.path.setAttribute('d','M'+p.x+' '+p.y+' Q'+c.x+' '+c.y+' '+q.x+' '+q.y);
      if(e.source.state==='fail'||e.retiring)e.path.setAttribute('stroke-dasharray','4 3');
      const point=t=>({x:(1-t)**2*p.x+2*t*(1-t)*c.x+t*t*q.x,y:(1-t)**2*p.y+2*t*(1-t)*c.y+t*t*q.y});
      const w=e.label.offsetWidth,h=e.label.offsetHeight;let box,anchor;
      for(const t of [.5,.32,.68,.2,.8]){
        anchor=point(t);box=rect(anchor.x,anchor.y-h/2,w,h);if(free(box))break;
      }
      if(!free(box)){
        anchor=point(.5);
        // Crossed edges keep their symbols. Move the label to the nearest
        // free spot and draw a leader back to its own edge.
        outer:for(let r=1;r<=Math.ceil(Math.max(width,height)/16);r++){
          for(let k=0;k<8;k++){const u=k*Math.PI/4;box=rect(anchor.x+r*16*Math.cos(u),anchor.y-h/2+r*16*Math.sin(u),w,h);if(free(box))break outer}
        }
      }
      e.leader.setAttribute('d',Math.hypot(box.x+w/2-anchor.x,box.y+h/2-anchor.y)>6?'M'+anchor.x+' '+anchor.y+' L'+(box.x+w/2)+' '+(box.y+h/2):'');
      labelAt(e.label,box);
    }
    renderer.render(scene,camera);if(moving)schedule();
  }
  function grab(){flight=null;holdCamera()}
  host.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    grab();wasDragged=false;dragging={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
    // Capture on the label itself so a tap still selects the branch.
    (e.target.closest('.node-label')??host).setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove',e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    if(!wasDragged&&Math.hypot(e.clientX-dragging.startX,e.clientY-dragging.startY)<3)return;
    wasDragged=true;yaw+=(dragging.x-e.clientX)*.008;tilt=THREE.MathUtils.clamp(tilt+(e.clientY-dragging.y)*.006,-.15,1.15);
    dragging.x=e.clientX;dragging.y=e.clientY;view();schedule();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    host.addEventListener(type,e=>{if(dragging?.id===e.pointerId)dragging=null});
  host.addEventListener('dblclick',()=>{grab();resetView()});
  host.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();grab();if(e.key==='Home')return resetView();
    yaw+=e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0;
    tilt=THREE.MathUtils.clamp(tilt+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0),-.15,1.15);view();schedule();
  });
  const themeWatch=new MutationObserver(applyPalette);
  themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const sizeWatch=new ResizeObserver(resize);sizeWatch.observe(host);
  applyPalette();resize();
  return {event,begin,resize,orbit,get arranging(){return !!fold},stop(){active=false;themeWatch.disconnect();sizeWatch.disconnect();cancelAnimationFrame(raf);grid.dispose();for(const mat of dotMat.values())mat.dispose();renderer.dispose()},resetView}
}
