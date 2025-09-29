// Slider Functionality
function initializeSliders() {
  const sliders = document.querySelectorAll('.product-features-slider--active [data-slider]');
  
  sliders.forEach(slider => {
    // Skip if already initialized
    if (slider.hasAttribute('data-slider-initialized')) return;
    slider.setAttribute('data-slider-initialized', 'true');
    
    const container = slider.querySelector('[data-slider-container]');
    const track = slider.querySelector('[data-slider-track]');
    const prevBtn = slider.querySelector('[data-slider-prev]');
    const nextBtn = slider.querySelector('[data-slider-next]');
    const items = track?.querySelectorAll('.slider-item');
    
    if (!container || !track || !prevBtn || !nextBtn || !items || items.length === 0) return;
    
    let currentScroll = 0;
    
    function getScrollAmount() {
      return container.offsetWidth * 0.5; // 70% for 3.5 effect
    }
    
    function getMaxScroll() {
      return Math.max(0, track.scrollWidth - container.offsetWidth);
    }
    
    function updateButtons() {
      const maxScroll = getMaxScroll();
      prevBtn.style.opacity = currentScroll <= 0 ? '0.5' : '1';
      nextBtn.style.opacity = currentScroll >= maxScroll ? '0.5' : '1';
      prevBtn.disabled = currentScroll <= 0;
      nextBtn.disabled = currentScroll >= maxScroll;
    }
    
    function scrollTo(position) {
      const maxScroll = getMaxScroll();
      currentScroll = Math.max(0, Math.min(position, maxScroll));
      container.scrollTo({
        left: currentScroll,
        behavior: 'smooth'
      });
      updateButtons();
    }
    
    // Button click handlers
    prevBtn.addEventListener('click', () => {
      scrollTo(currentScroll - getScrollAmount());
    });
    
    nextBtn.addEventListener('click', () => {
      scrollTo(currentScroll + getScrollAmount());
    });
    
    // Handle manual scroll
    container.addEventListener('scroll', () => {
      currentScroll = container.scrollLeft;
      updateButtons();
    });
    
    // Initial button state (with delay for proper sizing)
    setTimeout(updateButtons, 100);
    
    // Handle resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        const maxScroll = getMaxScroll();
        if (maxScroll > 0) {
          currentScroll = Math.min(currentScroll, maxScroll);
        }
        updateButtons();
      }, 250);
    });
  });
}

// Clean up old initializations when sections change
function cleanupSliders() {
  document.querySelectorAll('[data-slider]').forEach(slider => {
    slider.removeAttribute('data-slider-initialized');
  });
}

// Initialize sliders on page load
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(initializeSliders, 100);
});

// Listen for section updates and reinitialize sliders
window.addEventListener('sectionsUpdated', () => {
  cleanupSliders();
  setTimeout(initializeSliders, 100);
});