// Generate static help from the maintained Markdown, without runtime dependencies.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {PROJECT_LINKS} from '../dist/project-links.js';
const root=resolve(import.meta.dirname,'..');
const pages=[['docs/USER_GUIDE.md','guide.html'],['docs/CALCULATIONS.md','calculations.html']];
const version=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8')).version;
const check=process.argv.includes('--check');
if(!readFileSync(resolve(root,'README.md'),'utf8').includes(`](${PROJECT_LINKS.live})`))throw Error('README must link to the published Pages site.');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=value=>value.toLowerCase().replace(/[`*]/g,'').replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s/g,'-');
function headings(source){
 const counts=new Map(),items=[];let fenced=false;
 for(const line of source.split('\n')){
  if(line.startsWith('```')){fenced=!fenced;continue;}
  const m=!fenced&&line.match(/^(#{1,6}) (.+)$/);if(!m)continue;
  const base=slug(m[2]),n=counts.get(base)||0;counts.set(base,n+1);
  items.push({level:m[1].length,text:m[2],id:base+(n?'-'+n:'')});
 }
 return items;
}
const sources=new Map(pages.map(([file])=>[resolve(root,file),readFileSync(resolve(root,file),'utf8')]));
function validateLink(file,url){
 if(/^https?:\/\//.test(url))return;
 if(/^[a-z][a-z\d+.-]*:/i.test(url)||url.startsWith('/'))throw Error(`Unsupported documentation link in ${file}: ${url}`);
 const [path,fragment]=url.split('#'),target=path?resolve(dirname(file),decodeURIComponent(path)):file;
 if(relative(root,target).startsWith('..')||!existsSync(target))throw Error(`Missing documentation target: ${url} in ${file}`);
 if(fragment&&target.endsWith('.md')&&!headings(readFileSync(target,'utf8')).some(h=>h.id===fragment))throw Error(`Missing documentation section: ${url} in ${file}`);
}
function inline(source,file,web=false){
 const tokens=/`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)|<(https?:\/\/[^>]+)>|\*\*([^*]+)\*\*/g;
 let html='',last=0;
 for(const match of source.matchAll(tokens)){
  html+=escape(source.slice(last,match.index));last=match.index+match[0].length;
  if(match[1])html+='<code>'+escape(match[1])+'</code>';
  else if(match[2]){
   let url=match[3];validateLink(file,url);
   if(web&&!url.startsWith('#')&&!/^https?:/.test(url)){
    const [path,fragment]=url.split('#'),target=resolve(dirname(file),path),page=pages.find(([name])=>resolve(root,name)===target);
    if(!page)throw Error('Browser guide links must have a generated page: '+url);
    url=page[1]+(fragment?'#'+fragment:'');
   }
   html+=`<a href="${escape(url)}">${inline(match[2],file,web)}</a>`;
  }else if(match[4]){validateLink(file,match[4]);html+=`<a href="${escape(match[4])}">${escape(match[4])}</a>`;}
  else html+='<strong>'+inline(match[5],file,web)+'</strong>';
 }
 return html+escape(source.slice(last));
}
function render(source,file){
 const lines=source.split('\n'),hs=headings(source);let html='',index=0;
 const cell=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(v=>v.trim().replace(/\\\|/g,'|'));
 const start=line=>/^(?:#{1,6} |```|> |[-*] |\d+\. |\|)/.test(line||'');
 for(let i=0;i<lines.length;){
  const line=lines[i];if(!line.trim()){i++;continue;}
  if(/^#{1,6} /.test(line)){const h=hs[index++];html+=`<h${h.level} id="${h.id}">${inline(h.text,file,true)}</h${h.level}>\n`;i++;continue;}
  if(line.startsWith('```')){const code=[];i++;while(i<lines.length&&!lines[i].startsWith('```'))code.push(lines[i++]);if(i===lines.length)throw Error('Unclosed code block in '+file);i++;html+='<pre><code>'+escape(code.join('\n'))+'</code></pre>\n';continue;}
  if(line.startsWith('|')&&/^\|?\s*:?-+/.test(lines[i+1]||'')){
   const head=cell(line),rows=[];i+=2;while(lines[i]?.startsWith('|'))rows.push(cell(lines[i++]));
   if(rows.some(row=>row.length!==head.length))throw Error('Inconsistent table in '+file);
   html+=`<div class="guide-table" role="region" aria-label="${escape(head.join(' / '))}" tabindex="0"><table><thead><tr>${head.map(c=>'<th scope="col">'+inline(c,file,true)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+inline(c,file,true)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>\n`;continue;
  }
  if(/^(?:[-*] |\d+\. )/.test(line)){
   const ordered=/^\d/.test(line),items=[];while(i<lines.length&&(ordered?/^\d+\. /:/^[-*] /).test(lines[i]))items.push(lines[i++].replace(/^(?:[-*]|\d+\.) /,''));
   const tag=ordered?'ol':'ul';html+=`<${tag}>${items.map(v=>'<li>'+inline(v,file,true)+'</li>').join('')}</${tag}>\n`;continue;
  }
  if(line.startsWith('> ')){const parts=[];while(lines[i]?.startsWith('> '))parts.push(lines[i++].slice(2));html+='<blockquote><p>'+inline(parts.join(' '),file,true)+'</p></blockquote>\n';continue;}
  const parts=[line];i++;while(i<lines.length&&lines[i].trim()&&!start(lines[i]))parts.push(lines[i++]);html+='<p>'+inline(parts.join(' '),file,true)+'</p>\n';
 }
 return {html,hs};
}
for(const name of ['README.md','docs/README.md','docs/INSTALLATION.md','docs/DEVELOPMENT.md',...pages.map(([name])=>name)]){
 const file=resolve(root,name);inline(readFileSync(file,'utf8'),file);
}
for(const [name,output] of pages){
 const file=resolve(root,name),{html,hs}=render(sources.get(file),file),title=hs.find(h=>h.level===1)?.text;
 if(!title)throw Error('Missing document title: '+name);
 const toc=hs.filter(h=>h.level===2).map(h=>`<li><a href="#${h.id}">${escape(h.text)}</a></li>`).join('');
 const page=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><meta name="description" content="How to use Room Designer: room setup, speaker placement, acoustics, measurements and A/B comparisons."><link rel="icon" href="./favicon.svg"><link rel="stylesheet" href="./guide.css"></head>
<body><a class="skip-link" href="#guide-content">Skip to guide</a><header class="guide-header"><a class="guide-brand" href="./index.html">Room Designer</a><nav aria-label="Help pages"><a href="./guide.html" ${output==='guide.html'?'aria-current="page"':''}>User guide</a><a href="./calculations.html" ${output==='calculations.html'?'aria-current="page"':''}>Calculation reference</a><a href="${escape(PROJECT_LINKS.source)}" target="_blank" rel="noopener noreferrer">Source code</a><a class="open-app" href="./index.html">Open app</a></nav></header>
<div class="guide-layout"><aside class="guide-contents"><details open><summary>On this page</summary><nav aria-label="Guide sections"><ul>${toc}</ul></nav></details><p>Room Designer ${escape(version)}<br>Use your browser's Find to search, or Print to save this guide as PDF.</p></aside><main id="guide-content" tabindex="-1">${html}</main></div><footer class="guide-footer">Room Designer ${escape(version)} · <a href="./index.html">Open app</a> · <a href="#guide-content">Back to top</a></footer></body></html>
`;
 const path=resolve(root,'dist',output);
 if(check){if(!existsSync(path)||readFileSync(path,'utf8')!==page)throw Error(`Stale ${output}; run npm run docs:build.`);}
 else writeFileSync(path,page);
}
for(const name of ['guide.html','calculations.html','index.html']){
 const page=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Room Designer</title><link rel="stylesheet" href="../guide.css"><script type="module" src="../page-redirect.js"></script></head><body><main class="guide-layout"><div><h1>Opening Room Designer</h1><p><a data-page-destination href="../${name}">Continue to ${name==='guide.html'?'the user guide':name==='calculations.html'?'the calculation reference':'Room Designer'}</a></p></div></main></body></html>
`,path=resolve(root,'dist','dist',name);
 if(check){if(!existsSync(path)||readFileSync(path,'utf8')!==page)throw Error(`Stale dist/${name} compatibility link; run npm run docs:build.`);}
 else{mkdirSync(dirname(path),{recursive:true});writeFileSync(path,page);}
}
console.log(check?'Documentation links, section anchors and published path aliases checked.':'Generated browser help pages and published path aliases.');
