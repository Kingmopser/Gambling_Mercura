'use strict';

const $ = selector => document.querySelector(selector);
const categories = ['Coffee', 'Dining', 'Music', 'Books', 'Outdoors', 'Art', 'Travel'];
const starter = ['Coffee', 'Music', 'Books', 'Dining'];
const defaultLook = {skin:'#cb8968', hair:'#302138', outfit:'#b391ef', style:'waves'};
const people = [
  {id:'mila', name:'Mila', age:26, bio:'Flat whites, late jazz sets and a book for every train ride.', tastes:['Coffee','Music','Books','Art'], skin:'#ba7355', hair:'#39224c', outfit:'#ec91c1', style:'buns', tint:'#734264'},
  {id:'jules', name:'Jules', age:28, bio:'Always hunting for a good dumpling and a better record.', tastes:['Dining','Music','Coffee','Travel'], skin:'#e0a17b', hair:'#2b2034', outfit:'#ae93ee', style:'waves', tint:'#4d4477'},
  {id:'sam', name:'Sam', age:27, bio:'Gallery afternoons, paperback stacks and long walks.', tastes:['Art','Books','Outdoors','Coffee'], skin:'#995940', hair:'#38262c', outfit:'#c3df87', style:'crop', tint:'#485748'}
];

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('afterglow-' + key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) { localStorage.setItem('afterglow-' + key, JSON.stringify(value)); }

let profile = read('profile', {...defaultLook, name:'', age:'', bio:'', photos:[]});
let photos = [...profile.photos];
let likes = new Set(read('matches', []));
let passes = new Set(read('passes', []));
let draftGeometry = profile.geometry;
let receipts = [];
let toastTimer;
const form = $('#profile-form');
const dialog = $('#match-dialog');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let revealStart = 0;

function notify(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3200);
}
function profileDraft() { return {...defaultLook, ...Object.fromEntries(new FormData(form)), photos, geometry:draftGeometry}; }
function tastes() {return receipts.length ? [...new Set(receipts.map(item => item.category))] : starter;}
function score(person) {
  const personal = tastes();
  return Math.round(100 * person.tastes.filter(category => personal.includes(category)).length / Math.min(person.tastes.length, personal.length));
}
function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function sphere(x,y,z,rx,ry,rz,color) { return {x,y,z,rx,ry,rz,color}; }
function buildModel(look) {
  const {skin,hair,outfit,style} = look;
  const {faceWidth=1, eyeSpacing=1, noseWidth=1, mouthWidth=1} = look.geometry ?? {};
  const parts = [
    sphere(0,68,-7,63,51,39,outfit),sphere(0,43,0,20,24,18,skin),
    sphere(-48,72,5,20,36,22,outfit),sphere(48,72,5,20,36,22,outfit),
    sphere(0,-25,0,44*faceWidth,49,41,skin),sphere(-44*faceWidth,-16,0,9,13,9,skin),sphere(44*faceWidth,-16,0,9,13,9,skin),
    sphere(0,-14,41,9*noseWidth,8,7,skin),sphere(-16*eyeSpacing,-23,38,5,7,4,'#291c32'),sphere(16*eyeSpacing,-23,38,5,7,4,'#291c32'),
    sphere(-16*eyeSpacing-1,-25,42,1.8,2,1.1,'#ffffff'),sphere(16*eyeSpacing-1,-25,42,1.8,2,1.1,'#ffffff'),
    sphere(-27*faceWidth,-9,34,8,4,2,'#d67583'),sphere(27*faceWidth,-9,34,8,4,2,'#d67583'),
    sphere(0,1,39,9*mouthWidth,4,2,'#823e56')
  ];
  if (style !== 'shaved') {
    parts.push(sphere(0,-52,-12,45,29,39,hair),sphere(0,-60,12,43,21,32,hair));
    if (style === 'waves') parts.push(sphere(-25,-53,31,24,17,14,hair),sphere(3,-61,32,28,15,13,hair),sphere(-39,-30,10,9,24,14,hair));
    if (style === 'buns') parts.push(sphere(-38,-76,-8,24,23,23,hair),sphere(38,-76,-8,24,23,23,hair),sphere(-18,-54,34,19,12,11,hair),sphere(20,-53,34,20,12,11,hair));
    if (style === 'crop') parts.push(sphere(0,-54,29,37,11,15,hair));
  }
  return parts;
}
function mascot(ctx, look, x, y, scale, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const parts = buildModel(look).map(part => ({
    ...part, px:part.x*cos+part.z*sin, depth:part.z*cos-part.x*sin,
    width:Math.hypot(part.rx*cos,part.rz*sin)
  })).sort((a,b) => a.depth-b.depth);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  for (const p of parts) {
    const perspective = 420/(420-p.depth);
    ctx.save();
    ctx.translate(p.px*perspective,p.y*perspective);
    ctx.scale(p.width*perspective,p.ry*perspective);
    ctx.beginPath();
    ctx.arc(0,0,1,0,Math.PI*2);
    ctx.fillStyle = p.color;
    ctx.fill();
    const light = ctx.createRadialGradient(-.36,-.55,.02,.1,.13,1.18);
    light.addColorStop(0,'#fff9ee88');
    light.addColorStop(.42,'#fff6fa13');
    light.addColorStop(.69,'#1e12330d');
    light.addColorStop(1,'#170b2daf');
    ctx.fillStyle = light;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function renderCanvas(canvas, draw) {
  const {width,height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  draw(ctx,width,height);
}
function spark(ctx,x,y,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.16,y-r*.16,x+r*.7,y);
  ctx.quadraticCurveTo(x+r*.16,y+r*.16,x,y+r);
  ctx.quadraticCurveTo(x-r*.16,y+r*.16,x-r*.7,y);
  ctx.quadraticCurveTo(x-r*.16,y-r*.16,x,y-r);
  ctx.fill();
}
function duo(ctx,w,h,time,left,right,progress=1) {
  const fit = Math.min(w/440,h/330);
  const cx=w/2, cy=h/2;
  const drift = Math.sin(time*1.6)*6;
  ctx.save();
  ctx.translate(cx,cy);
  ctx.scale(fit,fit);
  ctx.rotate(-.25);
  for (const [rx,ry,alpha] of [[192,67,.48],[202,80,.22],[215,94,.12]]) {
    ctx.beginPath();
    ctx.ellipse(0,17,rx,ry,0,0,Math.PI*2);
    ctx.strokeStyle = 'rgba(238,171,245,'+alpha+')';
    ctx.stroke();
  }
  ctx.restore();
  const gap = (86+(1-progress)*83)*fit;
  mascot(ctx,left,cx-gap,cy+drift*fit,1.19*fit,.24 + Math.sin(time)*.18);
  mascot(ctx,right,cx+gap,cy-drift*fit,1.19*fit,-.27 + Math.sin(time+1)*.18);
  spark(ctx,cx,cy-7*fit,35*fit,'#e2ffa3');
  spark(ctx,cx-143*fit,cy-110*fit,15*fit,'#f8b5e3');
  spark(ctx,cx+151*fit,cy-90*fit,18*fit,'#e8c1ff');
  spark(ctx,cx+130*fit,cy+114*fit,11*fit,'#e2ffa3');
  spark(ctx,cx-154*fit,cy+86*fit,8*fit,'#e8c1ff');
  if (progress < 1) return;
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    spark(ctx,cx+Math.cos(a)*fit*210,cy+Math.sin(a)*fit*114,fit*(2+Math.sin(time*2+i)**2*3),'#eed4ff');
  }
}

let activeMatch = people[0];
function animate(now) {
  const time=motion.matches ? 0 : now/1000;
  renderCanvas($('#hero-canvas'),(ctx,w,h) => duo(ctx,w,h,time,people[0],people[1]));
  renderCanvas($('#avatar-canvas'),(ctx,w,h) => mascot(ctx,profileDraft(),w/2,h*.46,Math.min(w/175,h/210),Math.sin(time*.85)*.45));
  if (dialog.open) {
    const progress = motion.matches ? 1 : Math.min(1,(now-revealStart)/850);
    const eased = 1-Math.pow(1-Math.max(0,progress),3);
    renderCanvas($('#match-canvas'),(ctx,w,h) => duo(ctx,w,h,time,profile,activeMatch,eased));
  }
  requestAnimationFrame(animate);
}

function showMatch(person) {
  activeMatch = person;
  revealStart = performance.now();
  const summary = $('#match-summary');
  const shared = person.tastes.filter(category => tastes().includes(category));
  const done = node('button','primary','Keep discovering');
  done.addEventListener('click',() => dialog.close());
  summary.replaceChildren(
    node('div','eyebrow','✦  '+score(person)+'% TASTE OVERLAP'),
    node('h2','', 'You & '+person.name),
    node('p','muted',shared.length ? 'You both enjoy '+new Intl.ListFormat('en').format(shared.map(category => category.toLowerCase()))+'.' : 'Explore '+person.name+'’s interests to find something in common.'),
    done
  );
  if (!dialog.open) dialog.showModal();
}
function toggleLike(person) {
  const next = new Set(likes);
  if (next.has(person.id)) next.delete(person.id);
  else next.add(person.id);
  try { write('matches',[...next]); }
  catch { notify('Browser storage is unavailable.'); return false; }
  likes = next;
  renderPeople();
  notify(likes.has(person.id) ? 'Match saved' : 'Match removed');
  return true;
}
function renderPeople() {
  const ranked = [...people].sort((a,b) => score(b)-score(a));
  renderDeck(ranked.find(person => !passes.has(person.id) && !likes.has(person.id)));
  const container = $('#saved-matches');
  const list = ranked.filter(person => likes.has(person.id));
  {
    container.replaceChildren();
    if (!list.length) {
      const empty = node('div','panel');
      const link = node('a','secondary','Discover people');
      link.href='#discover';
      empty.append(node('h2','','No saved matches yet'),node('p','muted','Save a match from Discover to find it here.'),link);
      container.append(empty);
    }
    for (const person of list) {
      const art=node('div','card-art');
      art.style.setProperty('--tint',person.tint);
      const canvas=node('canvas');
      canvas.setAttribute('aria-hidden','true');
      art.append(canvas,node('span','score','✦ '+score(person)+'% overlap'));
      const content=node('div','card-content');
      const chips=node('div','chips');
      for (const category of person.tastes) chips.append(node('span','chip',category));
      const view=node('button','secondary','View match');
      view.addEventListener('click',()=>showMatch(person));
      content.append(node('h3','',person.name+', '+person.age),node('p','',person.bio),chips,view);
      const remove=node('button','secondary','Remove');
      remove.style.marginLeft='8px';
      remove.addEventListener('click',()=>toggleLike(person));
      content.append(remove);
      const card=node('article','card');
      card.append(art,content);
      container.append(card);
      requestAnimationFrame(()=>renderCanvas(canvas,(ctx,w,h)=>mascot(ctx,person,w/2,h*.55,Math.min(w/170,h/158),.19)));
    }
  }
  $('#count').hidden=!likes.size;
  $('#count').textContent=likes.size;
  $('#basis').textContent=receipts.length ? 'Based on your receipt categories' : 'Based on sample receipts';
}

function renderDeck(person) {
  const deck = $('#people');
  deck.replaceChildren();
  deck.onkeydown = null;
  if (!person) {
    const empty = node('div','panel');
    const reset = node('button','secondary','Review passed profiles');
    reset.disabled = !passes.size;
    reset.addEventListener('click',()=>{
      try { write('passes',[]); }
      catch { notify('Browser storage is unavailable.'); return; }
      passes = new Set();
      renderPeople();
      deck.focus();
    });
    empty.append(node('h2','','You’re all caught up'),node('p','muted','See your likes in Matches or revisit profiles you passed.'),reset);
    deck.append(empty);
    return;
  }
  const card = node('article','card');
  const art = node('div','card-art');
  art.style.setProperty('--tint',person.tint);
  const canvas = node('canvas');
  canvas.setAttribute('aria-hidden','true');
  const indicator = node('span','swipe-indicator');
  indicator.hidden = true;
  indicator.setAttribute('aria-hidden','true');
  art.append(canvas,node('span','score','✦ '+score(person)+'% overlap'),indicator);
  const content = node('div','card-content');
  const chips = node('div','chips');
  for (const category of person.tastes) chips.append(node('span','chip',category));
  const actions = node('div','swipe-actions');
  const pass = node('button','secondary','×  Pass');
  const like = node('button','primary','♥  Like');
  actions.append(pass,like);
  content.append(node('h3','',person.name+', '+person.age),node('p','',person.bio),chips,actions);
  card.append(art,content);
  deck.append(card,node('p','swipe-hint','Swipe left to pass or right to like.'));
  requestAnimationFrame(()=>renderCanvas(canvas,(ctx,w,h)=>mascot(ctx,person,w/2,h*.46,Math.min(w/165,h/216),.2)));

  let busy = false;
  let pointer = null;
  let startX = 0;
  function choose(liked) {
    if (busy) return;
    busy = true;
    card.classList.remove('is-dragging');
    card.style.transform = 'translateX('+(liked ? 110 : -110)+'%) rotate('+(liked ? 12 : -12)+'deg)';
    card.style.opacity = '0';
    setTimeout(()=>{
      if (liked) {
        if (toggleLike(person)) showMatch(person);
        else renderPeople();
      } else {
        try {
          write('passes',[...passes,person.id]);
          passes.add(person.id);
        } catch { notify('Browser storage is unavailable.'); }
        renderPeople();
        deck.focus({preventScroll:true});
      }
    }, motion.matches ? 0 : 185);
  }
  pass.addEventListener('click',()=>choose(false));
  like.addEventListener('click',()=>choose(true));
  deck.onkeydown = event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    choose(event.key==='ArrowRight');
  };
  art.addEventListener('pointerdown',event=>{
    if (busy || pointer !== null || event.button!==0) return;
    pointer = event.pointerId;
    startX = event.clientX;
    art.setPointerCapture(pointer);
    card.classList.add('is-dragging');
  });
  art.addEventListener('pointermove',event=>{
    if (event.pointerId!==pointer) return;
    const delta = event.clientX-startX;
    card.style.transform = 'translateX('+delta+'px) rotate('+delta/18+'deg)';
    indicator.hidden = Math.abs(delta)<25;
    indicator.textContent = delta>0 ? 'LIKE' : 'PASS';
    indicator.classList.toggle('pass',delta<0);
  });
  function finishDrag(event) {
    if (event.pointerId!==pointer) return;
    pointer = null;
    card.classList.remove('is-dragging');
    const delta = event.clientX-startX;
    if (event.type==='pointerup' && Math.abs(delta)>Math.min(90,card.offsetWidth*.22)) {
      choose(delta>0);
      return;
    }
    card.style.transform = '';
    indicator.hidden = true;
  }
  art.addEventListener('pointerup',finishDrag);
  art.addEventListener('pointercancel',finishDrag);
}
function renderProfile() {
  const draft=profileDraft();
  $('#preview-name').textContent=draft.name ? draft.name+(draft.age ? ', '+draft.age : '') : 'Your avatar';
  $('#preview-bio').textContent=draft.bio;
  $('#photos').replaceChildren(...photos.map((src,index)=>{
    const wrapper=node('div','photo');
    const image=node('img');
    image.src=src;
    image.alt='Profile photo '+(index+1);
    const remove=node('button','','×');
    remove.type='button';
    remove.setAttribute('aria-label','Remove photo '+(index+1));
    remove.addEventListener('click',()=>{photos.splice(index,1);renderProfile();});
    wrapper.append(image,remove);
    return wrapper;
  }));
}
async function resizePhoto(file) {
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    const scale=Math.min(1,768/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=node('canvas');
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.84);
  } finally { URL.revokeObjectURL(url); }
}
function renderReceipts() {
  const list=$('#receipt-list');
  list.replaceChildren();
  if (!receipts.length) list.append(node('p','muted','No receipts in this session.'));
  for (const receipt of receipts) {
    const row=node('div','receipt');
    const label=node('span','',receipt.file?.name ?? receipt.name);
    label.append(node('small','',receipt.category));
    const remove=node('button','secondary','Remove');
    remove.addEventListener('click',()=>{
      receipts=receipts.filter(item=>item!==receipt);
      renderReceipts();
      renderPeople();
    });
    row.append(label,remove);
    list.append(row);
  }
}

function navigate() {
  const valid=['discover','matches','profile','vault'];
  const requested=location.hash.slice(1);
  const page=valid.includes(requested) ? requested : 'discover';
  for (const section of document.querySelectorAll('.page')) section.hidden=section.id!==page;
  for (const link of document.querySelectorAll('header a[href^="#"]')) {
    if (link.hash==='#'+page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  renderPeople();
  window.scrollTo(0,0);
}

for (const key of ['name','age','bio','skin','hair','outfit','style']) form.elements[key].value=profile[key];
form.addEventListener('input',renderProfile);
form.addEventListener('submit',event=>{
  event.preventDefault();
  const draft=profileDraft();
  draft.name=draft.name.trim();
  if (!draft.name) { notify('Enter a display name.'); return; }
  try {
    write('profile',draft);
    profile=draft;
    notify('Profile saved');
  } catch { notify('Browser storage is full or unavailable.'); }
});
$('#photos-input').addEventListener('change',async event=>{
  const input=event.currentTarget;
  const files=Array.from(input.files);
  input.value='';
  input.disabled=true;
  const free=4-photos.length;
  for (const file of files.slice(0,free)) {
    try { photos.push(await resizePhoto(file)); }
    catch { notify('One of these photos could not be opened.'); }
  }
  input.disabled=false;
  if (files.length>free) notify('You can add up to four photos.');
  renderProfile();
});
for (const category of categories) $('#category').append(new Option(category,category));
$('#receipt-form').addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  const file=data.get('file');
  if (!file?.name) { notify('Choose a receipt file.'); return; }
  receipts.push({file,category:data.get('category')});
  event.currentTarget.reset();
  renderReceipts();
  renderPeople();
  notify('Receipt added to this session');
});
$('#sample').addEventListener('click',()=>{
  receipts=receipts.filter(receipt=>receipt.file);
  receipts.push(...[['Corner café','Coffee'],['Sunday records','Music'],['The noodle bar','Dining']].map(([name,category])=>({name,category})));
  renderReceipts();
  renderPeople();
  notify('Sample receipts added');
});
$('#reveal').addEventListener('click',()=>{
  const deck = $('#people');
  deck.focus({preventScroll:true});
  deck.scrollIntoView({behavior:motion.matches ? 'instant' : 'smooth',block:'center'});
});
$('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{
  if (!$('#discover').hidden) $('#people').focus({preventScroll:true});
});
addEventListener('hashchange',navigate);
let lastWidth=0;
addEventListener('resize',()=>{
  if (innerWidth===lastWidth) return;
  lastWidth=innerWidth;
  renderPeople();
});
renderProfile();
renderReceipts();
navigate();
requestAnimationFrame(animate);
