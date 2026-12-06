// Undo stores complete project states, including A/B slots. Draft text uses native undo.
export class ProjectHistory {
 constructor(limit=50,budget=16e6){this.limit=limit;this.budget=budget;this.past=[];this.future=[];}
 get canUndo(){return this.past.length>0;}
 get canRedo(){return this.future.length>0;}
 trim(){let size=this.past.reduce((n,s)=>n+s.length,0);while(this.past.length>1&&(this.past.length>this.limit||size>this.budget))size-=this.past.shift().length;}
 record(before,after){const a=JSON.stringify(before),b=JSON.stringify(after);if(a===b)return false;this.past.push(a);this.future=[];this.trim();return true;}
 undo(current){if(!this.canUndo)return null;this.future.push(JSON.stringify(current));return JSON.parse(this.past.pop());}
 redo(current){if(!this.canRedo)return null;this.past.push(JSON.stringify(current));this.trim();return JSON.parse(this.future.pop());}
}
export function historyShortcut(e){if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing)return null;const k=e.key.toLowerCase();return k==='z'?(e.shiftKey?'redo':'undo'):k==='y'&&!e.shiftKey?'redo':null;}
export function nativeUndoTarget(el){return !!el?.closest?.('input,textarea,[contenteditable=""],[contenteditable="true"],[role="textbox"]');}
