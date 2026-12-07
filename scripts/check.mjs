import {readdirSync,readFileSync,existsSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {join} from 'node:path';
for(const dir of ['dist','scripts','tests'])for(const file of readdirSync(dir))if(/\.(m?js)$/.test(file)){const r=spawnSync(process.execPath,['--check',join(dir,file)],{stdio:'inherit'});if(r.status)process.exit(r.status);}
for(const f of readdirSync('dist/data'))if(f.endsWith('.json'))JSON.parse(readFileSync(join('dist/data',f)));
for(const f of ['dist/index.html','dist/styles.css','dist/.nojekyll'])if(!existsSync(f))throw Error('Missing '+f);
if(existsSync('.openai/hosting.json'))JSON.parse(readFileSync('.openai/hosting.json'));
const docs=spawnSync(process.execPath,['scripts/build-guide.mjs','--check'],{stdio:'inherit'});if(docs.status)process.exit(docs.status);
console.log('Modules, JSON data and static deployment inputs checked.');
