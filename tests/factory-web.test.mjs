import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateFactoryPlan,makeFactoryRecipe} from '../public/tools/character-studio/factory-web.js';
const base={profile:'PREMIUM',texture_mode:'PRESERVE',rig:true,bind:false,winged:false};
test('factory allows only typed production settings',()=>{assert.deepEqual(validateFactoryPlan({...base,command:'ignored'}),base);assert.throws(()=>validateFactoryPlan({...base,profile:'SHELL'}));assert.throws(()=>validateFactoryPlan({...base,rig:'true'}));assert.equal(validateFactoryPlan({...base,rig:false,bind:true}).bind,false);});
test('recipe has versioned schema and bounded height',()=>{assert.equal(makeFactoryRecipe({...base,height:1.75,extra_exports:false}).schema,'owl.factory.plan.v1');assert.throws(()=>makeFactoryRecipe({...base,height:99,extra_exports:false}));});
test('future generation is disabled, with all UI bindings present',()=>{const html=readFileSync(new URL('../public/tools/character-studio/index.html',import.meta.url),'utf8');const js=readFileSync(new URL('../public/tools/character-studio/factory-web.js',import.meta.url),'utf8');const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const m of js.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1]),m[1]);assert.match(html,/disabled aria-disabled="true">Gerar GLB por imagem/);assert.match(html,/EM DESENVOLVIMENTO · HIGH-END 2027/);});
