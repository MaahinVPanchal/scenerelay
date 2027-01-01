import {mountOfficialLaser} from "./official-laser.js";
// SceneRelay's original CSS/DOM motion; no external runtime, component or shader.
export function mountGooeyNavigation(nav, linksRoot) {
  if (!nav || !linksRoot) return;
  const localLinks = Array.from(linksRoot.querySelectorAll('a[href^="#"]'));
  const boardLink = localLinks.find(a => a.getAttribute('href') === '#snapshot-board');
  if (!boardLink) return;
  const pill = document.createElement('span');
  pill.className = 'scene-nav-pill';
  pill.setAttribute('aria-hidden', 'true');
  const drops = Array.from({length:15}, (_,i) => {
    const drop = document.createElement('span');
    drop.className = 'scene-nav-drop';
    drop.setAttribute('aria-hidden', 'true');
    drop.style.setProperty('--scene-drop-index', i);
    return drop;
  });
  linksRoot.prepend(pill, ...drops);
  linksRoot.classList.add('scene-gooey-nav');
  let current = null, queued = false, timer = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function setActive(link, animate = true) {
    if (!link) return;
    const changed = link !== current;
    const origin = linksRoot.getBoundingClientRect();
    const box = link.getBoundingClientRect();
    const prev = current?.getBoundingClientRect();
    const dx = prev ? box.left - prev.left : 0;
    const dy = prev ? box.top - prev.top : 0;
    current = link;
    for (const anchor of localLinks) {
      if (anchor === link) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    }
    pill.style.width = box.width + 'px';
    pill.style.height = box.height + 'px';
    pill.style.transform = `translate(${box.left-origin.left}px,${box.top-origin.top}px)`;
    pill.dataset.ready = 'true';
    if (animate && changed && prev && !reduced.matches) {
      pill.style.setProperty('--scene-trail-direction', dx < 0 ? 1 : -1);
      pill.classList.remove('scene-nav-merge');
      // Restart only on a changed active section.
      void pill.offsetWidth;
      pill.classList.add('scene-nav-merge');
      for (let i=0;i<drops.length;i++) {
        const drop=drops[i];
        drop.style.left = (box.left-origin.left+box.width/2) + 'px';
        drop.style.top = (box.top-origin.top+box.height/2) + 'px';
        const spread=(i%2?1:-1)*(12+(i%5)*8);
        drop.style.setProperty('--scene-drop-from-x', (-dx+(i%3-1)*13)+'px');
        drop.style.setProperty('--scene-drop-from-y', (-dy+(i%5-2)*5)+'px');
        drop.style.setProperty('--scene-drop-x', (-dx*.48+Math.cos(i*2.4)*18)+'px');
        drop.style.setProperty('--scene-drop-y', (-dy*.48+spread)+'px');
        drop.style.setProperty('--scene-drop-size', (5+(i%4)*2.5)+'px');
        drop.style.setProperty('--scene-drop-color', ['#f4f4f5','#d9f2ff','#c5e6ff','#f4f4f5','#e7d9ff'][i%5]);
        drop.classList.remove('scene-nav-drop-pop');
        void drop.offsetWidth;
        drop.classList.add('scene-nav-drop-pop');
      }
    }
  }
  function fromScroll() {
    // Homepage search belongs to Board; the final selected-plan section belongs to Ask.
    const mark = nav.getBoundingClientRect().bottom + Math.min(140,window.innerHeight*.19);
    let active = boardLink;
    for (const link of localLinks) {
      const section = document.getElementById(link.hash.slice(1));
      if (section && section.getBoundingClientRect().top <= mark) active = link;
    }
    setActive(active);
    queued = false;
  }
  function scheduleScroll() {
    if (queued) return;
    queued=true;
    requestAnimationFrame(fromScroll);
  }
  for (const link of localLinks) link.addEventListener('click', () => setActive(link));
  const home=nav.querySelector('a[href="#home"]');
  home?.addEventListener('click',()=>setActive(boardLink));
  window.addEventListener('scroll',scheduleScroll,{passive:true});
  window.addEventListener('hashchange',scheduleScroll);
  window.addEventListener('resize',()=>{ clearTimeout(timer); timer=setTimeout(()=>{setActive(current||boardLink,false);scheduleScroll()},50) });
  if (typeof ResizeObserver==='function') new ResizeObserver(()=>setActive(current||boardLink,false)).observe(linksRoot);
  // The current layout flag takes effect after the module loads; wait for the painted layout.
  requestAnimationFrame(()=>{setActive(boardLink,false);fromScroll();linksRoot.dataset.gooeyReady='true'});
}

export function mountEmberFlow(board) {
  if (!board) return;
  const field = document.createElement('div');
  field.className = 'scene-ember-field';
  field.setAttribute('aria-hidden', 'true');
  const beam=document.createElement('span'), fog=document.createElement('span'), flare=document.createElement('span'), dust=document.createElement('span'), surface=document.createElement('span');
  beam.className='scene-ember-beam';fog.className='scene-ember-fog';flare.className='scene-ember-flare';dust.className='scene-ember-dust';surface.className='scene-ember-surface';
  const track=document.createElement("span"); track.className="scene-ember-pulse-track"; for(let i=0;i<3;i++){const pulse=document.createElement("span");pulse.className="scene-ember-pulse";track.append(pulse);}
  field.append(fog,dust,beam,track,flare,surface);board.prepend(field);mountOfficialLaser(field,surface);
  let visible = false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const refresh=()=>{field.dataset.playing=String(visible && !document.hidden && !reduced.matches)};
  if (typeof IntersectionObserver==='function') {
    new IntersectionObserver(entries=>{visible=entries.some(x=>x.isIntersecting);refresh()},{threshold:0}).observe(field);
  } else { visible=true; }
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  refresh();
}
