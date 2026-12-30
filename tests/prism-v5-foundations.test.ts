import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogueCategories,gameTitles} from '../src/v5/catalog.ts';
import {defaultArcade,validateArcade} from '../src/v42/config.ts';
import {defaultExpansion,expansionNames} from '../src/v43/games.ts';
import {palettes,contrastRatio,contrastInk,materialPolicy,themeColor} from '../src/v43/appearance.ts';

test('Catalogue V5: aliases preserve stable IDs and existing classifications',()=>{
 assert.equal(gameTitles['abyssal-surge'],'Ocean Rush');assert.equal(expansionNames['prism-fusion'],'Crystal Fusion');assert.equal(expansionNames['chicken-wheel'],'Crazy Chicken');
 assert.equal(defaultArcade.catalog.filter(g=>g.category==='machines').length,7);
 assert.equal(defaultArcade.catalog.find(g=>g.id==='wheel')?.category,'events');
 assert.deepEqual(catalogueCategories,['machines','events','tables','arcade']);
 const modified=structuredClone(defaultArcade);modified.catalog[0].category='arcade';assert.doesNotThrow(()=>validateArcade(modified));
 assert.equal(defaultArcade.catalog[0].category,'machines');assert.equal(defaultExpansion.fusion.base.id,'crystal-rush');
});
test('Opaque theme palette foregrounds are WCAG AA on surfaces; low-quality materials off',()=>{
 for(const [id,p] of Object.entries(palettes)){
  for(const bg of [p.surface,p.raised]){assert.ok(contrastRatio(p.ink,bg)>=4.5,id+' ink');assert.ok(contrastRatio(p.muted,bg)>=4.5,id+' muted');}
  assert.ok(contrastRatio(contrastInk(p.deep),p.deep)>=4.5,id+' button');
  if(id!=='standard'){assert.equal(themeColor(id as keyof typeof palettes,'color','#56656b'),p.muted);assert.equal(themeColor(id as keyof typeof palettes,'backgroundColor','#e3e7e5'),p.raised);assert.equal(themeColor(id as keyof typeof palettes,'backgroundColor','#ffffffed'),p.surface);}
 }
 assert.equal(materialPolicy(true).textures,false);assert.equal(materialPolicy(true).shadow,false);assert.equal(materialPolicy(false).textures,true);
});
