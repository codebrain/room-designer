// Keep older published /dist/ documentation links useful without duplicating the app.
export function pageRedirectTarget(relative,current){const target=new URL(relative,current),source=new URL(current);target.search=source.search;target.hash=source.hash;return target.href;}
if(typeof document!=='undefined'){
 const link=document.querySelector('[data-page-destination]');if(link)location.replace(pageRedirectTarget(link.getAttribute('href'),location.href));
}
