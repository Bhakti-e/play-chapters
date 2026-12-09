import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';import {SurvivalWorld} from '../src/world.js';
test('a new expedition resets moved enemies and held inputs',()=>{
 const enemy={g:new THREE.Group(),spawn:{x:12,z:-30},legs:[new THREE.Group(),new THREE.Group()],hp:0,attack:999};enemy.g.position.set(90,0,90);enemy.g.visible=false;
 const world={distance:99,velocityY:3,keys:new Set(['KeyW']),stick:{x:1,z:1},firing:true,sprinting:true,clock:77,lastShot:10,enemies:[enemy],camera:new THREE.PerspectiveCamera(),audio:{resume(){}},health:0,dead:true};
 SurvivalWorld.prototype.start.call(world);
 assert.equal(world.distance,0);assert.equal(world.velocityY,0);assert.equal(world.keys.size,0);assert.deepEqual(world.stick,{x:0,z:0});assert.equal(world.firing,false);assert.equal(world.sprinting,false);assert.equal(enemy.hp,2);assert.equal(enemy.g.visible,true);assert.deepEqual(enemy.g.position.toArray(),[12,0,-30]);assert.equal(world.health,100);assert.equal(world.dead,false);
});
