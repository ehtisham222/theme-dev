// Ultra-Fast Gallery with Precise Variant Matching + View More Integration
document.addEventListener('DOMContentLoaded', function() {
  console.log('🚀 Ultra-fast gallery with precise variant matching + view more');

  class UltraFastGallery {
    constructor() {
      this.allMediaElements = [];
      this.allThumbnails = [];
      this.currentVariantOptions = new Map(); // option name -> value
      this.initialCount = 6; // View more functionality
      this.isExpanded = false;
      this.init();
    }

    init() {
      // Check if this is a fast gallery
      if (!document.querySelector('[data-fast-gallery="true"]')) {
        console.log('❌ Not a fast gallery - exiting');
        return;
      }

      this.cacheAllElements();
      this.buildCurrentVariantData();
      this.setupVariantListeners();
      this.setupProductInfoIntegration();
      this.setupViewMoreFunctionality();
      
      // Initial gallery update
      this.updateGalleryDisplay();
      
      console.log('✅ Ultra-fast gallery ready with view more integration');
    }

    cacheAllElements() {
      this.allMediaElements = Array.from(document.querySelectorAll('.product__media-item[data-media-id]'));
      console.log(`📁 Found ${this.allMediaElements.length} pre-loaded media elements`);
      
      this.allThumbnails = Array.from(document.querySelectorAll('.thumbnail-list__item[data-target]'));
      console.log(`📁 Found ${this.allThumbnails.length} pre-loaded thumbnails`);
    }

    buildCurrentVariantData() {
      console.log('\n🔍 Building current variant data...');
      
      this.currentVariantOptions.clear();
      
      // Get all checked radio inputs
      const checkedInputs = document.querySelectorAll('input[type="radio"]:checked');
      console.log(`Found ${checkedInputs.length} checked inputs`);
      
      checkedInputs.forEach((input) => {
        const optionName = input.name;
        const optionValue = input.value;
        
        console.log(`Option: "${optionName}" = "${optionValue}"`);
        
        if (optionName && optionValue) {
          // Store normalized values
          const normalizedName = this.normalizeString(optionName);
          const normalizedValue = this.normalizeString(optionValue);
          
          this.currentVariantOptions.set(normalizedName, normalizedValue);
          
          console.log(`Stored: "${normalizedName}" -> "${normalizedValue}"`);
        }
      });
      
      console.log('🎯 Current variant options:', Object.fromEntries(this.currentVariantOptions));
    }

    normalizeString(str) {
      if (!str) return '';
      return str.toLowerCase()
        .trim()
        .replace(/\s+/g, '_')
        .replace(/-/g, '_')
        .replace(/[^\w]/g, '');
    }

    setupProductInfoIntegration() {
      if (window.subscribe && window.PUB_SUB_EVENTS) {
        window.subscribe(window.PUB_SUB_EVENTS.variantChange, ({ data }) => {
          console.log('\n📡 Received variant change from product-info:', data);
          if (data.variant?.featured_media?.id) {
            this.buildCurrentVariantData();
            this.showVariantByFeaturedMedia(data.variant.featured_media.id);
          }
        });
        console.log('✅ Integrated with product-info.js variant changes');
      }
    }

    doesMediaMatchCurrentVariant(mediaElement) {
      const variantTags = mediaElement.dataset.variantTags || '';
      
      console.log(`\n🔍 Checking media tags: "${variantTags}"`);
      
      // Media with no variant tags - show for all variants
      if (!variantTags || variantTags.trim() === '') {
        console.log('✅ No tags - shows for all variants');
        return { matches: true, reason: 'no_tags' };
      }

      // Parse media tags - handle different formats
      let cleanedTags = variantTags;
      
      // Remove hash symbol if present
      if (cleanedTags.startsWith('#')) {
        cleanedTags = cleanedTags.substring(1);
      }
      
      // Split by underscores and normalize
      const tagParts = cleanedTags.split('_')
        .map(part => this.normalizeString(part))
        .filter(part => part !== '');
      
      console.log(`Tag parts:`, tagParts);
      console.log(`Current options:`, Object.fromEntries(this.currentVariantOptions));
      
      if (tagParts.length === 0) {
        console.log('✅ Empty tags - shows for all variants');
        return { matches: true, reason: 'empty_tags' };
      }

      // Strategy 1: Direct value matching
      // Check if any tag part matches any current variant value
      for (const tagPart of tagParts) {
        for (const [optionName, optionValue] of this.currentVariantOptions) {
          if (tagPart === optionValue) {
            console.log(`✅ Direct value match: "${tagPart}" matches "${optionValue}" from ${optionName}`);
            return { matches: true, reason: 'direct_value_match', matched: tagPart };
          }
        }
      }

      // Strategy 2: Option-value pair matching
      // Check for patterns like "color_hot_pink" where we have both option name and value
      if (tagParts.length >= 2) {
        for (let i = 0; i < tagParts.length - 1; i++) {
          const possibleOptionName = tagParts[i];
          const possibleOptionValue = tagParts[i + 1];
          
          // Check if this option name exists and value matches
          if (this.currentVariantOptions.has(possibleOptionName)) {
            const currentValue = this.currentVariantOptions.get(possibleOptionName);
            if (possibleOptionValue === currentValue) {
              console.log(`✅ Option-value pair match: "${possibleOptionName}_${possibleOptionValue}"`);
              return { matches: true, reason: 'option_value_pair', matched: `${possibleOptionName}_${possibleOptionValue}` };
            }
          }
        }
      }

      // Strategy 3: Multi-value matching (for complex tags)
      // If media has multiple values, check if all current variant values are present
      const currentValues = Array.from(this.currentVariantOptions.values());
      const hasAllCurrentValues = currentValues.every(value => tagParts.includes(value));
      
      if (hasAllCurrentValues && currentValues.length > 0) {
        console.log(`✅ Multi-value match: all current values found in tags`);
        return { matches: true, reason: 'multi_value_match', matched: currentValues };
      }

      // Strategy 4: Check for "selected" keyword
      if (tagParts.includes('selected')) {
        console.log('✅ Selected keyword match');
        return { matches: true, reason: 'selected_keyword' };
      }

      console.log(`❌ No match for tags: ${tagParts.join('_')}`);
      return { matches: false, reason: 'no_match' };
    }

    showVariantByFeaturedMedia(featuredMediaId) {
      console.log(`\n🎯 Switching gallery using featured media ID: ${featuredMediaId}`);
      
      let featuredMediaElement = null;

      // Find the featured media element
      this.allMediaElements.forEach(mediaElement => {
        const mediaId = mediaElement.dataset.mediaId;
        const extractedMediaId = mediaId.split('-').pop();
        
        if (extractedMediaId == featuredMediaId) {
          featuredMediaElement = mediaElement;
          console.log(`🎯 Found featured media element`);
        }
      });

      if (!featuredMediaElement) {
        console.log(`❌ Featured media element not found for ID: ${featuredMediaId}`);
        return;
      }

      this.updateGalleryDisplay(featuredMediaElement);
    }

    showVariantMedia() {
      console.log(`\n🎨 Manual variant switching`);
      this.buildCurrentVariantData();
      this.updateGalleryDisplay();
    }

    updateGalleryDisplay(featuredMediaElement = null) {
      let visibleCount = 0;
      let firstVisibleMedia = null;
      const visibleElements = [];

      // Process all media elements for variant matching
      this.allMediaElements.forEach((mediaElement) => {
        let shouldShow = false;

        // Always show the featured media if specified
        if (featuredMediaElement && mediaElement === featuredMediaElement) {
          shouldShow = true;
        } else {
          const matchResult = this.doesMediaMatchCurrentVariant(mediaElement);
          shouldShow = matchResult.matches;
        }

        if (shouldShow) {
          visibleElements.push(mediaElement);
          if (!firstVisibleMedia) {
            firstVisibleMedia = mediaElement;
          }
        }

        // Remove active class from all
        mediaElement.classList.remove('is-active');
      });

      // Apply view more logic to visible elements
      visibleElements.forEach((mediaElement, index) => {
        const shouldBeVisible = this.isExpanded || index < this.initialCount;
        
        if (shouldBeVisible) {
          mediaElement.style.display = '';
          mediaElement.classList.remove('hidden');
          mediaElement.removeAttribute('hidden');
          visibleCount++;
        } else {
          mediaElement.style.display = 'none';
          mediaElement.classList.add('hidden');
          mediaElement.setAttribute('hidden', '');
        }
      });

      // Hide non-matching elements
      this.allMediaElements.forEach((mediaElement) => {
        if (!visibleElements.includes(mediaElement)) {
          mediaElement.style.display = 'none';
          mediaElement.classList.add('hidden');
        }
      });

      // Set active media
      const activeMedia = featuredMediaElement || firstVisibleMedia;
      if (activeMedia) {
        activeMedia.classList.add('is-active');
        console.log(`🎯 Set active media`);
      }

      // Update thumbnails
      this.updateThumbnails(activeMedia, visibleElements);

      // Update view more button
      this.updateViewMoreButton(visibleElements.length);

      // Update media gallery component
      const mediaGallery = document.querySelector('media-gallery');
      if (mediaGallery && mediaGallery.setActiveMedia && activeMedia) {
        mediaGallery.setActiveMedia(activeMedia.dataset.mediaId, true);
      }

      console.log(`✅ Gallery updated - ${visibleElements.length} matching, ${visibleCount} visible`);
    }

    updateThumbnails(activeMediaElement, visibleElements) {
      this.allThumbnails.forEach(thumbnail => {
        const targetMediaId = thumbnail.dataset.target;
        
        // Check if this thumbnail's target is in visible elements
        const isTargetVisible = visibleElements.some(element => 
          element.dataset.mediaId === targetMediaId
        );

        if (isTargetVisible) {
          thumbnail.style.display = '';
          thumbnail.classList.remove('hidden');
        } else {
          thumbnail.style.display = 'none';
          thumbnail.classList.add('hidden');
        }

        // Update aria-current for active media
        const button = thumbnail.querySelector('button');
        if (button) {
          if (activeMediaElement && targetMediaId === activeMediaElement.dataset.mediaId) {
            button.setAttribute('aria-current', 'true');
          } else {
            button.removeAttribute('aria-current');
          }
        }
      });
    }

    setupViewMoreFunctionality() {
      const viewMoreBtn = document.querySelector('.view-more-btn');
      if (!viewMoreBtn) {
        console.log('No view more button found');
        return;
      }

      // Remove existing event listeners
      const newBtn = viewMoreBtn.cloneNode(true);
      viewMoreBtn.parentNode.replaceChild(newBtn, viewMoreBtn);

      // Button click handler
      newBtn.addEventListener('click', () => {
        this.isExpanded = !this.isExpanded;
        this.updateGalleryDisplay();
        
        // Scroll to button when collapsing
        if (!this.isExpanded) {
          setTimeout(() => {
            newBtn.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
              inline: 'nearest'
            });
          }, 100);
        }
      });

      this.viewMoreBtn = newBtn;
      console.log('✅ View more functionality initialized');
    }

    updateViewMoreButton(totalVisibleElements) {
      if (!this.viewMoreBtn) return;

      // Update button state
      this.viewMoreBtn.classList.toggle('expanded', this.isExpanded);
      
      // Show/hide button based on element count
      if (totalVisibleElements <= this.initialCount) {
        this.viewMoreBtn.style.display = 'none';
      } else {
        this.viewMoreBtn.style.display = '';
      }
    }

    setupVariantListeners() {
      // Listen for any radio button changes
      document.addEventListener('change', (event) => {
        if (event.target.matches('input[type="radio"]')) {
          console.log('\n🔄 Radio button changed:', event.target.name, '=', event.target.value);
          this.showVariantMedia();
        }
      });

      // Also listen for clicks for faster response
      document.addEventListener('click', (event) => {
        if (event.target.matches('input[type="radio"], label')) {
          setTimeout(() => {
            this.showVariantMedia();
          }, 1);
        }
      });
    }

    // Debug and test methods
    testFeaturedMedia(mediaId) {
      console.log(`\n🧪 Testing featured media ID: ${mediaId}`);
      this.showVariantByFeaturedMedia(mediaId);
    }

    showAllMedia() {
      console.log('🔍 Showing all media for debugging');
      this.isExpanded = true;
      this.allMediaElements.forEach(element => {
        element.style.display = '';
        element.classList.remove('hidden');
        element.removeAttribute('hidden');
      });
      this.allThumbnails.forEach(thumb => {
        thumb.style.display = '';
        thumb.classList.remove('hidden');
      });
      if (this.viewMoreBtn) {
        this.viewMoreBtn.style.display = 'none';
      }
    }

    logCurrentState() {
      console.log('\n🔍 Current State:');
      console.log('Variant options:', Object.fromEntries(this.currentVariantOptions));
      console.log('Is expanded:', this.isExpanded);
      console.log('Media elements:', this.allMediaElements.length);
      
      // Test each media element
      console.log('\n🧪 Media matching results:');
      this.allMediaElements.forEach((element, index) => {
        const result = this.doesMediaMatchCurrentVariant(element);
        const tags = element.dataset.variantTags || 'no-tags';
        console.log(`${index + 1}. ${result.matches ? '✅' : '❌'} "${tags}" (${result.reason})`);
      });
    }

    // Toggle view more manually
    toggleViewMore() {
      this.isExpanded = !this.isExpanded;
      this.updateGalleryDisplay();
    }
  }

  // Initialize
  window.ultraFastGallery = new UltraFastGallery();

  // Global test functions
  window.testGalleryFeaturedMedia = (mediaId) => window.ultraFastGallery?.testFeaturedMedia(mediaId);
  window.showAllGalleryMedia = () => window.ultraFastGallery?.showAllMedia();
  window.logGalleryState = () => window.ultraFastGallery?.logCurrentState();
  window.toggleGalleryViewMore = () => window.ultraFastGallery?.toggleViewMore();

  console.log('\n💡 Test commands:');
  console.log('- testGalleryFeaturedMedia(123456) - Test with featured media ID');
  console.log('- showAllGalleryMedia() - Show all media');
  console.log('- logGalleryState() - Debug current state');
  console.log('- toggleGalleryViewMore() - Toggle view more manually');
});