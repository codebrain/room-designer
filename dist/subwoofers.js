const copy=v=>JSON.parse(JSON.stringify(v));
export const isSubGroup=g=>['LFE','BM'].includes(g?.groupId||g?.id);
export function speakerPosition(g,id){const i=g.labels.indexOf(id);if(g.independentPositions?.[id])return {...g.independentPositions[id]};return {x:i===1&&g.labels.length===2&&(g.id==='LFE'?g.mirrorPair===true:g.id==='BM'?g.mirrorPair!==false:true)?-g.x:g.x,y:g.y,z:g.z};}
export const subSettings=(g,id)=>({gainDb:0,delayMs:0,polarity:1,lowpass:120,enabled:true,...g.subSettings?.[id]});
export const subArrangement=g=>g.independentPositions?'independent':g.labels.length===2&&(g.id==='BM'?g.mirrorPair!==false:g.mirrorPair===true)?'mirrored':'shared';
export function setSubArrangement(g,mode){
 if(!isSubGroup(g)||!['independent','mirrored','shared'].includes(mode)||mode==='mirrored'&&g.labels.length!==2)throw Error('Invalid subwoofer arrangement.');
 const positions=Object.fromEntries(g.labels.map(id=>[id,speakerPosition(g,id)]));
 if(mode==='independent'){g.independentPositions=positions;g.mirrorPair=false;}
 else{Object.assign(g,positions[g.labels[0]]);delete g.independentPositions;g.mirrorPair=mode==='mirrored';if(g.mirrorPair)g.x=-Math.abs(g.x);}
}
export function setSubCount(g,count,room){
 if(g.id!=='LFE'||!Number.isInteger(count)||count<1||count>6)throw Error('Use one to six LFE units.');
 const previous=g.labels.map(id=>({position:speakerPosition(g,id),settings:subSettings(g,id)})),independent=!!g.independentPositions;
 g.labels=count===1?['LFE']:Array.from({length:count},(_,i)=>'LFE'+(i+1));g.subSettings={};if(count!==2)g.mirrorPair=false;
 if(independent)g.independentPositions={};
 g.labels.forEach((id,i)=>{g.subSettings[id]=copy(previous[i]?.settings||subSettings({},id));if(independent)g.independentPositions[id]=copy(previous[i]?.position||{x:Math.max(-room.width/2+.1,Math.min(room.width/2-.1,count===1?0:(i/(count-1)-.5)*(room.width-.6))),y:g.y,z:g.z});});
}
