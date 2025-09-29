/**
 * PhotoSwipe Gallery Handler
 * Clean optimized version with mobile zoom button functionality
 */

class PhotoSwipeGallery {
  constructor(sectionId) {
    this.sectionId = sectionId;
    this.gallerySelector = `#MediaGallery-${sectionId}`;
    this.itemSelector = '.product__media-item[data-pswp-src]';
    this.zoomButtonSelector = '.product-gallery__zoom-button';
    this.isInitialized = false;
    this.clickHandlersAttached = false;
    this.clickHandler = null;
    this.zoomButtonHandler = null;
    
    // Bind methods
    this.handleImageClick = this.handleImageClick.bind(this);
    this.handleZoomButtonClick = this.handleZoomButtonClick.bind(this);
    this.handleVariantChange = this.handleVariantChange.bind(this);
    this.handleFormChange = this.handleFormChange.bind(this);
    
    this.init();
  }

  init() {
    if (typeof PhotoSwipe === 'undefined' || typeof PhotoSwipeLightbox === 'undefined') {
      console.error('PhotoSwipe libraries not loaded properly');
      return;
    }

    this.attachEventListeners();
    this.attachClickHandlers();
    this.attachZoomButtonHandler();
    this.isInitialized = true;
    
    console.log('PhotoSwipe Gallery initialized for section:', this.sectionId);
  }

  // Check if device is mobile (screen width)
  isMobile() {
    return window.innerWidth < 990; // Matches your theme's mobile breakpoint
  }

  registerLightboxUi(pswpInstance) {
    // Close button
    pswpInstance.ui.registerElement({
      name: "close-button",
      className: "circle-button circle-button--xl hover:animate-icon-block",
      ariaLabel: "Close",
      order: 2,
      isButton: true,
      html: `
        <svg aria-hidden="true" focusable="false" fill="none" width="16" class="icon" viewBox="0 0 16 16">
          <path d="m1 1 14 14M1 15 15 1" stroke="currentColor" stroke-width="1"/>
        </svg>
      `,
      onClick: () => pswpInstance.close()
    });

    // Previous and Next buttons (only if more than 1 image)
    if (pswpInstance.options.dataSource.length > 1) {
      // Previous button
      pswpInstance.ui.registerElement({
        name: "previous-button",
        className: "circle-button hover:animate-icon-inline",
        ariaLabel: "Previous",
        order: 1,
        isButton: true,
        html: `
          <svg aria-hidden="true" focusable="false" fill="none" width="16" class="icon icon--direction-aware" viewBox="0 0 16 18">
            <path d="M11 1 3 9l8 8" stroke="currentColor" stroke-linecap="square"/>
          </svg>
        `,
        onClick: () => pswpInstance.prev()
      });

      // Next button
      pswpInstance.ui.registerElement({
        name: "next-button",
        className: "circle-button hover:animate-icon-inline",
        ariaLabel: "Next",
        order: 3,
        isButton: true,
        html: `
          <svg aria-hidden="true" focusable="false" fill="none" width="16" class="icon icon--direction-aware" viewBox="0 0 16 18">
            <path d="m5 17 8-8-8-8" stroke="currentColor" stroke-linecap="square"/>
          </svg>
        `,
        onClick: () => pswpInstance.next()
      });
    }
  }

  getCurrentActiveIndex() {
    const items = document.querySelectorAll(`${this.gallerySelector} ${this.itemSelector}`);
    const visibleItems = Array.from(items).filter(item => !item.hidden && !item.hasAttribute('hidden'));
    
    if (visibleItems.length === 0) return 0;
    
    // Find which item is most visible in viewport
    let mostVisibleIndex = 0;
    let maxVisibleArea = 0;
    
    visibleItems.forEach((item, index) => {
      const rect = item.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
      const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
      const visibleArea = visibleWidth * visibleHeight;
      
      if (visibleArea > maxVisibleArea) {
        maxVisibleArea = visibleArea;
        mostVisibleIndex = index;
      }
    });
    
    console.log('Detected current slide index:', mostVisibleIndex);
    return mostVisibleIndex;
  }

  openPhotoSwipe(index = null) {
    const items = document.querySelectorAll(`${this.gallerySelector} ${this.itemSelector}`);
    const galleryItems = [];
    const visibleItems = [];
    
    // Build arrays of visible items and their data
    items.forEach((item, originalIndex) => {
      if (!item.hidden && !item.hasAttribute('hidden')) {
        const thumbImg = item.querySelector('img');
        galleryItems.push({
          src: item.dataset.pswpSrc,
          width: parseInt(item.dataset.pswpWidth) || 1200,
          height: parseInt(item.dataset.pswpHeight) || 1200,
          alt: thumbImg?.alt || '',
          msrc: thumbImg?.src || item.dataset.pswpSrc,
          originalIndex: originalIndex
        });
        visibleItems.push(item);
      }
    });
    
    if (galleryItems.length === 0) {
      console.warn('No PhotoSwipe items found');
      return;
    }
    
    // Determine start index
    let startIndex = 0;
    
    if (index !== null) {
      // Use provided index
      startIndex = Math.max(0, Math.min(index, galleryItems.length - 1));
    } else {
      // Get current active image index
      startIndex = this.getCurrentActiveIndex();
      console.log('Current active index detected:', startIndex);
    }
    
    // Ensure index is within bounds
    startIndex = Math.max(0, Math.min(startIndex, galleryItems.length - 1));
    
    const pswp = new PhotoSwipe({
      dataSource: galleryItems,
      index: startIndex,
      showHideAnimationType: 'zoom',
      showAnimationDuration: 333,
      hideAnimationDuration: 333,
      bgOpacity: 0.9,
      easing: 'cubic-bezier(.4,0,.22,1)',
      
      // Focus management settings to prevent infinite loops
      trapFocus: false,
      returnFocus: false,
      
      // Function to get thumbnail bounds for zoom animation
      getThumbBoundsFn: (index) => {
        const thumbnail = visibleItems[index];
        if (!thumbnail) return null;
        
        const thumbImg = thumbnail.querySelector('img');
        if (!thumbImg) return null;
        
        const rect = thumbImg.getBoundingClientRect();
        const pageYScroll = window.pageYOffset || document.documentElement.scrollTop;
        const pageXScroll = window.pageXOffset || document.documentElement.scrollLeft;
        
        return {
          x: rect.left + pageXScroll,
          y: rect.top + pageYScroll,
          w: rect.width
        };
      },
      
      // Hide default UI elements
      closeTitle: '',
      nextTitle: '',
      prevTitle: '',
      zoomTitle: '',
      arrowPrevTitle: '',
      arrowNextTitle: '',
      closeEl: false,
      captionEl: false,
      fullscreenEl: false,
      zoomEl: false,
      shareEl: false,
      counterEl: false,
      arrowEl: false,
      preloaderEl: true
    });
    
    // Register custom UI elements
    pswp.on('uiRegister', () => {
      this.registerLightboxUi(pswp);
    });
    
    // Debug logging
    pswp.on('change', () => {
      console.log('PhotoSwipe slide changed to:', pswp.currIndex);
    });
    
    console.log('Opening PhotoSwipe at index:', startIndex, 'of', galleryItems.length, 'items');
    pswp.init();
    return pswp;
  }

  handleImageClick(e) {
    // On mobile, prevent image clicks from opening lightbox
    if (this.isMobile()) {
      return; // Do nothing - only zoom button should work on mobile
    }
    
    // On desktop, allow image clicks to open lightbox
    e.preventDefault();
    e.stopPropagation();
    
    const clickedItem = e.currentTarget;
    const items = document.querySelectorAll(`${this.gallerySelector} ${this.itemSelector}`);
    const visibleItems = Array.from(items).filter(item => !item.hidden && !item.hasAttribute('hidden'));
    const index = visibleItems.indexOf(clickedItem);
    
    if (index >= 0) {
      this.openPhotoSwipe(index);
    }
  }

  handleZoomButtonClick(e) {
    e.preventDefault();
    e.stopPropagation();
    
    // Zoom button should work on both mobile and desktop, but primarily for mobile
    this.openPhotoSwipe(); // Will open with current active image
  }

  attachClickHandlers() {
    const gallery = document.querySelector(this.gallerySelector);
    if (!gallery) return;

    // Clean up existing listeners
    if (this.clickHandlersAttached) {
      gallery.removeEventListener('click', this.clickHandler);
      this.clickHandlersAttached = false;
    }

    // Create new click handler for images
    this.clickHandler = (e) => {
      const clickedItem = e.target.closest(this.itemSelector);
      if (clickedItem) {
        this.handleImageClick({ 
          preventDefault: () => e.preventDefault(),
          stopPropagation: () => e.stopPropagation(),
          currentTarget: clickedItem 
        });
      }
    };
    
    // Attach the handler
    gallery.addEventListener('click', this.clickHandler);
    this.clickHandlersAttached = true;
    console.log('Image click handlers attached');
  }

  attachZoomButtonHandler() {
    const gallery = document.querySelector(this.gallerySelector);
    if (!gallery) return;

    // Clean up existing zoom button listener
    if (this.zoomButtonHandler) {
      const existingZoomButton = gallery.querySelector(this.zoomButtonSelector);
      if (existingZoomButton) {
        existingZoomButton.removeEventListener('click', this.zoomButtonHandler);
      }
    }

    // Create new zoom button handler
    this.zoomButtonHandler = (e) => {
      this.handleZoomButtonClick(e);
    };

    // Attach zoom button listener
    const zoomButton = gallery.querySelector(this.zoomButtonSelector);
    if (zoomButton) {
      zoomButton.addEventListener('click', this.zoomButtonHandler);
      console.log('Zoom button handler attached');
    }
  }

  // Debounced variant change handler
  handleVariantChange() {
    clearTimeout(this.variantChangeTimer);
    this.variantChangeTimer = setTimeout(() => {
      console.log('Variant change detected, reinitializing...');
      this.attachClickHandlers();
      this.attachZoomButtonHandler();
    }, 300);
  }

  // Debounced form change handler
  handleFormChange() {
    clearTimeout(this.formChangeTimer);
    this.formChangeTimer = setTimeout(() => {
      console.log('Form change detected, reinitializing...');
      this.attachClickHandlers();
      this.attachZoomButtonHandler();
    }, 300);
  }

  attachEventListeners() {
    // Variant change listener
    document.addEventListener('variant:change', this.handleVariantChange);
    
    // Product form change listener
    const productForm = document.querySelector('.product-info form[action*="/cart/add"]');
    if (productForm) {
      productForm.addEventListener('change', this.handleFormChange);
    }

    // Window resize listener to handle mobile/desktop transitions
    this.resizeHandler = () => {
      // Reattach handlers when switching between mobile/desktop
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        this.attachClickHandlers();
        this.attachZoomButtonHandler();
      }, 250);
    };
    
    window.addEventListener('resize', this.resizeHandler);
  }

  destroy() {
    // Clean up event listeners
    document.removeEventListener('variant:change', this.handleVariantChange);
    
    const productForm = document.querySelector('.product-info form[action*="/cart/add"]');
    if (productForm) {
      productForm.removeEventListener('change', this.handleFormChange);
    }
    
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
    
    const gallery = document.querySelector(this.gallerySelector);
    if (gallery) {
      if (this.clickHandler) {
        gallery.removeEventListener('click', this.clickHandler);
      }
      
      const zoomButton = gallery.querySelector(this.zoomButtonSelector);
      if (zoomButton && this.zoomButtonHandler) {
        zoomButton.removeEventListener('click', this.zoomButtonHandler);
      }
    }
    
    // Clear timers
    clearTimeout(this.variantChangeTimer);
    clearTimeout(this.formChangeTimer);
    clearTimeout(this.resizeTimer);
    
    // Reset properties
    this.clickHandler = null;
    this.zoomButtonHandler = null;
    this.clickHandlersAttached = false;
    this.isInitialized = false;
    console.log('PhotoSwipe Gallery destroyed for section:', this.sectionId);
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  // Check if PhotoSwipe is available
  if (typeof PhotoSwipe === 'undefined' || typeof PhotoSwipeLightbox === 'undefined') {
    console.error('PhotoSwipe libraries not loaded properly');
    return;
  }

  // Get section ID from the media gallery element
  const mediaGallery = document.querySelector('[id^="MediaGallery-"]');
  if (mediaGallery) {
    const sectionId = mediaGallery.id.replace('MediaGallery-', '');
    
    // Initialize PhotoSwipe Gallery
    window.photoSwipeGallery = new PhotoSwipeGallery(sectionId);
  }
});

// Export for manual initialization if needed
window.PhotoSwipeGallery = PhotoSwipeGallery;