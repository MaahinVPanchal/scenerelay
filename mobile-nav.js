/* A progressively enhanced, touch-accessible compact navigation. Desktop uses existing GooeyNav. */
const nav=document.querySelector('.board-nav'),toggle=nav?.querySelector('.mobile-menu-toggle'),links=nav?.querySelector('#workspace-nav-links');
if(nav&&toggle&&links){
 const small=matchMedia('(max-width: 900px)');
 const show=(open,{focus=false}={})=>{
  nav.dataset.mobileMenuOpen=String(open&&small.matches);
  toggle.setAttribute('aria-expanded',String(open&&small.matches));
  if(focus)toggle.focus();
 };
 nav.dataset.mobileMenuReady='true';show(false);
 toggle.addEventListener('click',()=>show(toggle.getAttribute('aria-expanded')!=='true'));
 links.addEventListener('click',e=>{if(e.target.closest('a'))show(false)});
 nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){e.preventDefault();show(false,{focus:true})}});
 document.addEventListener('click',e=>{if(!nav.contains(e.target)&&toggle.getAttribute('aria-expanded')==='true')show(false)});
 small.addEventListener('change',()=>show(false));
}