"use strict";
const $=id=>document.getElementById(id);
const audio=$("audio"),canvas=$("dancer"),ctx=canvas.getContext("2d");
const BPM=94, beatLength=60/BPM, offset=.55, TWO=Math.PI*2;
const phases=[
 {at:0,name:"Preparación",kind:"intro",hint:"Relajá los hombros y flexioná suavemente las rodillas."},
 {at:8,name:"Paso lateral",kind:"side",hint:"Abrí un pie hacia el lado y acercá el otro sin cruzarlo."},
 {at:48,name:"Adelante y atrás",kind:"front",hint:"Pasos cortitos; volvé al centro después de cada movimiento."},
 {at:88,name:"Balanceo",kind:"sway",hint:"Cambiá el peso suavemente de una pierna a la otra."},
 {at:128,name:"Combinación",kind:"combo",hint:"Alterná pasos laterales y pasos hacia delante."},
 {at:216,name:"Final",kind:"final",hint:"Juntá los pies y terminá con los brazos abiertos."}
];
const files=["cabello_posterior","cabeza","torso","pelvis","brazo_derecho","brazo_izquierdo","antebrazo_derecho","antebrazo_izquierdo","mano_derecha","mano_izquierda","muslo_derecho","muslo_izquierdo","pantorrilla_derecha","pantorrilla_izquierda","pie_derecho","pie_izquierdo"];
const images={},master=new Image();master.src="assets/natalia.webp";
let rigReady=false,playing=false,sectionIndex=0,lastCue="",lastVoice="",loop=false;
Promise.all(files.map(name=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>{images[name]=i;res()};i.onerror=rej;i.src="assets/piezas/"+name+".webp"}))).then(()=>{rigReady=true;render()}).catch(()=>{$("error").textContent="No se pudieron cargar todas las piezas de Natalia."});
const clock=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const timeFor=b=>b===0?0:offset+b*beatLength;
function currentPhase(t){let n=0;for(let i=1;i<phases.length;i++)if(t>=timeFor(phases[i].at))n=i;return n}
function refreshChapters(){ $("chapters").innerHTML=phases.map((p,i)=>'<button class="chapter" data-index="'+i+'"><span class="number">'+String(i+1).padStart(2,"0")+'</span><span class="name">'+p.name+'</span><time>'+clock(timeFor(p.at))+'</time></button>').join(""); }
refreshChapters();
$("chapters").addEventListener("click",e=>{const b=e.target.closest("[data-index]");if(b){sectionIndex=+b.dataset.index;audio.currentTime=timeFor(phases[sectionIndex].at);lastVoice="";render()}});
function buttonState(){$("play").innerHTML=playing?'Ⅱ <span>Pausar</span>':'▶ <span>'+ (audio.currentTime>0&&!audio.ended?"Continuar":"Empezar a bailar")+'</span>';$("play").setAttribute("aria-label",playing?"Pausar":"Reproducir")}
$("play").addEventListener("click",async()=>{if(!audio.paused){audio.pause();return;}try{if(audio.ended)audio.currentTime=0;await audio.play();$("error").textContent=""}catch(e){$("error").textContent="No se pudo reproducir el archivo. Volvé a intentarlo."}});
audio.addEventListener("play",()=>{playing=true;buttonState()});
audio.addEventListener("pause",()=>{playing=false;buttonState();if("speechSynthesis" in window)speechSynthesis.cancel()});
audio.addEventListener("ended",()=>{playing=false;buttonState()});
audio.addEventListener("error",()=>{$("error").textContent="No se pudo cargar Moretta."});
audio.addEventListener("loadedmetadata",()=>{$("seek").max=audio.duration;$("duration").textContent=clock(audio.duration)});
$("seek").addEventListener("input",e=>{audio.currentTime=+e.target.value;lastVoice="";render()});
$("restart").onclick=()=>{audio.currentTime=0;lastVoice="";if("speechSynthesis" in window)speechSynthesis.cancel();render()};
$("loop").onclick=()=>{loop=!loop;$("loop").setAttribute("aria-pressed",loop);sectionIndex=currentPhase(audio.currentTime)};
$("rates").onclick=e=>{const b=e.target.closest("[data-rate]");if(!b)return;audio.playbackRate=+b.dataset.rate;$("rateVal").textContent=Math.round(audio.playbackRate*100)+"%";document.querySelectorAll("[data-rate]").forEach(x=>x.classList.toggle("active",x===b))};
$("volume").oninput=e=>audio.volume=+e.target.value;audio.volume=.8;
$("mirror").onchange=render;
$("voice").onchange=()=>{if(!$("voice").checked&&"speechSynthesis"in window)speechSynthesis.cancel();lastVoice=""};
function speak(txt,key){if(!playing||!$("voice").checked||!("speechSynthesis"in window)||key===lastVoice)return;lastVoice=key;speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(txt);u.lang="es-AR";u.rate=1;speechSynthesis.speak(u)}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]], mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function point(x,y){return [x,y]}
function imageAt(name,anchor,pos,sx,sy=sx,ang=0){const img=images[name];if(!img)return;ctx.save();ctx.translate(...pos);ctx.rotate(ang);ctx.scale(sx,sy);ctx.drawImage(img,-anchor[0],-anchor[1]);ctx.restore()}
function segment(name,a,b,p,q,perp=1){
 const v=[b[0]-a[0],b[1]-a[1]],w=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...v),m=Math.hypot(...w);if(!l||!m)return;
 let oa=Math.atan2(v[1],v[0]),na=Math.atan2(w[1],w[0]);ctx.save();ctx.translate(...p);ctx.rotate(na);ctx.scale(m/l,perp);ctx.rotate(-oa);ctx.drawImage(images[name],-a[0],-a[1]);ctx.restore()
}
const armData={
 d:{upper:"brazo_derecho",fore:"antebrazo_derecho",hand:"mano_derecha",ua:[101,49],ub:[47,254],fa:[74,48],fb:[38,251],ha:[64,26]},
 i:{upper:"brazo_izquierdo",fore:"antebrazo_izquierdo",hand:"mano_izquierda",ua:[62,50],ub:[119,256],fa:[49,46],fb:[89,252],ha:[61,26]}
};
const legData={
 d:{upper:"muslo_derecho",lower:"pantorrilla_derecha",foot:"pie_derecho",ua:[80,40],ub:[92,369],la:[65,33],lb:[65,306],fa:[64,34]},
 i:{upper:"muslo_izquierdo",lower:"pantorrilla_izquierda",foot:"pie_izquierdo",ua:[101,40],ub:[92,369],la:[65,33],lb:[65,306],fa:[63,34]}
};
function knee(hip,ankle,sign){const mid=mix(hip,ankle,.5);return [mid[0]+sign*15,mid[1]-3]}
function leg(side,hip,ankle){const p=legData[side],k=knee(hip,ankle,side==="d"?-1:1);segment(p.upper,p.ua,p.ub,hip,k,.76);segment(p.lower,p.la,p.lb,k,ankle,.78);imageAt(p.foot,p.fa,ankle,.69,.66,0)}
function arm(side,shoulder,elbow,wrist){let p=armData[side];segment(p.upper,p.ua,p.ub,shoulder,elbow,.90);segment(p.fore,p.fa,p.fb,elbow,wrist,.85);let rot=Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0])-Math.PI/2;imageAt(p.hand,p.ha,wrist,.65,.65,rot)}
function choreo(t){
 let beat=Math.max(0,(t-offset)/beatLength), n=Math.floor(beat), f=beat-n, section=currentPhase(t), p=phases[section], k=n-p.at, j=((k%4)+4)%4, cycle=Math.floor(k/4), local=p.kind;
 if(local==="combo")local=cycle%2===0?"side":"front";
 let side=j<2?1:-1; // +1 = Natalia's anatomical left; screen right
 let direction=side===1?"izquierda":"derecha", reverse=side===1?"derecho":"izquierdo";
 let s=0, stepL=0,stepR=0,liftL=0,liftR=0,armOpen=0,tilt=0, title="", detail="", active="",voice="";
 const ease=smooth(f), pulse=Math.sin(Math.PI*f);
 if(local==="intro"){title=n<4?"Prepará tu postura":"Sentí el pulso";detail="Pies separados, espalda recta y rodillas relajadas.";s=8*Math.sin(beat*Math.PI);armOpen=.1;}
 else if(local==="side"){
   const dist=100, amount=j%2===0?ease:1-ease;
   s=side*dist*.45*amount; if(side===1){stepR=dist*amount;liftR=j%2===0?18*pulse:0}else{stepL=-dist*amount;liftL=j%2===0?18*pulse:0}
   title=j%2===0?"Paso a la "+direction:"Volvé al centro";detail=j%2===0?"Abrí el pie "+(side===1?"izquierdo":"derecho")+" y acompañá con el peso.":"Regresá el pie al centro; mantené las rodillas suaves.";active=j%2===0?(side===1?"I":"D"):(side===1?"D":"I");armOpen=.25+.45*amount;tilt=side*amount*.035;
 }else if(local==="front"){
   const amount=j%2===0?ease:1-ease; let forward=cycle%2===0;
   if(side===1){liftR=(forward?35:55)*amount;stepR=8*amount}else{liftL=(forward?35:55)*amount;stepL=-8*amount}
   s=side*12*amount;title=j%2===0?(forward?"Paso hacia delante":"Paso hacia atrás"):"Volvé al centro";
   detail="Con el pie "+(side===1?"izquierdo":"derecho")+". "+(j%2===0?"Transferí el peso con suavidad.":"Juntá los pies sin cruzar.");active=side===1?"I":"D";armOpen=.16+.25*amount;
 }else if(local==="sway"){
   s=side*35*Math.sin(Math.PI*(j%2+f)/2);title="Balanceá hacia la "+direction;detail="Cambiá el peso, sin levantar los pies.";active=side===1?"I":"D";armOpen=.55+.15*Math.sin(beat*Math.PI/2);tilt=side*.035;
 }else{
   const a=clamp((t-timeFor(p.at))/2,0,1);armOpen=.9*smooth(a);title="Terminá con elegancia";detail="Juntá los pies, abrí los brazos y respirá.";stepL=30*a;stepR=-30*a;
 }
 return {n,f,s,stepL,stepR,liftL,liftR,armOpen,tilt,title,detail,active,section,local};
}
function draw(state){
 ctx.clearRect(0,0,1000,760);
 let {s,stepL,stepR,liftL,liftR,armOpen,tilt,n,f}=state;
 // Fit a full-size figure into the instructional stage, including subtitle clearance.
 ctx.save();ctx.translate(500,20);ctx.scale(.392,.392);
 // Mirroring is pedagogical: user's anatomical left appears on screen left.
 if($("mirror").checked)ctx.scale(-1,1);
 ctx.translate(-512,0);
 if(!rigReady||!playing&&audio.currentTime<.1){if(master.complete&&master.naturalWidth)ctx.drawImage(master,0,0);ctx.restore();return}
 let bounce=playing?6*Math.sin(f*TWO):0;let root=[512+s,575+bounce], neck=[root[0]+Math.sin(tilt)*290,246+bounce];
 let hipD=[root[0]-69,660+bounce],hipI=[root[0]+69,660+bounce];
 let ankleD=[400+stepL,1362-liftL],ankleI=[620+stepR,1362-liftR];
 ctx.save();ctx.globalAlpha=.35;ctx.fillStyle="#10121b";ctx.beginPath();ctx.ellipse(512+s,1452,177,20,0,0,TWO);ctx.fill();ctx.restore();
 // Back hair behind all the upper body parts.
 imageAt("cabello_posterior",[129,226],[neck[0],neck[1]+75],1.12,1.10,tilt);
 leg("d",hipD,ankleD);leg("i",hipI,ankleI);
 imageAt("pelvis",[183,154],[root[0],645+bounce],.83,.82,tilt);
 let sd=[neck[0]-117,300+bounce],si=[neck[0]+117,300+bounce];
 let angle=.40+armOpen*.76;
 let ed=[sd[0]-Math.sin(angle)*212,sd[1]+Math.cos(angle)*212],ei=[si[0]+Math.sin(angle)*212,si[1]+Math.cos(angle)*212];
 let ad=angle+.13+Math.sin((n+f)*Math.PI/2)*.10,ai=angle+.13-Math.sin((n+f)*Math.PI/2)*.10;
 let wd=[ed[0]-Math.sin(ad)*182,ed[1]+Math.cos(ad)*182],wi=[ei[0]+Math.sin(ai)*182,ei[1]+Math.cos(ai)*182];
 arm("d",sd,ed,wd);arm("i",si,ei,wi);
 segment("torso",[135,320],[135,31],[root[0],542+bounce],neck,1.05);
 imageAt("cabeza",[146,263],[neck[0],neck[1]+2],.80,.88,tilt*.75);
 ctx.restore()
}
function render(){
 let t=audio.currentTime||0,s=choreo(t),initial=t<.1&&!playing;
 if(loop&&playing&&s.section!==sectionIndex){audio.currentTime=timeFor(phases[sectionIndex].at);return}
 if(!loop)sectionIndex=s.section;
 $("seek").value=t;$("elapsed").textContent=clock(t);
 $("beatDisplay").textContent=initial?"Preparación":"Pulso "+(s.n%4+1)+" / 4";
 $("countLabel").textContent=initial?"LISTA PARA EMPEZAR":phases[s.section].name.toUpperCase()+" · "+(s.n%4+1);
 $("instruction").textContent=initial?"¡Bailá conmigo!":s.title;
 $("detail").textContent=initial?"Colocate frente a mí, con los pies separados y los brazos relajados.":s.detail;
 $("leftFoot").textContent=$("mirror").checked?"I":"D";$("rightFoot").textContent=$("mirror").checked?"D":"I";
 for(let id of ["leftFoot","rightFoot"])$(id).classList.toggle("active",$(id).textContent===s.active);
 document.querySelectorAll(".chapter").forEach((el,i)=>el.classList.toggle("active",i===s.section));
 if(!initial&&s.title!==lastCue){lastCue=s.title;speak(s.title,s.section+"-"+s.n)}
 draw(s)
}
function tick(){if(playing)render();requestAnimationFrame(tick)}
master.onload=render;render();tick();
