'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {seed,next,command,levels,patterns}=require('../public/life.js');
const fs=require('node:fs'),path=require('node:path');

test('V3.2 displays six prepared levels in presentation order',()=>{
  a.deepEqual(Object.keys(levels).filter(k=>!levels[k].hidden),['rules','glider','gun','random','emblem','final']);
  a.equal(levels.emblem.label,'5 · Freies Muster');
  a.equal(levels.final.label,'6 · Das letzte Experiment');
  const s=seed('emblem');
  a.deepEqual([s.size,s.speed,s.generation,s.running,s.birth,s.surviveMin,s.surviveMax,s.aging],
              [150,4,0,false,3,2,3,false]);
  a.equal(s.cells.length,22500);
  a.equal(s.population,patterns.emblem.points.length);
  a.ok(s.population>1000);
});

test('Level 5 contains the slim three-line lettering instead of the eye',()=>{
 const s=seed('emblem'),has=(x,y)=>s.cells[y*150+x]===1;
 a.equal(s.population,2166);
 a.equal(has(74,1),false); a.equal(has(5,146),false); a.equal(has(143,146),false);
 a.ok(s.population>2000); a.ok(s.population<3000);
 a.match(levels.emblem.note,/Zum aufrichtigen Herzen/);
});

test('Level 5 resets paused and follows original Conway rules',()=>{
 let s=command(seed('final'),{type:'seed',name:'emblem'});
 a.equal(s.generation,0); a.equal(s.running,false); a.equal(s.speed,4);
 s=next(s); a.equal(s.generation,1);
 const reset=command(s,{type:'seed',name:'emblem'});
 a.equal(reset.generation,0); a.equal(reset.running,false);
 a.deepEqual(reset.cells,seed('emblem').cells);
});

test('Offline V3.2 contains six levels with corrected keyboard shortcut',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../Conway-Offline-V3.2.html'),'utf8');
 a.match(html,/const textHeartRows/); a.match(html,/5 · Freies Muster/); a.match(html,/6 · Das letzte Experiment/);
 a.match(html,/\['rules','glider','gun','random','emblem','final'\]/);
});
