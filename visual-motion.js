// SceneRelay's original CSS/DOM motion; no external runtime, component or shader.
export function mountGooeyNavigation(nav, linksRoot) {
  if (!nav || !linksRoot) return;
  const localLinks = Array.from(linksRoot.querySelectorAll('a[href^="#"]'));
  const boardLink = localLinks.find(a => a.getAttribute('href') === '#snapshot-board');
  if (!boardLink) return;
  const pill = document.createElement('span');
  pill.className = 'scene-nav-pill';
  pill.setAttribute('aria-hidden', 'true');
  const drops = Array.from({length:3}, (_,i) => {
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
        drop.style.setProperty('--scene-drop-x', (dx < 0 ? 1 : -1)*(18+i*9)+'px');
        drop.style.setProperty('--scene-drop-y', (i%2 ? 1 : -1)*(8+i*5)+'px');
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
  const beam=document.createElement('span'), fog=document.createElement('span');
  beam.className='scene-ember-beam';fog.className='scene-ember-fog';
  field.append(beam,fog);board.prepend(field);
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
