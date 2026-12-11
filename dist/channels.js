// Channel identity shared by layout, analysis and both room drawings.
// Overhead ids are the top and height groups. Sub ids are LFE and bass management.
export const isSubId=id=>id==='LFE'||id==='BM';
export const isOverheadId=id=>/^LT|^LFH|^LRH/.test(id||'');
const groupId=g=>g?.groupId||g?.id;
export const isSubGroup=g=>isSubId(groupId(g));
export const isOverheadGroup=g=>isOverheadId(groupId(g));
export const channelColor=g=>isOverheadGroup(g)?'#83cbd5':isSubGroup(g)?'#b0a0d9':'#f6aa1c';
