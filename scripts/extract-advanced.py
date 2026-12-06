"""Extract original feedback, position formulas, chart samples and cache fixtures.
Usage: python scripts/extract-advanced.py audited-workbook.json original.xlsb
"""
import json,re,sys,zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1];w=json.loads(Path(sys.argv[1]).read_text());fixtures=root/'tests/fixtures';fixtures.mkdir(exist_ok=True)
def value(s,a):return w[s].get(a,{}).get('v')
def expression(s,a):
 c=w[s].get(a,{});v=c.get('f',c.get('v'))
 if isinstance(v,str) and v.startswith('='):v=re.sub(r'OFFSET\(RuleFeedback,(\d+),(\d+),1,1\)',lambda m:f'rule.{chr(66+int(m[2]))}{3+int(m[1])}',v,flags=re.I)
 return v
rules=[];cells={};expected={};references=set()
for r in range(4,194):
 if not value('Design Feedback Table',f'B{r}'):continue
 rule={'id':value('Design Feedback Table',f'B{r}'),'row':r,'subject':value('Design Feedback Table',f'C{r}'),'category':value('Design Feedback Table',f'N{r}'),'source':f'Design Feedback Table!E{r}'}
 for key,col in [('valid','D'),('condition','E'),('message','F')]:rule[key]=expression('Design Feedback Table',f'{col}{r}')
 rules.append(rule);expected[str(r)]={key:value('Design Feedback Table',f'{col}{r}') for key,col in [('valid','D'),('condition','E')]}
 for col in 'GHIJ':
  v=expression('Design Feedback Table',f'{col}{r}')
  if v is not None:cells[f'rule.{col}{r}']=v
for exp in [*[r[k] for r in rules for k in ['valid','condition','message']],*cells.values()]:
 if isinstance(exp,str):references.update(re.findall(r"'Design Creation'!\$?([A-Z]+)\$?(\d+)",exp))
context={f'dc.{c}{r}':value('Design Creation',f'{c}{r}') for c,r in references}
context.update({'layout.config':value('Design Creation','B12'),'layout.height':value('Design Creation','CG111'),'layout.width':value('Design Creation','CG107'),'layout.length':value('Design Creation','CG110'),'mixpos.ratio':value('Design Creation','CG13'),'allOverheadLatElevAnglesLinked':1,'SpkSel_C':value('Design Creation','R16'),'SpkSel_LR':value('Design Creation','R18')})
for name,row,z in [('center',16,4),('left',18,5),('leftWide',21,6),('leftSurr',23,7),('leftSurr1',22,9),('leftSurr2',24,10),('leftRearSurr',25,8),('leftRearSurr1',26,11),('leftRearSurr2',27,12)]:
 context.update({f'{name}.z':value('Design Creation',f'DS{z}'),f'{name}.latHorizAngle':value('Design Creation',f'L{row}'),f'{name}.longiElevAngle':value('Design Creation',f'M{row}') or 0,f'{name}.latElevAngle':value('Design Creation',f'N{row}') or 0})
for name,row in [('leftTopFront',29),('leftTopMid',30),('leftTopRear',31),('leftFrontHeight',28),('leftRearHeight',32)]:
 for key,col in [('longiElevAngle','M'),('latElevAngle','N')]:context[f'{name}.{key}']=value('Design Creation',f'{col}{row}')
(root/'dist/data/workbook-rules.json').write_text(json.dumps({'version':'6.9.0','rules':rules,'cells':cells},separators=(',',':')))
(fixtures/'workbook-rule-cache.json').write_text(json.dumps({'context':context,'expected':expected},separators=(',',':')))
ns={'c':'http://schemas.openxmlformats.org/drawingml/2006/chart'};maps={}
with zipfile.ZipFile(sys.argv[2]) as z:
 for key,path in [('height','xl/charts/chart14.xml'),('width','xl/charts/chart13.xml')]:
  groups={'preferred':[],'secondary':[]}
  for ser in ET.fromstring(z.read(path)).findall('.//c:ser',ns):
   title=ser.findtext('c:tx//c:v',default='',namespaces=ns).lower();g='secondary' if 'second best' in title else 'preferred' if 'best room' in title else None
   if g is None:continue
   arrays=[]
   for axis in ['xVal','yVal']:
    cache=ser.find(f'c:{axis}/c:numRef/c:numCache',ns);arrays.append({int(p.attrib['idx']):p.findtext('c:v',namespaces=ns) for p in cache.findall('c:pt',ns)})
   for i,x in arrays[0].items():
    try:p=[round(float(x),7),round(float(arrays[1][i]),7)]
    except (ValueError,KeyError,TypeError):continue
    if min(p)>0:groups[g].append(p)
  maps[key]={g:[list(p) for p in dict.fromkeys(tuple(p) for p in points)] for g,points in groups.items()}
segments=[]
for a,b in [(5,11),(18,24),(13,16),(26,44),(47,51),(53,95),(97,101)]:
 pts=[]
 for r in range(a,b+1):
  m=re.search(r',([\d.]+)\)$',expression('Acoustic Analysis',f'FZ{r}') or '')
  if m:pts.append([float(m[1]),float(value('Acoustic Analysis',f'GA{r}'))])
 if a in [53,97]:pts.reverse()
 segments.extend(pts)
maps.update(bolt=segments,credit='Room-ratio samples: Acoustics Research Centre, University of Salford, as embedded in the supplied workbook.',boundaryFrequencies=[value('Acoustic Analysis',f'DU{r}') for r in range(27,122)])
(root/'dist/data/room-ratios.json').write_text(json.dumps(maps,separators=(',',':')))
(root/'dist/boundary-profile.js').write_text('export const sourceReflectivity='+json.dumps([value('Acoustic Analysis',f'EA{r}') for r in range(27,122)],separators=(',',':'))+';\n')
rows={'C':16,'LR':18,'LFE':20,'LW':21,'LS1':22,'LS':23,'LS2':24,'LRS':25,'LRS1':26,'LRS2':27,'LFH':28,'LTF':29,'LTM':30,'LTR':31,'LRH':32,'BM':33}
inputs=['B12','B8','CD13','CD30','CD41','CF103','CG17','CJ2','CJ5',*[f'F{r}' for r in range(16,34)],'G8','H8','I8','L8'];geo={}
def cn(s):
 n=0
 for c in s:n=n*26+ord(c)-64
 return n
def cl(n):
 s=''
 while n:n,r=divmod(n-1,26);s=chr(65+r)+s
 return s
def visit(a):
 if a in inputs or a in geo:return
 c=w['Design Creation'].get(a,{});v=c.get('f',c.get('v',0))
 if isinstance(v,str) and v.startswith('='):v=v.replace("'Design Creation'!",'')
 geo[a]=v
 if isinstance(v,str) and v.startswith('='):
  for c,r,d,t in re.findall(r'\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)',v):
   for col in range(cn(c),cn(d)+1):
    for row in range(int(r),int(t)+1):visit(cl(col)+str(row))
  for col,row in re.findall(r'(?<![\w.])\$?([A-Z]{1,3})\$?(\d+)',v):visit(col+row)
for a in [*[f'{c}{r}' for r in rows.values() for c in 'GHI'],'CG13','CG14']:visit(a)
(root/'dist/data/workbook-geometry.json').write_text(json.dumps({'cells':geo,'inputs':sorted(inputs),'rows':rows},separators=(',',':')))
(fixtures/'workbook-geometry-cache.json').write_text(json.dumps({'inputs':{a:value('Design Creation',a) for a in inputs},'expected':{f'{c}{r}':value('Design Creation',f'{c}{r}') for r in rows.values() for c in 'GHI'}},separators=(',',':')))
(fixtures/'boundary-response-cache.json').write_text(json.dumps([{'f':value('Acoustic Analysis',f'DU{27+i}'),'expected':value('Acoustic Analysis',f'EE{27+i}'),'index':i} for i in [0,1,13,33,53,73,94]],separators=(',',':')))
print(len(rules),'rules;',len(geo),'geometry dependencies;',len(segments),'Bolt vertices')
