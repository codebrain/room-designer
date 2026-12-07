// Interface state is separate from project data and engineering Undo history.
export const UI_ICONS={
 github:'M9 19c-4.3 1.4-4.3-2.5-6-3 M15 22v-3.9c0-1.1-.4-1.9-1-2.4 3.3-.4 6.7-1.6 6.7-7.3 0-1.6-.6-2.9-1.5-3.9.2-.4.7-1.8-.1-3.8 0 0-1.2-.4-4 1.5a13.6 13.6 0 0 0-7.2 0c-2.8-1.9-4-1.5-4-1.5-.8 2-.3 3.4-.1 3.8-.9 1-1.5 2.3-1.5 3.9 0 5.7 3.4 6.9 6.7 7.3-.6.5-1 1.3-1 2.4V22',
 folder:'M3 7V5h6l2 2h10v13H3z',
 more:'M5 12h.01 M12 12h.01 M19 12h.01',
 down:'m7 10 5 5 5-5',
 redo:'M20 10H11a7 7 0 0 0-7 7 M20 10l-5-5 M20 10l-5 5',
 expand:'M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6',
 fit:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M8 8h8v8H8z',
 sliders:'M4 7h16 M4 17h16 M8 4v6 M16 14v6',
 image:'M3 4h18v16H3z M3 16l6-6 5 5 3-3 4 4 M16 8h.01',
 back:'m14 6-6 6 6 6',forward:'m10 6 6 6-6 6',
};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uiIcon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${UI_ICONS[name]||UI_ICONS.more}"/></svg>`;
export function createInterfaceState(){return {roomPanel:'room',equipmentPage:'schedule',comparePage:'measurements',delayDetails:false,disclosures:{}};}
export function disclosure(id,label,content,ui,{open=false,className=''}={}){return `<details class="ui-disclosure ${className}" data-ui-disclosure="${id}" ${(ui?.disclosures?.[id]??open)?'open':''}><summary>${label}</summary><div class="disclosure-body">${content}</div></details>`;}
export function actionMenu(id,label,items,{symbol='more',text=false}={}){
 return `<details class="action-menu" data-menu="${id}"><summary class="${text?'menu-trigger':'icon-btn'}" aria-label="${esc(label)}" title="${esc(label)}">${uiIcon(symbol)}${text?`<span>${esc(label)}</span>${uiIcon('down')}`:''}</summary><div class="menu-panel" role="group" aria-label="${esc(label)} actions">${items.map(item=>item.separator?'<hr>':item.href?`<a href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${item.symbol?uiIcon(item.symbol):''}<span>${esc(item.label)}</span></a>`:`<button type="button" ${item.attrs||''} ${item.disabled?'disabled':''}>${item.symbol?uiIcon(item.symbol):''}<span>${esc(item.label)}</span>${item.shortcut?`<kbd>${esc(item.shortcut)}</kbd>`:''}</button>`).join('')}</div></details>`;
}
export function localTabs(id,items,active,attribute){return `<div class="ui-tabs" role="tablist" aria-label="${esc(id.replaceAll('-',' '))}">${items.map(([value,label,badge])=>`<button type="button" role="tab" id="${id}-tab-${value}" aria-controls="${id}-panel-${value}" aria-selected="${active===value}" tabindex="${active===value?'0':'-1'}" ${attribute}="${value}">${esc(label)}${badge!==undefined?`<span class="tab-count">${badge}</span>`:''}</button>`).join('')}</div>`;}
export function localPanel(id,value,active,content){return `<section role="tabpanel" id="${id}-panel-${value}" aria-labelledby="${id}-tab-${value}" ${value===active?'':'hidden'}>${content}</section>`;}
export function rememberDisclosure(e,ui){const el=e.target;if(el.isConnected&&el.dataset?.uiDisclosure)ui.disclosures[el.dataset.uiDisclosure]=el.open;}
export function dismissMenus(e){for(const menu of document.querySelectorAll('.action-menu[open]')){if(!menu.contains(e.target)||e.target.closest('button,a'))menu.open=false;}}
export function interfaceKey(e){
 if(e.target.closest?.('dialog'))return false;
 if(e.key==='Escape'){const menu=[...document.querySelectorAll('.action-menu[open]')].at(-1);if(menu){e.preventDefault();e.stopPropagation();menu.open=false;menu.querySelector('summary').focus();return true;}}
 const tab=e.target.closest?.('[role="tab"]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return false;
 const buttons=[...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')],index=buttons.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
 e.preventDefault();const id=buttons[next].id;buttons[next].click();document.getElementById(id)?.focus();return true;
}
export function organizeEquipment(root,ui){
 const mapping={'Equipment schedule':'schedule','Headroom at the listener':'performance','Design feedback':'performance','Your equipment catalogue':'catalogue','Dolby speaker-angle review':'angles','Equipment quantities & amplifier channels':'inventory'};
 root.querySelector('.page-intro')?.insertAdjacentHTML('afterend',localTabs('equipment',[['schedule','Schedule'],['performance','Headroom & checks'],['angles','Speaker angles'],['inventory','Quantities'],['catalogue','Custom catalogue']],ui.equipmentPage,'data-equipment-page'));
 const sections={};for(const page of new Set(Object.values(mapping))){const section=document.createElement('section');section.id='equipment-panel-'+page;section.setAttribute('role','tabpanel');section.setAttribute('aria-labelledby','equipment-tab-'+page);section.hidden=page!==ui.equipmentPage;sections[page]=section;}
 for(const h of root.querySelectorAll('h2'))if(mapping[h.textContent]){const panel=h.closest('.panel');panel.hidden=false;sections[mapping[h.textContent]].append(panel);}
 for(const grid of root.querySelectorAll('.grid2'))if(!grid.children.length)grid.remove();
 for(const section of Object.values(sections))root.append(section);
}
