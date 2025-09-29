/**
 * Product Card Color Swatch - Optimized Custom Element
 * File: assets/product-card-color-swatch.js
 */

(function() {
  'use strict';

  if (customElements.get('product-card-color-swatch')) return;

  class ProductCardColorSwatch extends HTMLElement {
    constructor() {
      super();
      this.productCard = null;
      this.primaryImage = null;
      this.secondaryImage = null;
      this.preloadedImages = new Map();
      this.swatches = [];
      this.productLinks = [];
      this.baseProductUrl = '';
      this.hasUserInteracted = false;
      this.isAnimating = false;
      
      this.config = {
        animationDuration: 200,
        preloadOnHover: true,
        enableSecondaryImage: true
      };
    }

    connectedCallback() {
      if (this.initialized) return;
      this.initialize();
      this.initialized = true;
    }

    disconnectedCallback() {
      this.cleanup();
    }

    initialize() {
      this.productCard = this.closest('.card-wrapper, .product-card-wrapper');
      if (!this.productCard) return;

      this.initializeElements();
      this.attachEventListeners();
      
      requestAnimationFrame(() => {
        this.preloadVariantImages();
      });
    }

    initializeElements() {
      const mediaContainer = this.productCard.querySelector('.card__media');
      if (mediaContainer) {
        this.primaryImage = mediaContainer.querySelector('img:first-child');
        this.secondaryImage = mediaContainer.querySelector('img:nth-child(2)');
        
        if (this.primaryImage) {
          this.primaryImage.style.transition = `opacity ${this.config.animationDuration}ms ease-out`;
          this.originalPrimaryImage = this.storeImageData(this.primaryImage);
        }
        
        if (this.secondaryImage) {
          this.originalSecondaryImage = this.storeImageData(this.secondaryImage);
        }
      }

      this.productLinks = Array.from(this.productCard.querySelectorAll('a[href*="/products/"]'));
      if (this.productLinks.length > 0) {
        this.baseProductUrl = this.productLinks[0].href.split('?')[0];
      }

      this.swatches = Array.from(this.querySelectorAll('input[type="radio"]'));
    }

    storeImageData(img) {
      return {
        src: img.src,
        srcset: img.srcset,
        alt: img.alt,
        width: img.width,
        height: img.height
      };
    }

    attachEventListeners() {
      this.swatches.forEach(swatch => {
        swatch.addEventListener('change', (e) => this.handleSwatchChange(e));
        
        if (this.config.preloadOnHover && window.matchMedia('(hover: hover)').matches) {
          swatch.addEventListener('mouseenter', (e) => this.preloadSwatchImages(e.target));
        }
      });
    }

    async handleSwatchChange(event) {
      if (this.isAnimating) {
        event.preventDefault();
        return;
      }
      
      this.hasUserInteracted = true;
      await this.updateToSwatch(event.target, true);
    }

    async updateToSwatch(swatch, withAnimation = false) {
      const imageData = this.extractImageData(swatch);
      if (!imageData.url) return;

      if (this.hasUserInteracted) {
        await this.updateImages(imageData, withAnimation);
      }
      
      this.updateProductLinks(swatch);
    }

    extractImageData(swatch) {
      const d = swatch.dataset;
      return {
        url: d.variantImageUrl,
        srcset: d.variantImageSrcset,
        alt: d.variantImageAlt,
        width: d.variantImageWidth,
        height: d.variantImageHeight,
        secondaryUrl: d.variantSecondaryImageUrl,
        secondarySrcset: d.variantSecondaryImageSrcset,
        secondaryAlt: d.variantSecondaryImageAlt,
        secondaryWidth: d.variantSecondaryImageWidth,
        secondaryHeight: d.variantSecondaryImageHeight,
        variantId: d.variantId
      };
    }

    updateProductLinks(swatch) {
      const variantId = swatch.dataset.variantId;
      if (!variantId || !this.baseProductUrl || !this.hasUserInteracted) return;

      const newUrl = `${this.baseProductUrl}?variant=${variantId}`;
      this.productLinks.forEach(link => link.href = newUrl);
      
      // Update forms
      this.productCard.querySelectorAll('input.product-variant-id, input[name="id"]')
        .forEach(input => input.value = variantId);
      
      this.productCard.querySelectorAll('[data-product-url]')
        .forEach(btn => btn.dataset.productUrl = newUrl);
    }

    async updateImages(imageData, withAnimation = false) {
      if (!this.primaryImage || !imageData.url) return;

      this.isAnimating = withAnimation;

      try {
        await this.preloadImage(imageData.url);

        if (this.primaryImage.src !== imageData.url) {
          if (withAnimation) {
            await this.animateImageChange(this.primaryImage, imageData, 'primary');
          } else {
            this.updateImageAttributes(this.primaryImage, imageData, 'primary');
          }
        }

        if (this.secondaryImage && this.config.enableSecondaryImage) {
          if (imageData.secondaryUrl) {
            await this.preloadImage(imageData.secondaryUrl);
            if (this.secondaryImage.src !== imageData.secondaryUrl) {
              this.updateImageAttributes(this.secondaryImage, imageData, 'secondary');
            }
          } else {
            this.restoreImage(this.secondaryImage, this.originalSecondaryImage);
          }
        }

        this.dispatchEvent(new CustomEvent('swatch:changed', {
          detail: { imageData, variantId: imageData.variantId },
          bubbles: true
        }));

      } catch (error) {
        console.warn('ProductCardColorSwatch: Failed to update images', error);
      } finally {
        this.isAnimating = false;
      }
    }

    async animateImageChange(img, imageData, type) {
      if (type === 'secondary') {
        this.updateImageAttributes(img, imageData, type);
        return;
      }

      const fadeOut = img.animate({ opacity: [1, 0] }, { 
        duration: this.config.animationDuration, 
        fill: 'forwards' 
      });

      await fadeOut.finished;
      this.updateImageAttributes(img, imageData, type);
      
      img.animate({ opacity: [0, 1] }, { 
        duration: this.config.animationDuration, 
        fill: 'forwards'
      });
    }

    updateImageAttributes(img, imageData, type) {
      const isSecondary = type === 'secondary';
      const data = {
        url: isSecondary ? imageData.secondaryUrl : imageData.url,
        srcset: isSecondary ? imageData.secondarySrcset : imageData.srcset,
        alt: isSecondary ? imageData.secondaryAlt : imageData.alt,
        width: isSecondary ? imageData.secondaryWidth : imageData.width,
        height: isSecondary ? imageData.secondaryHeight : imageData.height
      };

      Object.entries(data).forEach(([key, value]) => {
        if (value && img[key] !== value) {
          img[key] = key === 'width' || key === 'height' ? parseInt(value) : value;
        }
      });
    }

    async preloadImage(url) {
      if (!url || this.preloadedImages.has(url)) {
        return this.preloadedImages.get(url) || Promise.resolve();
      }

      const promise = new Promise((resolve, reject) => {
        const img = new Image();
        const timeout = setTimeout(() => reject(new Error('Timeout')), 5000);

        img.onload = () => {
          clearTimeout(timeout);
          resolve(img);
        };
        
        img.onerror = () => {
          clearTimeout(timeout);
          reject(new Error('Load failed'));
        };
        
        img.src = url;
      });

      this.preloadedImages.set(url, promise);
      
      try {
        return await promise;
      } catch (error) {
        this.preloadedImages.delete(url);
        throw error;
      }
    }

    preloadSwatchImages(swatch) {
      const imageData = this.extractImageData(swatch);
      if (imageData.url) this.preloadImage(imageData.url).catch(() => {});
      if (imageData.secondaryUrl) this.preloadImage(imageData.secondaryUrl).catch(() => {});
    }

    preloadVariantImages() {
      this.swatches.forEach(swatch => this.preloadSwatchImages(swatch));
    }

    restoreImage(img, originalData) {
      if (img && originalData) {
        Object.assign(img, originalData);
      }
    }

    cleanup() {
      this.swatches.forEach(swatch => {
        swatch.removeEventListener('change', this.handleSwatchChange);
        swatch.removeEventListener('mouseenter', this.preloadSwatchImages);
      });
      
      this.preloadedImages.clear();
      Object.assign(this, {
        swatches: [],
        productLinks: [],
        primaryImage: null,
        secondaryImage: null,
        productCard: null,
        baseProductUrl: '',
        hasUserInteracted: false
      });
    }

    // Public API
    getSelectedSwatch() {
      return this.querySelector('input[type="radio"]:checked');
    }

    selectSwatchByValue(value, forceUpdate = false) {
      const swatch = this.querySelector(`input[value="${CSS.escape(value)}"]`);
      if (swatch) {
        swatch.checked = true;
        if (forceUpdate) this.hasUserInteracted = true;
        this.updateToSwatch(swatch, true);
        return true;
      }
      return false;
    }

    resetToOriginalImages() {
      this.restoreImage(this.primaryImage, this.originalPrimaryImage);
      this.restoreImage(this.secondaryImage, this.originalSecondaryImage);
      this.hasUserInteracted = false;
    }
  }

  customElements.define('product-card-color-swatch', ProductCardColorSwatch);

  function upgradeExistingElements() {
    document.querySelectorAll('.product_tile_color_holder[data-product-id]:not(product-card-color-swatch *)')
      .forEach(element => {
        if (!element.closest('product-card-color-swatch')) {
          const wrapper = document.createElement('product-card-color-swatch');
          element.parentNode.insertBefore(wrapper, element);
          wrapper.appendChild(element);
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', upgradeExistingElements);
  } else {
    upgradeExistingElements();
  }

  window.ProductCardColorSwatch = ProductCardColorSwatch;
})();