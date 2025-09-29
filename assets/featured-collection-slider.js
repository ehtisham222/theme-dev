// Minimal Swiper with native mobile feel and working desktop touch
function initializeSwiper() {
  if (typeof Swiper === 'undefined' || !document.querySelector('.swiper')) return false;
  
  const swiperContainer = document.querySelector('.swiper');
  if (swiperContainer.swiper) return true;

  const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  try {
    const swiper = new Swiper('.swiper', {
      slidesPerView: 4,
      slidesPerGroup: 2,
      spaceBetween: 2,
      speed: isMobile ? 400 : 300,
      
      touchRatio: isMobile ? 1.5 : 2,
      resistanceRatio: isMobile ? 0.25 : 0.5,
      
      freeMode: {
        enabled: true,
        momentum: true,
        momentumRatio: isMobile ? 1.0 : 0.8,
        momentumBounce: isMobile,
        momentumBounceRatio: 0.5,
      },
      
      mousewheel: {
        enabled: true,
        forceToAxis: true,
        sensitivity: 0.5,
      },
      
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
      
      breakpoints: {
        320: { slidesPerView: 1.5, touchRatio: isMobile ? 1.3 : 2.5 },
        640: { slidesPerView: 2.5, touchRatio: isMobile ? 1.4 : 2.2 },
        768: { slidesPerView: 3.5, touchRatio: isMobile ? 1.5 : 2 },
        1024: { slidesPerView: 4.1 },
      },
      
      on: {
        touchEnd() {
          if (isMobile) {
            const progress = this.progress;
            if (progress >= 0.98) {
              // Stay at the end, don't bounce back
              setTimeout(() => this.setTranslate(this.maxTranslate()), 50);
            } else if (progress <= 0.02) {
              // Stay at the beginning  
              setTimeout(() => this.setTranslate(0), 50);
            }
          }
        }
      }
    });

    // Minimal CSS
    if (!document.getElementById('swiper-css')) {
      const style = document.createElement('style');
      style.id = 'swiper-css';
      style.textContent = `
        .swiper{touch-action:pan-x pan-y;user-select:none;-webkit-touch-callout:none}
        .swiper-slide{will-change:transform;backface-visibility:hidden;transform:translateZ(0)}
        @media (hover:hover){.swiper{transition:transform 0.2s ease}}
        @media (hover:none){.swiper{transition:none!important}}
      `;
      document.head.appendChild(style);
    }

    return true;
  } catch (error) {
    console.error('Swiper error:', error);
    return false;
  }
}

// Simple init
function init(attempt = 0) {
  if (initializeSwiper() || attempt > 5) return;
  setTimeout(() => init(attempt + 1), 300);
}

const initAndRemovePreload = () => {
  init();
  const preload = document.querySelector('.slider-component-desktop');
  if (preload) preload.classList.remove('preload');
};

document.readyState === 'loading' 
  ? document.addEventListener('DOMContentLoaded', initAndRemovePreload)
  : initAndRemovePreload();

window.addEventListener('load', initAndRemovePreload);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        setTimeout(initAndRemovePreload, 100);
        observer.unobserve(entry.target);
      }
    });
  });
  const section = document.querySelector('[data-id]');
  if (section) observer.observe(section);
}