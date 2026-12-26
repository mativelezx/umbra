declare global {
  interface Window { umbraReload?: () => void }
}

/** Written into the page itself, so it is there even when nothing else arrives.
 * If the connection drops for a second the page can come without its styles:
 * a blank gap, a huge drawing and the form squeezed below. This asks for the
 * missing file again and covers the page until it is here. If the file no longer
 * exists, or the page never starts, it loads the page again, three times at most.
 * The first styles fail before this runs, so it also looks at the ones already there:
 * a browser keeps a lost one as a sheet that cannot be read. */
export const RECOVER = `(function(w,d){
var key='umbra:reloads',tries={},missing=0,cover=null;
function count(n){try{n===undefined||sessionStorage.setItem(key,n);return +sessionStorage.getItem(key)||0}catch(e){return 9}}
w.umbraReload=function(){if(count()>2)return;fetch(location.href,{method:'HEAD',cache:'no-store'}).then(function(r){if(r.ok&&count()<3){count(count()+1);location.reload()}},function(){})};
function again(link){
if(link.hasAttribute('data-lost'))return;link.setAttribute('data-lost','');
var from=link.getAttribute('data-from')||link.href,n=tries[from]=(tries[from]||0)+1;
if(n===1)missing++;
if(!cover){cover=d.createElement('style');cover.textContent='body{visibility:hidden!important}html::before{content:"Cargando Umbra";position:fixed;inset:0;display:grid;place-content:center;background:#f7f7f4;color:#242424;font:500 20px system-ui,sans-serif}';d.head.appendChild(cover)}
if(n%5===0)w.umbraReload();
setTimeout(function(){var next=d.createElement('link');next.rel='stylesheet';next.setAttribute('data-from',from);next.href=from+(from.indexOf('?')<0?'?':'&')+'again='+n;next.onload=function(){if(!--missing&&cover){cover.remove();cover=null}};link.after(next)},Math.min(250*n,3000));
}
d.addEventListener('error',function(e){var t=e.target;if(t&&t.rel==='stylesheet')again(t)},true);
function lost(link){try{return !link.sheet||!link.sheet.cssRules.length}catch(e){return true}}
d.querySelectorAll('link[rel=stylesheet]').forEach(function(l){if(lost(l))again(l)});
w.addEventListener('load',function(){setTimeout(function(){if(!d.documentElement.dataset.ready)w.umbraReload();else if(!missing)count(0)},4000)});
})(window,document)`;

/** A piece of the page that did not arrive, not a fault in the page. */
export function reloadIfPieceIsMissing(error: Error) {
  if (/ChunkLoadError|Loading (?:CSS )?chunk/i.test(`${error.name} ${error.message}`)) window.umbraReload?.();
}
