import {defaultProject,hobartDemoProject,relayout,geometry} from './model.js';
import {applyAnalysisMethod} from './calculation-policy.js';
import {workbookPositions} from './workbook-geometry.js';

export const DOLBY_SETUP_GUIDE='https://www.dolby.com/about/support/guide/speaker-setup-guides/';
// Dimensions are editable starting points, not minimum-room or certification claims.
export const ROOM_PRESETS=[
 {id:'stereo',name:'Stereo listening room',category:'Stereo',layout:'2.0',room:[4.8,3.8,2.6],radius:1.6},
 {id:'stereo-sub',name:'Stereo with subwoofer',category:'Stereo',layout:'2.1',room:[4.8,3.8,2.6],radius:1.6},
 {id:'stereo-dual-sub',name:'Stereo with two subwoofers',category:'Stereo',layout:'2.2',room:[4.8,3.8,2.6],radius:1.6,variant:'Two physical subwoofers'},
 {id:'surround-51',name:'5.1 surround room',category:'Surround',layout:'5.1',room:[6,4.5,2.7],radius:2.1},
 {id:'surround-71',name:'7.1 surround room',category:'Surround',layout:'7.1',room:[7,5,2.8],radius:2.3},
 {id:'atmos-512',name:'5.1.2 overhead room',category:'Atmos',layout:'5.1.2',room:[6,4.5,2.8],radius:2.1},
 {id:'atmos-514',name:'5.1.4 overhead room',category:'Atmos',layout:'5.1.4',room:[6.5,4.8,2.8],radius:2.3},
 {id:'atmos-712',name:'7.1.2 overhead room',category:'Atmos',layout:'7.1.2',room:[7,5,2.8],radius:2.3},
 {id:'atmos-714',name:'7.1.4 overhead room',category:'Atmos',layout:'7.1.4',room:[8,5.625,3],radius:2.5},
 {id:'atmos-724',name:'7.2.4 dual-sub room',category:'Atmos',layout:'7.2.4',room:[8,5.625,3],radius:2.5,variant:'Two physical subwoofers'},
 {id:'atmos-716',name:'7.1.6 overhead room',category:'Atmos',layout:'7.1.6',room:[9,6,3.2],radius:2.7},
 {id:'atmos-914',name:'9.1.4 wide room',category:'Atmos',layout:'9.1.4',room:[9,6.5,3.2],radius:2.7},
 {id:'atmos-916',name:'9.1.6 wide room',category:'Atmos',layout:'9.1.6',room:[10,7,3.4],radius:3},
 {id:'future',name:'Hobart music studio',category:'Examples',layout:'7.1.2',detail:'ATC / Neumann demo · 7.45 × 5.45 × 2.60 m'},
 {id:'compact',name:'Compact music room',category:'Examples',layout:'5.1.4',detail:'Neumann example · 5 × 4 × 2.6 m'},
 {id:'he',name:'Dolby home reference',category:'Examples',layout:'7.1.4',detail:'Dolby reference placement · 79 dBC'},
 {id:'music',name:'Dolby music reference',category:'Examples',layout:'9.1.4',detail:'Dolby reference placement · dedicated bass management pair'},
 {id:'empty',name:'New room',category:'Examples',layout:'7.1.4',detail:'Untitled room · no equipment assigned'}
];

export function createRoomPreset(catalogue,id){
 const descriptor=ROOM_PRESETS.find(p=>p.id===id);if(!descriptor)throw Error('Unknown room preset.');
 if(id==='future')return hobartDemoProject(catalogue);
 const p=defaultProject(catalogue);
 if(descriptor.room){
  const [length,width,height]=descriptor.room;p.room={length,width,height};p.listener={x:0,y:length*.4,z:1.2};p.radius=descriptor.radius;p.layout=descriptor.layout;p.name=descriptor.name;p.preset=descriptor.layout+' starting point';p.purpose='post';p.advanced.dolbyProfile='home';p.cluster=Number(p.layout.split('.')[1])<2;relayout(p);
  for(const g of p.speakers){g.modelId=null;g.ampId=null;}
  p.advanced.placementMethod='circle';
 }else if(id==='compact'){
  p.room={length:5,width:4,height:2.6};p.listener={x:0,y:1.9,z:1.2};p.radius=1.5;p.layout='5.1.4';p.name='Compact music room';p.preset='Compact example';relayout(p);
  for(const g of p.speakers)if(g.id!=='LFE')g.modelId=catalogue.speakers.find(s=>s.name==='Neumann KH 120 II')?.id||null;p.advanced.placementMethod='circle';
 }else if(id==='he'||id==='music'){
  const music=id==='music';applyAnalysisMethod(p,'workbook');p.name=music?'Music studio':'Home entertainment studio';p.preset='Dolby reference example';p.purpose=music?'music':'post';p.advanced.dolbyProfile=music?'studio':'home';p.layout=descriptor.layout;p.monitoring=music?85:79;p.calibrationSPL=p.monitoring;p.advanced.passiveAdvanced=music;relayout(p);
  for(const g of p.speakers){g.modelId=null;g.ampId=null;}
  if(music)p.speakers.push({id:'BM',name:'Bass management subs',labels:['BM1','BM2'],enabled:true,x:-1,y:.3,z:.3,gain:0,latency:0,modelId:null,ampId:null,bridged:false});
  for(const pos of workbookPositions(p).positions)Object.assign(p.speakers.find(g=>g.id===pos.id),pos);p.radius=geometry(p.speakers.find(g=>g.id==='LR'),p).distance;
 }else{for(const g of p.speakers){g.modelId=null;g.ampId=null;}}
 p.advanced.trial={...p.room};p.advanced.roomOverride={enabled:false,...p.room,frontOffset:0};return p;
}
