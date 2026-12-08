import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pageRedirectTarget} from '../dist/page-redirect.js';

test('published help aliases preserve the repository path, query and section anchor',()=>{
 for(const prefix of ['/','/room-designer/'])for(const page of ['guide.html','calculations.html','index.html']){
  const file=resolve('dist','dist',page),html=readFileSync(file,'utf8'),href=html.match(/data-page-destination href="([^"]+)"/)[1],current='https://example.test'+prefix+'dist/'+page+'?view=print#room-modes-and-tones';
  assert.equal(pageRedirectTarget(href,current),'https://example.test'+prefix+page+'?view=print#room-modes-and-tones');assert.ok(existsSync(resolve(dirname(file),href)));
  for(const path of html.matchAll(/(?:href|src)="(\.\.[^"]+)"/g))assert.ok(existsSync(resolve(dirname(file),path[1])));
 }
});
