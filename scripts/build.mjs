import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {graduateList} from './alumni.mjs';
import {memberGroups,membersInGroup} from './member-groups.mjs';
import {fieldKey} from './fields.mjs';
import {degrees,readAlumni,readPublications} from './content-tables.mjs';
import {renderMedia} from './media.mjs';
import {projectDirectory} from './projects.mjs';
import {publicationAnchor} from './publication-schema.mjs';
import {buildStructuredData,jsonLd,orcidUrl,topicUrl} from './structured-data.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist');
const content=JSON.parse(await readFile(path.join(root,'content/archive.json'),'utf8'));
const {people,sources}=content;
const catalog=JSON.parse(await readFile(path.join(root,'content/projects.json'),'utf8'));
const sponsorLogos=JSON.parse(await readFile(path.join(root,'public/brand/sponsors/sources.json'),'utf8'));
const alumni=readAlumni(await readFile(path.join(root,'content/alumni.md'),'utf8'));
const publications=readPublications(await readFile(path.join(root,'content/publications.md'),'utf8'));
const stories=JSON.parse(await readFile(path.join(root,'content/media.json'),'utf8'));
const mediaSources=JSON.parse(await readFile(path.join(root,'public/media/sources.json'),'utf8'));
const facts=await readFile(path.join(root,'public/press/lab-facts.txt'),'utf8');
const labDescription=facts.trim().split(/\r?\n\s*\r?\n/)[1];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(url,text)=>'<a href="'+esc(url)+'">'+esc(text)+'</a>';
const full='Rensselaer Artificial Intelligence and Reasoning Laboratory';
const structured=buildStructuredData({full,description:labDescription,people,alumni,publications,catalog,sponsorLogos,
 stories,mediaSources,sources,interestArticles:content.interestArticles});
const showPreview=process.env.RAIR_PREVIEW==='1';
const previewNotice=showPreview
 ? '<div class="preview-notice"><p><strong>Under construction.</strong> This is a preview of the redesigned RAIR Lab website.</p><button class="preview-dismiss" type="button" aria-label="Dismiss under construction banner" hidden>×</button></div>'
 : '';
function labWordmark(className){
 return ['light','white'].map(tone=>`<img class="${className} wordmark-${tone}" src="/brand/rair-wordmark${tone==='white'?'-white':''}.svg" width="290" height="92" alt="Rensselaer AI and Reasoning Lab">`).join('');
}
const nav=[['/','Home'],['/members/','Members'],['/publications/','Publications'],['/projects/','Projects'],['/media/','Media'],['/prospective-students/','Prospective students']];
await mkdir(dist,{recursive:true});await cp(path.join(root,'public'),dist,{recursive:true});await cp(path.join(root,'src/web'),path.join(dist,'assets'),{recursive:true});
let count=0;
async function page(route,title,desc,body,section=route){
 const depth=route.split('/').filter(Boolean).length,prefix=depth?'../'.repeat(depth):'./';
 const titleTag=route==='/'?'h1':'span';
 const menu=nav.map(([url,label])=>'<a href="'+url+'"'+(section===url?' aria-current="'+(route===url?'page':'location')+'"':'')+'>'+esc(label)+'</a>').join('');
 const crumbs=route==='/'?[nav[0]]:[nav[0],...nav.filter(([url])=>url!=='/'&&url!==route&&url===section),[route,title]];
 const canonical=structured.url(route);
 const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#121518">
<script src="/assets/theme.js"></script>
${showPreview?'<script src="/assets/preview-notice.js"></script>':''}
<meta name="description" content="${esc(desc)}"><title>${esc(title)} · RAIR Lab</title>
<link rel="canonical" href="${esc(canonical)}">
${jsonLd(structured.graph(route,title,desc,crumbs))}
<link rel="icon" href="/brand/rair-avatar.png" type="image/png"><link rel="stylesheet" href="/site.css">
</head><body${route==='/'?' class="landing"':''}>
<a class="skip" href="#main">Skip to content</a>
<header>
${previewNotice}
<div class="wrap bar">
<div class="institutional-marks"><a class="brand" href="/" aria-label="RAIR Lab home">${labWordmark('lab-logo')}</a>
<a class="institute" href="https://www.rpi.edu/" aria-label="RPI homepage"><img src="/brand/rpi-white.svg" width="500" height="302" alt="RPI"></a></div>
<${titleTag} class="lab-title">${full}</${titleTag}>
${route==='/'?'<details open class="landing-nav"><summary>Menu</summary>':''}<nav class="nav" aria-label="Main">${menu}<button type="button" class="theme-toggle" aria-label="Dark mode" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></g><path class="moon" d="M20.5 14a9 9 0 0 1-10.6-10.6A9 9 0 1 0 20.5 14Z"/></svg></button></nav>${route==='/'?'</details>':''}</div></header>
<main id="main" class="wrap">${body}</main>
<footer class="footer"><div class="wrap foot"><span>${full}</span><span>Rensselaer Polytechnic Institute · Troy, New York</span></div></footer>
</body></html>`;
 const dir=path.join(dist,route);await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'index.html'),html.replace(/((?:href|src)=")\/(?!\/)/g,'$1'+prefix));count++;
}
const ext='<svg class="ext" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M8.5 2.5h5v5M13.3 2.7 7 9M6.5 4H3v9h9v-3.5"/></svg>';
const quick=[['/','RAIR Lab Homepage'],['https://rairlab.github.io/logic-group/','RPI Logic Group'],['https://kryten.mm.rpi.edu/selmerbringsjord.html','Prof. Bringsjord’s Homepage'],['https://github.com/RAIRLab','RAIR Lab GitHub'],['https://www.youtube.com/@rairlab7306','RAIR Lab YouTube']];
const members=[['https://svn5.cs.rpi.edu/rair','RAIR Lab SVN Login'],['https://github.com/RAIRLab/ShadowProver#readme','ShadowProver Installation']];
function linkset(title,links){return '<details class="linkset" open><summary>'+title+'</summary><div class="resource-list">'+links.map(([u,t])=>'<a href="'+u+'"><span>'+t+'</span>'+(u==='/'?'':ext)+'</a>').join('')+'</div></details>'}
const resources='<aside class="resources" aria-label="Lab links">'+linkset('Quick Links',quick)+linkset('For Members',members)+'</aside>';
// Links are expanded in static HTML. On phones only their headings precede
// the proof; native disclosures also work without a script or a pointing device.
const adaptResources=`<script>{
 const mobile=matchMedia('(max-width: 740px)'),resources=document.querySelector('.resources'),groups=resources.querySelectorAll('.linkset');
 resources.classList.add('resource-menus');
 const nav=document.querySelector('.landing-nav'),menu=matchMedia('(max-width:740px), (max-width:960px) and (max-height:550px)'),short=matchMedia('(max-height:550px)');
 const adapt=()=>{nav.open=!menu.matches;groups.forEach(group=>{group.open=!mobile.matches&&!short.matches})};
 adapt();for(const query of [mobile,menu,short])query.addEventListener('change',adapt);
 for(const group of groups)group.addEventListener('toggle',()=>{if(mobile.matches&&group.open)for(const other of groups)if(other!==group)other.open=false});
 document.addEventListener('pointerdown',event=>{if(menu.matches&&!nav.contains(event.target))nav.open=false;if(mobile.matches&&!resources.contains(event.target))for(const group of groups)group.open=false});
 nav.addEventListener('keydown',event=>{if(menu.matches&&event.key==='Escape'&&nav.open){nav.open=false;nav.querySelector('summary').focus()}});
 resources.addEventListener('keydown',event=>{if(mobile.matches&&event.key==='Escape'){const group=event.target.closest('details');if(group?.open){group.open=false;group.querySelector('summary').focus()}}});
}</script>`;
const portrait='<figure class="home-portrait"><img src="/portraits/selmer-bringsjord-home.jpg" width="1080" height="1080" alt="Selmer Bringsjord"><figcaption>Selmer Bringsjord · <a href="https://www.rpi.edu/barraisers">Rensselaer Polytechnic Institute</a></figcaption></figure>';
await page('/',full,'Research in logic, artificial intelligence, and cognitive science at Rensselaer Polytechnic Institute. Find lab resources, people, projects, and information for prospective students.',
 '<div class="board">'+resources+adaptResources+portrait+'</div>');
function heading(title,desc,parent){return '<div class="inside"><div class="crumb">'+link('/','Home')+' / '+(parent?link(...parent)+' / ':'')+esc(title)+'</div><div class="intro"><h1>'+esc(title)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div>'}
const guide=await readFile(path.join(root,'content/proof-guide.html'),'utf8');
await page('/natural-deduction/','Graphical Natural Deduction', 'Read a natural deduction proof in one step and explore the history of graphical proof tools at Rensselaer.',heading('Graphical Natural Deduction')+guide+'</div>','/');
function interestLinks(topics){
 return topics.map(topic=>link(topicUrl(topic,content.interestArticles),topic)).join(', ');
}
function memberTable(members,headingId){
 const showPhotos=members.some(p=>p.photo);
 const rows=members.map(p=>{
  const photo=p.photo?'<img class="member-photo" src="'+esc(p.photo)+'" alt="Portrait of '+esc(p.name)+'" width="80" height="80">':'';
  const role=p.role?'<span class="member-role">'+esc(p.role)+'</span>':'';
  return '<tr>'+(showPhotos?'<td>'+photo+'</td>':'')+'<th scope="row">'+link('/members/'+p.slug+'/',p.name)+role+'</th><td>'+interestLinks(p.interests)+'</td></tr>';
 });
 return '<table class="member-table" aria-labelledby="'+headingId+'"><colgroup>'+(showPhotos?'<col class="photo-column">':'')+'<col class="name-column"><col></colgroup><thead><tr>'+(showPhotos?'<th scope="col">Photo</th>':'')+'<th scope="col">Member</th><th scope="col">Research interests</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>';
}
const directorySections=[...memberGroups,{id:'alumni',name:'Alumni'}];
const directoryNav='<nav class="directory-nav" aria-label="Member directory sections">'+directorySections.map(({id,name})=>link('#'+id,name)).join('')+'</nav>';
const directorySection=({id,name:title},html)=>'<section aria-labelledby="'+id+'"><h2 class="directory-title" id="'+id+'">'+title+'</h2>'+html+'</section>';
await page('/members/','Members','RAIR Lab members, affiliated faculty, affiliated researchers, and alumni.',heading('Members')+directoryNav+
 memberGroups.map(group=>directorySection(group,memberTable(membersInGroup(people,group.id),group.id))).join('')+
 directorySection(directorySections.at(-1),fieldKey+degrees.map(d=>graduateList(alumni,d)).join(''))+'</div>');
for(const p of people){
 const portrait=p.photo?'<img class="portrait" src="'+esc(p.photo)+'" alt="'+esc(p.name)+'">':'';
 const group=memberGroups.find(group=>group.id===p.group);
 const role=[group?.name,p.role].filter(Boolean).join(' · ');
 const sourceLabel=p.group==='affiliated-researchers'?'Research biography':p.role?.startsWith('Doctoral Student')?'RPI student profile':'RPI faculty profile';
 const source=p.profileSource?link(p.profileSource,sourceLabel):link(sources.members,'April 2026 lab roster');
 const contacts=[p.contact&&link('mailto:'+p.contact,p.contact),p.url&&p.url!==p.profileSource&&link(p.url,'Personal homepage'),
  p.orcid&&link(orcidUrl(p.orcid),'ORCID: '+p.orcid)].filter(Boolean);
 const contactSection=contacts.length?'<h2>Contact</h2>'+contacts.map(c=>'<p>'+c+'</p>').join(''):'';
 await page('/members/'+p.slug+'/',p.name,p.name+' — '+p.interests.join(', '),heading(p.name,role,['/members/','Members'])+'<div class="profile-grid">'+portrait+'<div class="copy"><h2>Research interests</h2><p>'+interestLinks(p.interests)+'</p>'+contactSection+'</div></div><p class="sources">Source: '+source+(p.photoSource?' · '+link(p.photoSource,'Portrait source'):'')+'</p></div>','/members/');
}
// Keep old bookmarks working on static hosts, including links to individual alumni.
async function movedPage(route, destination, label, keepHash=false){
 const dir=path.join(dist,route),fallback=destination.split('#')[1];
 const target=keepHash?JSON.stringify(destination.split('#')[0])+'+(location.hash||'+JSON.stringify('#'+fallback)+')':JSON.stringify(destination);
 await mkdir(dir,{recursive:true});
 const canonical=new URL(destination,structured.url('/'+route+'/'));
 canonical.hash='';
 await writeFile(path.join(dir,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'+esc(label)+' · RAIR Lab</title><link rel="canonical" href="'+esc(canonical.href)+'"><script>location.replace('+target+')</script><meta http-equiv="refresh" content="0;url='+esc(destination)+'"></head><body><p>'+link(destination,label)+'</p></body></html>');
}
await movedPage('alumni','../members/#alumni','View alumni on the Members page',true);
await movedPage('members/brandon-rozek','../#brandon-rozek','Brandon Rozek in the alumni directory');
await movedPage('members/daniel-obolensky','../#daniel-obolensky','Daniel Obolensky in the alumni directory');
const years=[...new Set(publications.map(p=>p.year))].sort((a,b)=>b-a);
const yearLinks='<nav class="publication-years" aria-label="Publication years">'+years.map(y=>link('#year-'+y,y)).join('')+'</nav>';
function citation(p){
 const title=p.url?link(p.url,p.title):esc(p.title);
 return '<li id="'+esc(publicationAnchor(p))+'"><h3>'+title+'</h3><p>'+esc(p.authors)+'</p><p class="venue">'+esc(p.venue)+'</p></li>';
}
const bibliography=years.map(y=>'<section class="publication-year" aria-labelledby="year-'+y+'"><h2 id="year-'+y+'">'+y+'</h2><ul>'+publications.filter(p=>p.year===y).map(citation).join('')+'</ul></section>').join('');
await page('/publications/','Publications','RAIR Lab publications by year, with authors, venues, and links.',heading('Publications')+yearLinks+'<div id="bibliography">'+bibliography+'</div></div>');
await page('/projects/','Projects','RAIR Lab research projects in automated reasoning, robot cognition, and machine learning, with past sponsors and grant records.',
 heading('Projects')+projectDirectory(catalog,sponsorLogos,{esc,link})+'<p class="sources">Earlier project pages: '+link(sources.projects,'RAIR Lab archive')+'</p></div>');
const media=renderMedia(stories,mediaSources,{esc,link});
await page('/media/','Media','Interviews and talks by Selmer Bringsjord, plus documentary clips, radio, and reporting on RAIR Lab research.',heading('Media')+media+'</div>');
const press=await readFile(path.join(root,'content/press-kit.html'),'utf8');
await page('/media/press-kit/','Press Kit','RAIR Lab fact sheet, logos, and interview contacts.',heading('Press Kit',null,['/media/','Media'])+press.replace('{{WORDMARK}}',labWordmark('press-logo')).replace('{{LAB_DESCRIPTION}}',esc(labDescription))+'</div>','/media/');
await movedPage('in-the-media','../media/','Media');
await movedPage('in-the-media/robotic-consciousness-feeling-and-reasoning-like-a-human','../../media/#robotic-consciousness','Documentary and clips');
await movedPage('press-kit','../media/press-kit/','Press Kit');
const studentGuidance=await readFile(path.join(root,'content/prospective-students.html'),'utf8');
await page('/prospective-students/','Prospective Students','Research opportunities and application guidance for Ph.D., master’s, co-terminal, and undergraduate students in the RAIR Lab.',heading('Prospective Students')+studentGuidance+'</div>');
await writeFile(path.join(dist,'.nojekyll'),'');
console.log('Built '+count+' static pages, with '+people.length+' profiles, '+alumni.length+' alumni, '+publications.length+' publications, and '+catalog.projects.length+' projects.');
