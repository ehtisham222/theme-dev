// Universal Variant URL Observer
(function() {
  // Prevent multiple executions
  if (window.variantObserverInitialized) return;
  window.variantObserverInitialized = true;

  function updateAllVariantSections() {
    // Get variant ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const urlVariantId = urlParams.get('variant');
    
    // Update product feature sections
    const featureSections = document.querySelectorAll('.product-features-slider');
    featureSections.forEach(section => {
      const sectionVariantId = section.getAttribute('data-variant-id');
      const isDefault = section.getAttribute('data-default') === 'true';
      
      // Hide all sections first
      section.style.display = 'none';
      section.classList.remove('product-features-slider--active');
      
      // Show matching section
      if (urlVariantId && sectionVariantId === urlVariantId) {
        section.style.display = 'block';
        section.classList.add('product-features-slider--active');
      } else if (!urlVariantId && isDefault) {
        section.style.display = 'block';
        section.classList.add('product-features-slider--active');
      }
    });
    
    // Update dynamic variant blocks
    const variantBlocks = document.querySelectorAll('.dynamic-variant-blocks__item');
    variantBlocks.forEach(block => {
      const blockVariantId = block.getAttribute('data-variant-id');
      const isDefault = block.getAttribute('data-default') === 'true';
      
      block.style.display = 'none';
      
      if (urlVariantId && blockVariantId === urlVariantId) {
        block.style.display = 'block';
      } else if (!urlVariantId && isDefault) {
        block.style.display = 'block';
      }
    });
    
    // Update collapsible measurement blocks
    const measurementBlocks = document.querySelectorAll('.measurement--collapsible');
    let hasMatchingMeasurementBlock = false;
    let defaultMeasurementBlock = null;
    
    // First pass: hide all blocks and check for matches
    measurementBlocks.forEach(block => {
      const blockVariantId = block.getAttribute('data-variant-id');
      const isDefault = block.getAttribute('data-default') === 'true';
      
      // Hide block
      block.style.display = 'none';
      block.classList.remove('measurement--active');
      
      // Close any open details if hiding
      const details = block.querySelector('details');
      if (details && details.open) {
        details.open = false;
      }
      
      // Track if we have a matching block for the selected variant
      if (urlVariantId && blockVariantId === urlVariantId) {
        hasMatchingMeasurementBlock = true;
      }
      
      // Store reference to default block
      if (isDefault) {
        defaultMeasurementBlock = block;
      }
    });
    
    // Second pass: show appropriate blocks
    measurementBlocks.forEach(block => {
      const blockVariantId = block.getAttribute('data-variant-id');
      const isDefault = block.getAttribute('data-default') === 'true';
      
      // Show matching block for selected variant
      if (urlVariantId && blockVariantId === urlVariantId) {
        block.style.display = 'block';
        block.classList.add('measurement--active');
      } 
      // Show default block if no variant selected
      else if (!urlVariantId && isDefault) {
        block.style.display = 'block';
        block.classList.add('measurement--active');
      }
      // Show default block if variant selected but no matching measurement block exists
      else if (urlVariantId && !hasMatchingMeasurementBlock && isDefault) {
        block.style.display = 'block';
        block.classList.add('measurement--active');
      }
    });
    
    // Trigger custom event for any components that need to reinitialize
    window.dispatchEvent(new CustomEvent('sectionsUpdated', {
      detail: { variantId: urlVariantId }
    }));
  }

  // Run on page load
  // document.addEventListener('DOMContentLoaded', updateAllVariantSections);

  // Watch for URL changes (for back/forward buttons)
  window.addEventListener('popstate', updateAllVariantSections);

  // Watch for URL changes (for programmatic changes)
  let currentURL = window.location.href;
  setInterval(() => {
    if (window.location.href !== currentURL) {
      currentURL = window.location.href;
      updateAllVariantSections();
    }
  }, 100);
  
})();

// Gallery View More/Less Functionality
document.addEventListener('DOMContentLoaded', function() {
  const initialCount = 6;
  
  function initializeGallery() {
    const galleries = document.querySelectorAll('.product__media-list');
    
    galleries.forEach(gallery => {
      const viewMoreBtn = gallery.parentElement.querySelector('.view-more-btn');
      if (!viewMoreBtn) return;
      
      // Remove existing event listeners
      const newBtn = viewMoreBtn.cloneNode(true);
      viewMoreBtn.parentNode.replaceChild(newBtn, viewMoreBtn);
      
      const slides = gallery.querySelectorAll('.product__media-item');
      let isExpanded = false;
      
      function updateGallery() {
        slides.forEach((slide, index) => {
          if (isExpanded || index < initialCount) {
            slide.style.display = '';
            slide.removeAttribute('hidden');
          } else {
            slide.style.display = 'none';
            slide.setAttribute('hidden', '');
          }
        });
        
        // Update button state
        newBtn.classList.toggle('expanded', isExpanded);
        
        // Show/hide button based on slide count
        newBtn.style.display = slides.length <= initialCount ? 'none' : '';
      }
      
      // Button click handler
      newBtn.addEventListener('click', function() {
        isExpanded = !isExpanded;
        updateGallery();
        
        // Scroll to button when collapsing (show less)
        // if (!isExpanded) {
        //   setTimeout(() => {
        //     newBtn.scrollIntoView({
        //       behavior: 'smooth',
        //       block: 'center',
        //       inline: 'nearest'
        //     });
        //   }, 100); // Small delay to ensure DOM updates are complete
        // }
      });
      
      // Initialize gallery
      updateGallery();
    });
  }
  
  // Initialize on page load
  initializeGallery();
  
  // Listen for variant form changes
  const variantSelectors = document.querySelectorAll('[name="id"]');
  variantSelectors.forEach(selector => {
    selector.addEventListener('change', function() {
      // Delay to ensure gallery is updated
      setTimeout(initializeGallery, 100);
    });
  });
  
  // Listen for variant option changes (color, size, etc.)
  const variantOptions = document.querySelectorAll('.product-form__input input, .product-form__input select');
  variantOptions.forEach(option => {
    option.addEventListener('change', function() {
      setTimeout(initializeGallery, 100);
    });
  });
  
  // Listen for custom variant change events (if theme uses them)
  document.addEventListener('variant:change', function() {
    setTimeout(initializeGallery, 100);
  });
  
  // Fallback: Watch for DOM changes in gallery
  const observer = new MutationObserver(function(mutations) {
    let shouldReinit = false;
    mutations.forEach(function(mutation) {
      if (mutation.target.matches('.product__media-list') || 
          mutation.target.closest('.product__media-list')) {
        shouldReinit = true;
      }
    });
    if (shouldReinit) {
      setTimeout(initializeGallery, 50);
    }
  });
  
  const galleryContainer = document.querySelector('.product__media');
  if (galleryContainer) {
    observer.observe(galleryContainer, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
  }
});

