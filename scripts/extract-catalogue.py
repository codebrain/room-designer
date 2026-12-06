"""Extract original XLSB cached catalogue records from the audited workbook JSON.

Run scripts/read-xlsb.py on the original workbook first, then pass its JSON.
No recalculated LibreOffice values are used for equipment specifications.
"""
import json, re, sys
from pathlib import Path

source = json.loads(Path(sys.argv[1]).read_text())
speakers = []
seen = set()
def val(sheet, col, row):
    v = source[sheet].get(f'{col}{row}',{}).get('v')
    return v if isinstance(v,(int,float,str)) and not isinstance(v,bool) else None

groups = [
    ('HT-Active',8,594,'active','monitor'),
    ('Surrounds Active',7,141,'active','monitor'),
    ('HT1-way',8,329,'passive','monitor'),
    ('Surrounds',7,423,'passive','monitor'),
    ('Screen1-Way',8,101,'passive','monitor'),
    ('HTSubwoofersActive',7,187,'active','subwoofer'),
    ('HTSurrSubwoofersActive',7,196,'active','subwoofer'),
    ('Subwoofers',8,234,'passive','subwoofer'),
    ('SurrSubwoofers',8,247,'passive','subwoofer'),
]
for sheet,start,end,kind,role in groups:
    for r in range(start,end+1):
        name = val(sheet,'E',r)
        rating = val(sheet,'F',r)
        if not isinstance(name,str) or not name.strip() or not isinstance(rating,(int,float)) or rating<=0:
            continue
        name = name.strip()
        key = (name.lower(),kind,role)
        if key in seen: continue
        seen.add(key)
        item={'id':f'spk-{len(speakers)+1}','name':name,'type':kind,'role':role,'source':f'{sheet}!E{r}'}
        if kind=='active':
            item['peakSPL']=rating
            item['horizontal']=val(sheet,'G',r) if role=='monitor' else None
            item['vertical']=val(sheet,'H',r) if role=='monitor' else None
        else:
            sensitivity=val(sheet,'G',r); impedance=val(sheet,'H',r)
            if not isinstance(sensitivity,(int,float)) or not isinstance(impedance,(int,float)) or sensitivity<=0 or impedance<=0: continue
            drivers=val(sheet,'I',r) if role=='subwoofer' else 1
            drivers=drivers if isinstance(drivers,(int,float)) and drivers>0 else 1
            item.update(power=rating,sensitivity=sensitivity,impedance=impedance/drivers,driverCount=drivers)
            correction=val(sheet,'J',r) if role=='monitor' else 0
            item['sensitivityCorrection']=correction if isinstance(correction,(int,float)) else 0
        speakers.append(item)

amps=[]
for r in range(9,466):
    name=val('Amplifiers','E',r)
    if not isinstance(name,str) or not name.strip() or name.startswith('Column'): continue
    stereo={str(z):val('Amplifiers',c,r) for z,c in [(2,'V'),(4,'W'),(8,'X'),(16,'Y')]}
    bridged={str(z):val('Amplifiers',c,r) for z,c in [(2,'Z'),(4,'AA'),(8,'AB'),(16,'AC')]}
    stereo={k:v for k,v in stereo.items() if isinstance(v,(int,float)) and v>0}
    bridged={k:v for k,v in bridged.items() if isinstance(v,(int,float)) and v>0}
    if not stereo and not bridged: continue
    if any(a['name']==name.strip() for a in amps): continue
    amps.append({'id':f'amp-{len(amps)+1}','name':name.strip(),'stereo':stereo,'bridged':bridged,'stereoOffset':{str(z):(val('Amplifiers',c,r) if isinstance(val('Amplifiers',c,r),(int,float)) else 0) for z,c in [(2,'AP'),(4,'AQ'),(8,'AR'),(16,'AS')]},'bridgedOffset':{str(z):(val('Amplifiers',c,r) if isinstance(val('Amplifiers',c,r),(int,float)) else 0) for z,c in [(2,'AT'),(4,'AU'),(8,'AV'),(16,'AW')]},'channels':val('Amplifiers','AF',r),'source':f'Amplifiers!E{r}'})

checklist=[source['Commissioning'][f'B{r}']['v'] for r in range(7,42,2)]
data={'version':'6.9.0','sourceFilename':'DolbyAudioRoomDesignTool_v6.9.0_HE+Music.xlsb','speakers':speakers,'amplifiers':amps,'checklist':checklist}
out=Path(__file__).resolve().parents[1]/'dist/data/catalogue.json'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print(f'{len(speakers)} speaker models; {len(amps)} amplifiers; {len(checklist)} commissioning steps; {out.stat().st_size:,} bytes')
