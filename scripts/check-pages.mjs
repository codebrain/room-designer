import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
const root=resolve('dist');
function local(base,relative){
 const target=resolve(base,relative);
 if(!target.startsWith(root+'/')||!existsSync(target)||!statSync(target).isFile())throw Error('Missing or nonlocal static dependency: '+relative);
}
const modules=readdirSync(root,{recursive:true}).filter(n=>n.endsWith('.js'));
for(const name of modules){const source=readFileSync(join(root,name),'utf8');
 for(const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g))local(dirname(join(root,name)),match[1]);
 for(const match of source.matchAll(/new URL\(['"]([^'"]+)['"],\s*import\.meta\.url\)/g))local(dirname(join(root,name)),match[1]);
}
const pages=readdirSync(root,{recursive:true}).filter(n=>n.endsWith('.html'));
for(const name of pages){const html=readFileSync(join(root,name),'utf8');
 for(const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g))if(!/^(?:#|https?:)/.test(match[1]))local(dirname(join(root,name)),match[1].split('#')[0]);
 if(/(?:src|href)=["']\//.test(html))throw Error('Root-relative assets will fail on a GitHub project URL: '+name);
}
for(const name of ['guide.html','calculations.html','guide.css'])local(root,name);
for(const name of readdirSync(root).filter(n=>n.endsWith('.css'))){const css=readFileSync(join(root,name),'utf8');for(const match of css.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g))if(!match[1].startsWith('data:'))local(dirname(join(root,name)),match[1]);}
for(const name of ['catalogue','room-ratios','workbook-rules','workbook-geometry'])local(root,'data/'+name+'.json');
const workflow=readFileSync('.github/workflows/pages.yml','utf8');
for(const required of ['path: dist','needs: test','pages: write','id-token: write','name: github-pages'])if(!workflow.includes(required))throw Error('Incomplete Pages workflow: '+required);
console.log(`${modules.length} ES modules, ${pages.length} HTML pages, entry assets, worker, data and Pages workflow use portable relative paths.`);
