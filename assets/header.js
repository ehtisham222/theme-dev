(function() {
  'use strict';
  
  function initHeaderScrollEffect() {
    const header = document.querySelector('.header');
    const headerWrapper = document.querySelector('.header-wrapper');
    
    if (!header) return;

    let ticking = false;
    const scrollOffset = 50;
    const topOffset = 0; 

    function handleScroll() {
      if (!ticking) {
        requestAnimationFrame(() => {
          const scrollY = window.scrollY || window.pageYOffset;
          
          if (scrollY > scrollOffset && !header.classList.contains('is-solid')) {
            header.classList.add('is-solid');
            if (headerWrapper) headerWrapper.classList.add('is-solid');
          }
          else if (scrollY <= topOffset && header.classList.contains('is-solid')) {
            header.classList.remove('is-solid');
            if (headerWrapper) headerWrapper.classList.remove('is-solid');
          }
          
          ticking = false;
        });
        ticking = true;
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeaderScrollEffect);
  } else {
    initHeaderScrollEffect();
  }
})();