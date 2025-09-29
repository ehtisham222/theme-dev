/**
 * Combined Cart Upsell Slider & Optimized Variant Switcher
 * File: assets/cart-upsell-list.js
 * Fixed to work after product toggle AND cart icon clicks
 */
(function() {
  'use strict';
  
  if (window.CartUpsellCombinedLoaded) return;
  window.CartUpsellCombinedLoaded = true;

  let sliderInstances = new Map();

  // SLIDER FUNCTIONALITY (optimized)
  function initSlider(carousel) {
    if (sliderInstances.has(carousel)) {
      sliderInstances.get(carousel).destroy();
      sliderInstances.delete(carousel);
    }

    const wrapper = carousel.closest('.cart-upsell-carousel-wrapper');
    const [prevBtn, nextBtn] = [wrapper?.querySelector('.prev-next-button--prev'), wrapper?.querySelector('.prev-next-button--next')];
    
    if (!prevBtn || !nextBtn) return;
    
    const slides = carousel.querySelectorAll('.upsell_product');
    if (slides.length <= 1) {
      prevBtn.style.display = nextBtn.style.display = 'none';
      return;
    }

    let currentIndex = 0;
    const slideWidth = slides[0].offsetWidth + 10;
    const maxIndex = Math.max(0, slides.length - Math.floor(carousel.offsetWidth / slideWidth));
    
    const updateButtons = () => {
      const scrollLeft = carousel.scrollLeft;
      const maxScroll = carousel.scrollWidth - carousel.clientWidth;
      
      prevBtn.disabled = scrollLeft <= 0;
      nextBtn.disabled = scrollLeft >= maxScroll - 1;
      prevBtn.style.display = nextBtn.style.display = '';
    };

    const scrollToSlide = (index) => {
      carousel.scrollTo({ left: index * slideWidth, behavior: 'smooth' });
      currentIndex = index;
      setTimeout(updateButtons, 300);
    };

    const handlePrevClick = (e) => {
      e.preventDefault();
      if (currentIndex > 0) scrollToSlide(currentIndex - 1);
    };

    const handleNextClick = (e) => {
      e.preventDefault();
      if (currentIndex < maxIndex) scrollToSlide(currentIndex + 1);
    };

    const handleScroll = () => {
      currentIndex = Math.max(0, Math.min(Math.round(carousel.scrollLeft / slideWidth), maxIndex));
      updateButtons();
    };

    prevBtn.addEventListener('click', handlePrevClick);
    nextBtn.addEventListener('click', handleNextClick);
    carousel.addEventListener('scroll', handleScroll);

    sliderInstances.set(carousel, {
      destroy() {
        prevBtn.removeEventListener('click', handlePrevClick);
        nextBtn.removeEventListener('click', handleNextClick);
        carousel.removeEventListener('scroll', handleScroll);
      }
    });

    updateButtons();
  }

  // VARIANT SWITCHER (optimized)
  function handleVariantChange(event) {
    const swatch = event.target;
    const card = swatch.closest('[data-upsell-card]');
    if (!card) return;
    
    const productId = card.dataset.productId;
    const variantInput = card.querySelector('[data-upsell-variant-id]');
    const mediaCarousel = card.querySelector('[data-media-carousel]');
    const variantId = swatch.dataset.variantId;
    
    if (!variantInput || !mediaCarousel || !productId || !variantId) return;
    
    const variantMediaMap = getVariantMediaMap(productId);
    const variantData = variantMediaMap?.[variantId];
    
    if (!variantData) return;
    
    variantInput.value = variantId;
    variantInput.disabled = variantData.available === false;
    
    if (variantData.mediaId) {
      switchActiveImage(mediaCarousel, variantData.mediaId);
    }
  }
  
  function getVariantMediaMap(productId) {
    const scriptTag = document.querySelector(`[data-variant-media-map-${productId}]`);
    if (!scriptTag) return null;
    
    try {
      return JSON.parse(scriptTag.textContent);
    } catch (e) {
      console.warn('Failed to parse variant media map:', e);
      return null;
    }
  }
  
  function switchActiveImage(mediaCarousel, newMediaId) {
    if (!mediaCarousel || !newMediaId) return;
    
    const currentActive = mediaCarousel.querySelector('.upsell-card__image--active');
    if (currentActive) {
      currentActive.classList.remove('upsell-card__image--active');
      currentActive.style.display = 'none';
    }
    
    const newActive = mediaCarousel.querySelector(`[data-media-id="${newMediaId}"]`);
    if (newActive && !newActive.hasAttribute('hidden')) {
      newActive.classList.add('upsell-card__image--active');
      newActive.style.display = 'block';
    }
  }

  // INITIALIZATION
  function init() {
    const carousels = document.querySelectorAll('scroll-carousel#carousel');
    carousels.forEach(carousel => setTimeout(() => initSlider(carousel), 50));
    
    if (!window.variantSwitcherInitialized) {
      document.addEventListener('change', function(event) {
        if (event.target.matches('.product-card-color-swatch')) {
          handleVariantChange(event);
        }
      });
      window.variantSwitcherInitialized = true;
    }
  }

  function cleanup() {
    sliderInstances.forEach(instance => instance.destroy());
    sliderInstances.clear();
  }

  let initTimeout;
  const debouncedInit = () => {
    clearTimeout(initTimeout);
    initTimeout = setTimeout(() => {
      cleanup();
      init();
    }, 150);
  };

  // FIX: Check if cart drawer is visible and reinitialize
  const checkCartDrawerAndInit = () => {
    const cartDrawer = document.querySelector('#cart-drawer, .cart-drawer, [data-cart-drawer]');
    if (cartDrawer) {
      const isVisible = cartDrawer.classList.contains('active') || 
                       cartDrawer.classList.contains('open') || 
                       cartDrawer.style.display !== 'none' ||
                       getComputedStyle(cartDrawer).display !== 'none';
      
      if (isVisible) {
        // Wait for content to load then initialize
        setTimeout(debouncedInit, 200);
      }
    }
  };

  // Initialize when ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  
  // Handle cart updates
  document.addEventListener('cart:updated', debouncedInit);
  document.addEventListener('cart:refresh', debouncedInit);
  document.addEventListener('scripts:reloaded', debouncedInit);

  // FIX: Listen for cart drawer opens (cart icon clicks)
  document.addEventListener('click', function(event) {
    // Check if clicked element or its parent is a cart trigger
    const cartTrigger = event.target.closest('[href="/cart"], [data-cart-trigger], .cart-link, .header__icon--cart, [onclick*="cart"]');
    if (cartTrigger) {
      setTimeout(checkCartDrawerAndInit, 100);
    }
  });

  // FIX: Listen for drawer state changes
  const cartStateObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.type === 'attributes' && 
          (mutation.attributeName === 'class' || mutation.attributeName === 'style')) {
        const target = mutation.target;
        if (target.matches('#cart-drawer, .cart-drawer, [data-cart-drawer]')) {
          checkCartDrawerAndInit();
        }
      }
    });
  });

  // Observe cart drawer for visibility changes
  const cartDrawer = document.querySelector('#cart-drawer, .cart-drawer, [data-cart-drawer]');
  if (cartDrawer) {
    cartStateObserver.observe(cartDrawer, {
      attributes: true,
      attributeFilter: ['class', 'style']
    });

    // Also observe for content changes
    const contentObserver = new MutationObserver(function(mutations) {
      const shouldReinit = mutations.some(mutation => 
        mutation.type === 'childList' && 
        Array.from(mutation.addedNodes).some(node => 
          node.nodeType === 1 && 
          (node.classList?.contains('cart-recommendations-container') ||
           node.querySelector?.('scroll-carousel#carousel'))
        )
      );
      
      if (shouldReinit) debouncedInit();
    });

    contentObserver.observe(cartDrawer, {
      childList: true,
      subtree: true
    });
  }

  window.cleanupUpsellSliders = cleanup;
})();