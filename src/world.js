import * as THREE from 'three';
import {collides,moveVector} from './rules.js';
const mats=new Map();const material=(c,roughness=.85)=>{const key=c+':'+roughness;if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({color:c,roughness}));return mats.get(key);};
export class SurvivalWorld{
 constructor(canvas,onChange){
 this.canvas=canvas;this.onChange=onChange;this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#a7b7ae');this.scene.fog=new THREE.FogExp2('#a7b7ae',.005);
 this.camera=new THREE.PerspectiveCamera(73,1,.1,430);this.camera.rotation.order='YXZ';this.camera.position.set(0,1.7,8);
 this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.shadowMap.enabled=!matchMedia('(pointer:coarse)').matches;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.2;
 this.scene.add(new THREE.HemisphereLight('#c5deed','#343b27',2.2));this.sun=new THREE.DirectionalLight('#ffe1ac',3);this.sun.position.set(35,60,30);this.sun.castShadow=true;this.sun.shadow.normalBias=.06;this.sun.shadow.bias=-.00015;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,far:180});this.scene.add(this.sun);this.scene.add(this.sun.target);
 this.boxes=[];this.notes=[];this.enemies=[];this.chunks=[];this.keys=new Set();this.stick={x:0,z:0};this.yaw=0;this.pitch=0;this.health=100;this.ammo=0;this.reserve=0;this.weapon='Unarmed';this.solved=0;this.kills=0;this.distance=0;this.paused=true;this.running=false;this.dead=false;this.velocityY=0;this.lastShot=0;this.clock=0;this.firing=false;this.sprinting=false;this.used=new Set();this.ray=new THREE.Raycaster();this.audio=null;
 this.build();this.buildWeapon();this.resize();window.addEventListener('resize',()=>this.resize());this.last=performance.now();this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
 }
 box(parent,x,y,z,w,h,d,color,solid=false){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.castShadow=h>.1;m.receiveShadow=h>.1;parent.add(m);if(solid)this.boxes.push({x,z,w,d});return m;}
 tree(g,x,z,snow=false){this.box(g,x,2,z,.65,4,.65,'#60442c',true);for(let k=0;k<3;k++){const size=4.6-k*1.1;this.box(g,x,3.7+k*1.25,z,size,1.65,size,snow?'#e0ecdf':k%2?'#3f743d':'#315e35');}}
 note(g,x,y,z,id,rotation=0){const paper=this.box(g,x,y,z,.48,.62,.025,'#eee4bb');paper.rotation.y=rotation;const lines=this.box(paper,0,.1,.02,.29,.016,.006,'#6a6757');for(let i=1;i<4;i++)this.box(paper,0,.1-i*.075,.02,.29,.012,.006,'#6a6757');const light={intensity:0};paper.material=new THREE.MeshStandardMaterial({color:'#fff0b8',emissive:'#d4a338',emissiveIntensity:.25,roughness:1});this.notes.push({id,mesh:paper,pos:new THREE.Vector3(x,y,z),light});}
 house(g,x,z,id){const solid=(dx,y,dz,w,h,d,c)=>this.box(g,x+dx,y,z+dz,w,h,d,c,true);this.box(g,x,.08,z,10,.16,10,'#646057');
 solid(-5,1.6,0,.25,3.2,10,'#aaa391');solid(5,1.6,0,.25,3.2,10,'#aaa391');solid(0,1.6,-5,10,3.2,.25,'#928e80');
 solid(-3.35,1.6,5,3.3,3.2,.25,'#aaa391');solid(3.35,1.6,5,3.3,3.2,.25,'#aaa391');this.box(g,x,2.9,z+5,3.4,.6,.25,'#aaa391');
 this.box(g,x,3.35,z,10.6,.3,10.6,'#343e3b');for(let i=0;i<11;i++)this.box(g,x-5+i,.18,z,.025,.02,10,'#3b3933');
 solid(-2, .85,-1,2.2,.15,1.2,'#6e5138');for(const dx of [-2.9,-1.1])for(const dz of [-1.45,-.55])this.box(g,x+dx,.4,z+dz,.12,.8,.12,'#3f382e');
 solid(-2,.45,.5,.9,.12,.9,'#6e5138');this.box(g,x-2,.95,z+1,.9,1,.1,'#6e5138');
 solid(2,.35,-3,2,.7,3.2,'#464a42');this.box(g,x+2,.77,z-3,1.9,.15,3,'#b5b6a0');this.box(g,x+2,.95,z-4,1.5,.2,.55,'#dedac3');
 solid(3.9,1,-.7,1,2,1.7,'#6c6656');this.box(g,x+3.35,1.2,z-.7,.03,.12,.13,'#d1bd88');
 for(let i=0;i<3;i++){this.box(g,x+3.8,2.15,z-1.2+i*.45,.16,.28,.16,'#687e82');}this.box(g,x-2,1.1,z-1.1,.3,.35,.3,'#a89669');
 this.box(g,x,2.9,z,.45,.1,.45,'#ddd0a2');
 this.note(g,x-2,1.45,z-.9,id);}
 build(){
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(720,720),material('#507c3c'));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;this.scene.add(ground);
 // At spawn the first challenge is within inspection range, facing the player.
 this.box(this.scene,0,.83,5.5,.13,1.6,.12,'#674630');
 this.box(this.scene,0,1.55,5.5,.86,.86,.09,'#513b2a');
 this.note(this.scene,0,1.55,5.58,'trailhead');
 const road=this.box(this.scene,0,.045,-120,8,.04,420,'#6a685a');
 for(let i=0;i<36;i++)this.box(this.scene,0,.075,40-i*10,.15,.01,3.5,'#aaa484');
 const river=this.box(this.scene,0,-.09,-143,700,.12,18,'#466e76');river.material= new THREE.MeshStandardMaterial({color:'#466e76',roughness:.25,metalness:.25});
 this.box(this.scene,0,.16,-143,9,.3,22,'#79776a');for(const x of [-4.3,4.3]){this.box(this.scene,x,.9,-143,.15,1.4,22,'#5a5649');}
 this.box(this.scene,0,.025,-280,700,.05,210,'#d0d5cc');
 let seed=418;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let row=0;row<7;row++){const g=new THREE.Group();this.scene.add(g);const z=15-row*48;this.chunks.push({g,z});for(const side of [-1,1])this.house(g,side*(17+rand()*12),z,`house-${row}-${side}`);
 for(let j=0;j<22;j++){const x=(rand()-.5)*240;if(Math.abs(x)<38)continue;const tz=z+(rand()-.5)*45;this.tree(g,x,tz,tz< -190);if(j===0)this.note(g,x,1.7,tz+.35,`tree-${row}`);}
 for(let j=0;j<8;j++){const r=new THREE.Mesh(new THREE.BoxGeometry(2+rand()*2,2+rand()*2,2+rand()*2),material(row>4?'#bec5c1':'#777b68'));r.position.set((rand()-.5)*180,.5,z+(rand()-.5)*35);r.scale.y=.6;g.add(r);}}
 for(let i=0;i<18;i++){const mountain=new THREE.Mesh(new THREE.ConeGeometry(35+rand()*30,35+rand()*40,5),material(i>8?'#c1cbc5':'#6b8070'));mountain.position.set((i%2?1:-1)*(160+rand()*60),15,-i*24);this.scene.add(mountain);}
 this.box(this.scene,0,.3,-310,18,.6,12,'#59685f');for(let i=0;i<4;i++)this.box(this.scene,-7+i*4.5,1.5,-315,.2,3,.2,'#bf9e62');
 const beacon=new THREE.PointLight('#8de4c0',20,35);beacon.position.set(0,5,-310);this.scene.add(beacon);
 for(let i=0;i<16;i++)this.spawnEnemy((rand()-.5)*85,-20-rand()*270);
 }
 spawnEnemy(x,z){const g=new THREE.Group();g.position.set(x,0,z);this.scene.add(g);const body=this.box(g,0,1.1,0,.58,.9,.35,'#4b5745');this.box(g,0,1.8,0,.4,.46,.4,'#798371');const arms=[];for(const side of [-1,1]){const arm=this.box(g,side*.4,1.2,-.17,.19,.75,.2,'#5b6654');arm.rotation.x=-.65;arms.push(arm);}const legs=[this.box(g,-.18,.4,0,.22,.8,.27,'#343b35'),this.box(g,.18,.4,0,.22,.8,.27,'#343b35')];g.userData.enemy=true;this.enemies.push({g,spawn:{x,z},legs,arms,hp:2,phase:Math.random()*6,attack:0});}
 buildWeapon(){this.gun=new THREE.Group();this.camera.add(this.gun);this.scene.add(this.camera);this.box(this.gun,.32,-.28,-.55,.15,.13,.5,'#343b3c');const grip=this.box(this.gun,.32,-.4,-.4,.11,.24,.13,'#3e4037');grip.rotation.x=-.3;this.box(this.gun,.32,-.18,-.64,.035,.05,.06,'#1f2525');this.flash=new THREE.PointLight('#ffb04c',0,4);this.flash.position.set(.32,-.26,-.88);this.gun.add(this.flash);this.gun.visible=false;}
 resize(){const w=innerWidth,h=innerHeight;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 start(){this.distance=0;this.velocityY=0;this.keys.clear();this.stick={x:0,z:0};this.firing=false;this.sprinting=false;this.clock=0;this.lastShot=0;for(const e of this.enemies){e.g.position.set(e.spawn.x,0,e.spawn.z);e.g.rotation.set(0,0,0);e.hp=2;e.attack=0;e.g.visible=true;for(const leg of e.legs)leg.rotation.x=0;}this.running=true;this.paused=false;this.dead=false;this.health=100;this.camera.position.set(0,1.7,8);this.yaw=0;this.pitch=0;this.audio=this.audio||new(window.AudioContext||window.webkitAudioContext)();this.audio.resume();}
 look(dx,dy){if(this.paused)return;this.yaw-=dx*.0025;this.pitch=Math.max(-1.45,Math.min(1.45,this.pitch-dy*.0025));}
 jump(){if(!this.paused&&this.camera.position.y<=1.71)this.velocityY=6;}
 setPaused(v){this.paused=v;this.keys.clear();this.stick={x:0,z:0};this.firing=false;}
 nearest(){return this.notes.filter(n=>!this.used.has(n.id)).map(n=>({n,d:n.pos.distanceTo(this.camera.position)})).filter(x=>x.d<3.5).sort((a,b)=>a.d-b.d)[0]?.n;}
 reward(r){this.weapon=r.weapon;this.reserve+=r.ammo;this.solved++;if(!this.ammo)this.reload();this.gun.visible=true;}
 reload(){if(this.paused||this.weapon==='Unarmed')return;const take=Math.min(12-this.ammo,this.reserve);this.ammo+=take;this.reserve-=take;}
 sound(freq,duration,type='sine',volume=.03){if(!this.audio)return;const o=this.audio.createOscillator(),g=this.audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,this.audio.currentTime);g.gain.setValueAtTime(volume,this.audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,this.audio.currentTime+duration);o.connect(g);g.connect(this.audio.destination);o.start();o.stop(this.audio.currentTime+duration);}
 shoot(){if(this.paused||this.dead||this.weapon==='Unarmed'||this.ammo<=0||performance.now()-this.lastShot<220)return;this.lastShot=performance.now();this.ammo--;this.flash.intensity=8;this.pitch+=.012;this.sound(80,.12,'sawtooth',.07);this.ray.setFromCamera(new THREE.Vector2(0,0),this.camera);const hit=this.ray.intersectObjects(this.enemies.filter(e=>e.hp>0).map(e=>e.g),true)[0];
 if(hit&&hit.distance<70){let g=hit.object;while(!g.userData.enemy&&g.parent)g=g.parent;const e=this.enemies.find(e=>e.g===g);let blocked=false;const steps=Math.ceil(hit.distance/.3);for(let i=1;i<steps;i++){const p=this.ray.ray.at(i*.3,new THREE.Vector3());if(p.y<3.2&&collides(p.x,p.z,this.boxes,0)){blocked=true;break;}}
 if(e&&!blocked){e.hp--;if(e.hp<=0){e.g.visible=false;this.kills++;this.sound(380,.08);}}}}
 frame(now){requestAnimationFrame(this.frame);const dt=Math.min((now-this.last)/1000,.04);this.last=now;this.clock+=dt;
 if(this.running&&!this.paused&&!this.dead){let x=this.stick.x+(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0);let z=this.stick.z+(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0)-(this.keys.has('KeyW')||this.keys.has('ArrowUp')?1:0);const fast=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.sprinting;const d=moveVector(x,z,this.yaw,fast?10:6.4,dt);const p=this.camera.position;const old=p.clone();
 if(!collides(p.x+d.x,p.z,this.boxes)&&Math.abs(p.x+d.x)<290)p.x+=d.x;if(!collides(p.x,p.z+d.z,this.boxes)&&p.z+d.z<65&&p.z+d.z> -330)p.z+=d.z;
 this.velocityY-=18*dt;p.y=Math.max(1.7,p.y+this.velocityY*dt);if(p.y===1.7)this.velocityY=0;this.distance+=p.distanceTo(old);if(this.firing)this.shoot();
 for(const e of this.enemies){if(e.hp<=0)continue;const v=p.clone().sub(e.g.position);v.y=0;const dist=v.length();if(dist<35&&dist>1.3){v.normalize().multiplyScalar((p.z< -190?2.9:2.1)*dt);if(!collides(e.g.position.x+v.x,e.g.position.z,this.boxes,.3))e.g.position.x+=v.x;if(!collides(e.g.position.x,e.g.position.z+v.z,this.boxes,.3))e.g.position.z+=v.z;e.g.rotation.y=Math.atan2(p.x-e.g.position.x,p.z-e.g.position.z);e.legs[0].rotation.x=Math.sin(this.clock*7+e.phase)*.5;e.legs[1].rotation.x=-e.legs[0].rotation.x;}if(dist<1.5&&now-e.attack>900){e.attack=now;this.health=Math.max(0,this.health-12);this.sound(40,.2,'triangle');if(this.health<=0)this.dead=true;}}
 }
 this.camera.rotation.set(this.pitch,this.yaw,0);this.gun.position.y=Math.sin(this.clock*8)*(this.keys.size||Math.hypot(this.stick.x,this.stick.z)>.1?.009:0);this.flash.intensity*=.7;
 const daylight=.5+.5*Math.sin(this.clock/100+.8);this.sun.intensity=.3+daylight*2.7;this.scene.background.setRGB(.12+daylight*.43,.18+daylight*.43,.23+daylight*.34);this.scene.fog.color.copy(this.scene.background);
 this.sun.position.set(this.camera.position.x+35,60,this.camera.position.z+30);this.sun.target.position.copy(this.camera.position);for(const c of this.chunks)c.g.visible=Math.abs(c.z-this.camera.position.z)<155;
 for(const n of this.notes){n.mesh.visible=!this.used.has(n.id);n.light.intensity=n.mesh.visible?1.5+Math.sin(this.clock*2)*.5:0;}
 this.renderer.render(this.scene,this.camera);this.onChange?.({health:this.health,ammo:this.ammo,reserve:this.reserve,weapon:this.weapon,kills:this.kills,solved:this.solved,nearest:this.nearest(),dead:this.dead,region:this.camera.position.z< -195?'FROSTLINE':this.camera.position.z< -120?'RIVER CROSSING':this.camera.position.z< -45?'CEDAR WOODS':'THE OUTSKIRTS',night:daylight<.25,extracted:this.camera.position.z< -302&&Math.abs(this.camera.position.x)<10});
 }
}
