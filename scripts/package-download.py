"""Create a portable, credential-free GitHub Pages source distribution."""
import argparse,hashlib,json,subprocess,zipfile
from pathlib import Path

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=root.parent/'Room_Designer_GitHub_Pages_v4.0.0.zip')
args=parser.parse_args()
files=[]
for name in ['dist','scripts','tests','docs','.github']:
    files.extend(p for p in (root/name).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
files.extend(root/name for name in ['README.md','package.json','index.html','.gitignore','.nojekyll'])
files=sorted(set(files))
for p in files:
    assert not p.is_symlink(),p
    assert not any(part in ['.git','.openai','node_modules'] for part in p.relative_to(root).parts),p
for name in ['dist/index.html','dist/workbook-worker.js','dist/data/catalogue.json','.github/workflows/pages.yml','docs/ENGINEERING_METHODS.md']:
    assert root/name in files,name
try:
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True,stderr=subprocess.DEVNULL).strip()
    clean=not subprocess.check_output(['git','status','--porcelain'],cwd=root,text=True).strip()
except (subprocess.CalledProcessError,FileNotFoundError):
    commit=None;clean=None
manifest={'name':'Room Designer','version':json.loads((root/'package.json').read_text())['version'],'sourceCommit':commit,'sourceWorkingTreeClean':clean,'entryPoint':'dist/index.html','userGuide':'dist/guide.html','userGuideSource':'docs/USER_GUIDE.md','pagesWorkflow':'.github/workflows/pages.yml','defaultExample':'Hobart music studio','defaultLayout':'7.1.2','defaultRoomMetres':{'length':7.45,'width':5.45,'height':2.6},'runtimeDependencies':[],'files':{str(p.relative_to(root)):{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in files}}
args.output.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(args.output,'w',zipfile.ZIP_DEFLATED) as z:
    for p in files:z.write(p,'room-designer/'+str(p.relative_to(root)))
    z.writestr('room-designer/MANIFEST.json',json.dumps(manifest,indent=2)+'\n')
with zipfile.ZipFile(args.output) as z:assert z.testzip() is None
digest=hashlib.sha256(args.output.read_bytes()).hexdigest()
args.output.with_suffix('.sha256').write_text(digest+'  '+args.output.name+'\n')
print(json.dumps({'archive':str(args.output.resolve()),'files':len(files)+1,'bytes':args.output.stat().st_size,'sha256':digest,'sourceCommit':commit,'sourceWorkingTreeClean':clean}))
