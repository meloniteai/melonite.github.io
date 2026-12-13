import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const source=ts.transpileModule(readFileSync(new URL('../src/benchmark-ui.ts',import.meta.url),'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
}).outputText;

function setup({reduced=false,observerAvailable=true}={}) {
  const listeners={}, animations=[], observers=[];
  const figures=Array.from({length:2},()=>({
    dataset:{leaderboardReveal:''},
    button:{disabled:true},
    querySelector(){return this.button;},
    querySelectorAll(){return Array.from({length:13},()=>({animate(frames,options){
      const animation={frames,options,cancelled:false,cancel(){this.cancelled=true;}};
      animations.push(animation); return animation;
    }}));},
  }));
  class Observer {
    constructor(callback){this.callback=callback;this.targets=new Set();observers.push(this);}
    observe(target){this.targets.add(target);}
    unobserve(target){this.targets.delete(target);}
    disconnect(){this.targets.clear();}
    enter(target,isIntersecting=true){if(this.targets.has(target))this.callback([{target,isIntersecting}]);}
  }
  const media={matches:reduced,addEventListener(type,callback){listeners.motion=callback;}};
  const window={matchMedia:()=>media,addEventListener(type,callback){listeners[type]=callback;}};
  if(observerAvailable)window.IntersectionObserver=Observer;
  const exports={};
  runInNewContext(source,{exports,window,IntersectionObserver:Observer,Element:{prototype:{animate(){}}},AbortController,
    document:{querySelectorAll:()=>figures,querySelector:()=>null,addEventListener(){}}});
  return {figures,animations,observers,listeners,mount:exports.mountBenchmarkUI};
}

test('each leaderboard reveals only on entry and remains complete after scrolling back or remounting',()=>{
  const env=setup(); const dispose=env.mount(); const observer=env.observers[0];
  assert(env.figures.every(f=>f.dataset.leaderboardReveal==='pending' && !f.button.disabled));
  observer.enter(env.figures[0],false);
  assert.equal(env.animations.length,0);
  observer.enter(env.figures[0]);
  assert.equal(env.animations.length,13);
  assert.equal(env.figures[1].dataset.leaderboardReveal,'pending');
  assert.deepEqual(JSON.parse(JSON.stringify(env.animations[0].frames)),[{transform:'scaleY(0)'},{transform:'scaleY(1)'}]);
  assert.equal(env.animations[0].options.fill,'backwards');
  env.animations.forEach(animation=>animation.onfinish());
  assert(env.animations.every(animation=>animation.cancelled));
  observer.enter(env.figures[0],false); observer.enter(env.figures[0]);
  assert.equal(env.animations.length,13);
  observer.enter(env.figures[1]);
  assert.equal(env.animations.length,26);
  dispose(); env.mount();
  assert.equal(env.observers[1].targets.size,0);
});

test('reduced motion and missing observer leave static charts visible without animation',()=>{
  for(const options of [{reduced:true},{observerAvailable:false}]){
    const env=setup(options); env.mount();
    assert.equal(env.animations.length,0);
    assert.equal(env.observers.length,0);
    assert(env.figures.every(f=>f.dataset.leaderboardReveal!=='pending'));
  }
});

test('printing and switching to reduced motion finish visible and unseen charts permanently',()=>{
  for(const event of ['beforeprint','motion']){
    const env=setup(); env.mount(); env.observers[0].enter(env.figures[0]);
    env.listeners[event]({matches:true});
    assert(env.figures.every(f=>f.dataset.leaderboardReveal==='complete'));
    assert(env.animations.every(a=>a.cancelled));
    assert.equal(env.observers[0].targets.size,0);
    env.observers[0].enter(env.figures[1]);
    assert.equal(env.animations.length,13);
  }
});
