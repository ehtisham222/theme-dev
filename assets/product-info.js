if (!customElements.get('product-info')) {
  customElements.define(
    'product-info',
    class ProductInfo extends HTMLElement {
      quantityInput = undefined;
      quantityForm = undefined;
      onVariantChangeUnsubscriber = undefined;
      cartUpdateUnsubscriber = undefined;
      abortController = undefined;
      pendingRequestUrl = null;
      preProcessHtmlCallbacks = [];
      postProcessHtmlCallbacks = [];
      lastVariantId = null;

      constructor() {
        super();
        this.quantityInput = this.querySelector('.quantity__input');
        // Cache media elements for instant gallery updates
        this.mediaElements = new Map();
        this.querySelectorAll('.product__media-item[data-media-id]').forEach(item => {
          const mediaId = item.dataset.mediaId.split('-').pop();
          this.mediaElements.set(mediaId, item);
        });
      }

      connectedCallback() {
        this.initializeProductSwapUtility();
        this.onVariantChangeUnsubscriber = subscribe(
          PUB_SUB_EVENTS.optionValueSelectionChange,
          this.handleOptionValueChange.bind(this)
        );
        this.initQuantityHandlers();
        this.dispatchEvent(new CustomEvent('product-info:loaded', { bubbles: true }));
      }

      addPreProcessCallback(callback) {
        this.preProcessHtmlCallbacks.push(callback);
      }

      initQuantityHandlers() {
        if (!this.quantityInput) return;
        this.quantityForm = this.querySelector('.product-form__quantity');
        if (!this.quantityForm) return;
        this.setQuantityBoundries();
        if (!this.dataset.originalSection) {
          this.cartUpdateUnsubscriber = subscribe(PUB_SUB_EVENTS.cartUpdate, this.fetchQuantityRules.bind(this));
        }
      }

      disconnectedCallback() {
        this.onVariantChangeUnsubscriber();
        this.cartUpdateUnsubscriber?.();
      }

      initializeProductSwapUtility() {
        this.preProcessHtmlCallbacks.push((html) =>
          html.querySelectorAll('.scroll-trigger').forEach((element) => element.classList.add('scroll-trigger--cancel'))
        );
        this.postProcessHtmlCallbacks.push((newNode) => {
          window?.Shopify?.PaymentButton?.init();
          window?.ProductModel?.loadShopifyXR();
        });
      }

      handleOptionValueChange({ data: { event, target, selectedOptionValues } }) {
        if (!this.contains(event.target)) return;
        const productUrl = target.dataset.productUrl || this.pendingRequestUrl || this.dataset.url;
        this.pendingRequestUrl = productUrl;
        const shouldSwapProduct = this.dataset.url !== productUrl;
        const shouldFetchFullPage = this.dataset.updateUrl === 'true' && shouldSwapProduct;

        this.renderProductInfo({
          requestUrl: this.buildRequestUrlWithParams(productUrl, selectedOptionValues, shouldFetchFullPage),
          targetId: target.id,
          callback: shouldSwapProduct
            ? this.handleSwapProduct(productUrl, shouldFetchFullPage)
            : this.handleUpdateProductInfo(productUrl),
        });
      }

      handleSwapProduct(productUrl, updateFullPage) {
        return (html) => {
          this.productModal?.remove();
          const selector = updateFullPage ? "product-info[id^='MainProduct']" : 'product-info';
          const variant = this.getSelectedVariant(html.querySelector(selector));
          this.updateURL(productUrl, variant?.id);

          if (updateFullPage) {
            document.querySelector('head title').innerHTML = html.querySelector('head title').innerHTML;
            HTMLUpdateUtility.viewTransition(
              document.querySelector('main'),
              html.querySelector('main'),
              this.preProcessHtmlCallbacks,
              this.postProcessHtmlCallbacks
            );
          } else {
            HTMLUpdateUtility.viewTransition(
              this,
              html.querySelector('product-info'),
              this.preProcessHtmlCallbacks,
              this.postProcessHtmlCallbacks
            );
          }
        };
      }

      renderProductInfo({ requestUrl, targetId, callback }) {
        this.abortController?.abort();
        this.abortController = new AbortController();
        
        fetch(requestUrl, { signal: this.abortController.signal })
          .then((response) => response.text())
          .then((responseText) => {
            this.pendingRequestUrl = null;
            const html = new DOMParser().parseFromString(responseText, 'text/html');
            callback(html);
          })
          .then(() => {
            document.querySelector(`#${targetId}`)?.focus();
          })
          .catch((error) => {
            if (error.name === 'AbortError') {
              console.log('Fetch aborted by user');
            } else {
              console.error(error);
            }
          });
      }

      getSelectedVariant(productInfoNode) {
        const selectedVariant = productInfoNode?.querySelector('variant-selects [data-selected-variant]')?.innerHTML;
        return !!selectedVariant ? JSON.parse(selectedVariant) : null;
      }

      buildRequestUrlWithParams(url, optionValues, shouldFetchFullPage = false) {
        const params = [];
        !shouldFetchFullPage && params.push(`section_id=${this.sectionId}`);
        if (optionValues.length) {
          params.push(`option_values=${optionValues.join(',')}`);
        }
        return `${url}?${params.join('&')}`;
      }

      updateOptionValues(html) {
        const variantSelects = html.querySelector('variant-selects');
        if (variantSelects) {
          HTMLUpdateUtility.viewTransition(this.variantSelectors, variantSelects, this.preProcessHtmlCallbacks);
        }
      }

      handleUpdateProductInfo(productUrl) {
        return (html) => {
          const variant = this.getSelectedVariant(html);
          
          if (variant?.id === this.lastVariantId) return;
          this.lastVariantId = variant?.id;

          // ULTRA-FAST: Single operation for ALL instant updates
          this.updateAllInstant(variant, productUrl, html);

          if (!variant) {
            this.setUnavailable();
            return;
          }

          // Minimal deferred operations
          requestAnimationFrame(() => {
            this.updateMedia(html, variant.featured_media.id);
            this.pickupAvailability?.update(variant);
            this.updateOptionValues(html);
            this.updateQuantityRules(this.sectionId, html);
            publish(PUB_SUB_EVENTS.variantChange, { data: { sectionId: this.sectionId, html, variant } });
          });
        };
      }

      // OPTIMIZED: All updates in single ultra-fast method
      updateAllInstant(variant, productUrl, html) {
        const variantId = variant?.id;
        const featuredMediaId = variant?.featured_media?.id;

        // 1. Update variant inputs
        this.querySelectorAll(`#product-form-${this.dataset.section}, #product-form-installment-${this.dataset.section}`)
          .forEach((form) => {
            const input = form.querySelector('input[name="id"]');
            input.value = variantId ?? '';
            input.dispatchEvent(new Event('change', { bubbles: true }));
          });

        // 2. Update URL
        this.querySelector('share-button')?.updateUrl(`${window.shopUrl}${productUrl}${variantId ? `?variant=${variantId}` : ''}`);
        if (this.dataset.updateUrl !== 'false') {
          window.history.replaceState({}, '', `${productUrl}${variantId ? `?variant=${variantId}` : ''}`);
        }

        // 3. Gallery + mobile slider reset
        if (featuredMediaId) {
          const targetMedia = this.mediaElements.get(featuredMediaId.toString());
          if (targetMedia) {
            // Gallery update
            this.querySelectorAll('.product__media-item.is-active').forEach(item => item.classList.remove('is-active'));
            targetMedia.classList.add('is-active');
            this.querySelector('media-gallery')?.setActiveMedia?.(`${this.dataset.section}-${featuredMediaId}`, true);
            
            // Mobile slider reset - optimized
            [
              this.querySelector('slider-component .slider'),
              this.querySelector('scroll-carousel'),
              this.querySelector('media-gallery .slider'),
              this.querySelector('.product__media-list')
            ].filter(Boolean).forEach(slider => {
              slider.scrollLeft = 0;
              if (slider.scrollTo) slider.scrollTo({ left: 0, behavior: 'smooth' });
            });
            
            // Update counter and dots
            const counter = this.querySelector('.slider-counter--current');
            if (counter) counter.textContent = '1';
            
            this.querySelectorAll('.slider__pagination button, carousel-navigation button').forEach((dot, index) => {
              if (index === 0) {
                dot.setAttribute('aria-current', 'true');
                dot.classList.add('is-active', 'active');
              } else {
                dot.removeAttribute('aria-current');
                dot.classList.remove('is-active', 'active');
              }
            });

            // Reset transform sliders
            this.querySelectorAll('[style*="transform"]').forEach(slider => {
              if (slider.style.transform?.includes('translate')) {
                slider.style.transform = slider.style.transform.replace(/translateX?\([^)]*\)/g, 'translateX(0px)');
              }
            });

          
          }
        }

        // 4. Batch update critical elements
        [
          ['price'], ['Sku', s => s.classList.contains('hidden')], 
          ['Inventory', s => s.innerText === ''], ['Volume'], 
          ['Price-Per-Item', s => s.classList.contains('hidden')]
        ].forEach(([id, shouldHide]) => {
          const source = html.getElementById(`${id}-${this.sectionId}`);
          const dest = this.querySelector(`#${id}-${this.dataset.section}`);
          if (source && dest) {
            dest.innerHTML = source.innerHTML;
            shouldHide && dest.classList.toggle('hidden', shouldHide(source));
          }
        });

        // 5. Update form button and show quantity rules
        const isButtonDisabled = html.getElementById(`ProductSubmitButton-${this.sectionId}`)?.hasAttribute('disabled');
        this.productForm?.toggleSubmitButton(isButtonDisabled, isButtonDisabled ? window.variantStrings.soldOut : null);
        
        ['Quantity-Rules', 'Volume-Note'].forEach(id => 
          this.querySelector(`#${id}-${this.dataset.section}`)?.classList.remove('hidden')
        );
      }

      setUnavailable() {
        this.productForm?.toggleSubmitButton(true, window.variantStrings.unavailable);
        ['price', 'Inventory', 'Sku', 'Price-Per-Item', 'Volume-Note', 'Volume', 'Quantity-Rules']
          .forEach((id) => this.querySelector(`#${id}-${this.dataset.section}`)?.classList.add('hidden'));
      }

      updateMedia(html, variantFeaturedMediaId) {
        if (!variantFeaturedMediaId) return;
        const source = this.querySelector('media-gallery ul');
        const dest = html.querySelector(`media-gallery ul`);
        if (!source || !dest) return;

        // Quick comparison - only update if different
        const sourceIds = [...source.children].map(item => item.dataset.mediaId);
        const destIds = [...dest.children].map(item => item.dataset.mediaId);
        
        if (JSON.stringify(sourceIds) !== JSON.stringify(destIds)) {
          const fragment = document.createDocumentFragment();
          [...dest.children].forEach(destItem => {
            const mediaId = destItem.dataset.mediaId;
            const existingItem = source.querySelector(`[data-media-id="${mediaId}"]`);
            fragment.appendChild(existingItem || destItem.cloneNode(true));
          });
          source.replaceChildren(fragment);
          
          // Re-cache media after DOM change
          this.mediaElements.clear();
          this.querySelectorAll('.product__media-item[data-media-id]').forEach(item => {
            const mediaId = item.dataset.mediaId.split('-').pop();
            this.mediaElements.set(mediaId, item);
          });

          // Reset slider position after media update
          setTimeout(() => {
            const slider = this.querySelector('.slider, .product__media-list, scroll-carousel');
            if (slider) slider.scrollLeft = 0;
          }, 50);
        }

        // Update modal if exists
        const modalContent = this.productModal?.querySelector('.product-media-modal__content');
        const newModalContent = html.querySelector('product-modal .product-media-modal__content');
        if (modalContent && newModalContent) modalContent.innerHTML = newModalContent.innerHTML;
      }

      setQuantityBoundries() {
        if (!this.quantityInput) return;
        const data = {
          cartQuantity: parseInt(this.quantityInput.dataset.cartQuantity) || 0,
          min: parseInt(this.quantityInput.dataset.min) || 1,
          max: parseInt(this.quantityInput.dataset.max) || null,
          step: parseInt(this.quantityInput.step) || 1,
        };
        let min = data.min;
        const max = data.max === null ? data.max : data.max - data.cartQuantity;
        if (max !== null) min = Math.min(min, max);
        if (data.cartQuantity >= data.min) min = Math.min(min, data.step);
        this.quantityInput.min = min;
        max ? this.quantityInput.max = max : this.quantityInput.removeAttribute('max');
        this.quantityInput.value = min;
        publish(PUB_SUB_EVENTS.quantityUpdate, undefined);
      }

      fetchQuantityRules() {
        const currentVariantId = this.productForm?.variantIdInput?.value;
        if (!currentVariantId) return;
        this.querySelector('.quantity__rules-cart .loading__spinner')?.classList.remove('hidden');
        return fetch(`${this.dataset.url}?variant=${currentVariantId}&section_id=${this.dataset.section}`)
          .then((response) => response.text())
          .then((responseText) => {
            const html = new DOMParser().parseFromString(responseText, 'text/html');
            this.updateQuantityRules(this.dataset.section, html);
          })
          .catch((e) => console.error(e))
          .finally(() => this.querySelector('.quantity__rules-cart .loading__spinner')?.classList.add('hidden'));
      }

      updateQuantityRules(sectionId, html) {
        if (!this.quantityInput) return;
        this.setQuantityBoundries();
        const quantityFormUpdated = html.getElementById(`Quantity-Form-${sectionId}`);
        if (!quantityFormUpdated) return;
        
        ['.quantity__input', '.quantity__rules', '.quantity__label'].forEach(selector => {
          const current = this.quantityForm.querySelector(selector);
          const updated = quantityFormUpdated.querySelector(selector);
          if (!current || !updated) return;
          
          if (selector === '.quantity__input') {
            ['data-cart-quantity', 'data-min', 'data-max', 'step'].forEach(attr => {
              const value = updated.getAttribute(attr);
              value !== null ? current.setAttribute(attr, value) : current.removeAttribute(attr);
            });
          } else {
            current.innerHTML = updated.innerHTML;
          }
        });
      }

      get productForm() {
        return this.querySelector('product-form');
      }

      get productModal() {
        return document.querySelector(`#ProductModal-${this.dataset.section}`);
      }

      get pickupAvailability() {
        return this.querySelector('pickup-availability');
      }

      get variantSelectors() {
        return this.querySelector('variant-selects');
      }

      get relatedProducts() {
        const relatedProductsSectionId = SectionId.getIdForSection(
          SectionId.parseId(this.sectionId),
          'related-products'
        );
        return document.querySelector(`product-recommendations[data-section-id^="${relatedProductsSectionId}"]`);
      }

      get quickOrderList() {
        const quickOrderListSectionId = SectionId.getIdForSection(
          SectionId.parseId(this.sectionId),
          'quick_order_list'
        );
        return document.querySelector(`quick-order-list[data-id^="${quickOrderListSectionId}"]`);
      }

      get sectionId() {
        return this.dataset.originalSection || this.dataset.section;
      }
    }
  );
}