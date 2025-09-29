/**
 * Countdown Timer Web Components for Dawn Theme
 * Follows Dawn theme standards and BEM methodology
 */

class CountdownTimer extends HTMLElement {
  constructor() {
    super();
    this.initializeProperties();
    this.validateConfiguration();
    this.calculateCurrentState();
    this.initTimer();
  }

  initializeProperties() {
    // Get attributes from the element
    this.expirationBehavior = this.getAttribute('expiration-behavior') || 'show_zeros';
    this.loopDuration = parseInt(this.getAttribute('loop-duration') || '24'); // hours
    this.loopCount = parseInt(this.getAttribute('loop-count') || '0');
    this.storeTimezone = this.getAttribute('store-timezone');
    
    // Parse expiration date
    const expiresAt = this.getAttribute('expires-at');
    if (expiresAt) {
      this.originalTargetDate = new Date(expiresAt).getTime();
    } else {
      // Default to 24 hours from now if no date provided
      this.originalTargetDate = new Date().getTime() + (24 * 60 * 60 * 1000);
      console.warn('CountdownTimer: No expiration date provided, defaulting to 24 hours from now');
    }
    
    this.targetDate = this.originalTargetDate;
    this.currentLoopIteration = 0;
    this.interval = null;
    
    // Get flip elements
    this.flips = {
      days: this.querySelector('countdown-timer-flip[type="days"]'),
      hours: this.querySelector('countdown-timer-flip[type="hours"]'),
      minutes: this.querySelector('countdown-timer-flip[type="minutes"]'),
      seconds: this.querySelector('countdown-timer-flip[type="seconds"]')
    };
    
    // Get display elements for days visibility control
    this.daysItem = this.querySelector('.countdown__timer-item--days');
    this.daysSeparator = this.querySelector('.countdown__timer-separator--days');
  }

  validateConfiguration() {
    if (this.loopDuration < 1 || this.loopDuration > 168) {
      console.warn('CountdownTimer: Loop duration should be between 1 and 168 hours, defaulting to 24');
      this.loopDuration = 24;
    }
    
    if (this.loopCount < 0) {
      console.warn('CountdownTimer: Loop count cannot be negative, defaulting to 0 (infinite)');
      this.loopCount = 0;
    }
  }

  calculateCurrentState() {
    const now = new Date().getTime();
    
    // If timer hasn't expired yet, use original target
    if (now <= this.originalTargetDate) {
      this.targetDate = this.originalTargetDate;
      this.currentLoopIteration = 0;
      return;
    }
    
    // If not in loop mode, timer is expired
    if (this.expirationBehavior !== 'loop') {
      return;
    }
    
    // Calculate loop state
    const timeSinceExpiration = now - this.originalTargetDate;
    const loopDurationMs = this.loopDuration * 60 * 60 * 1000;
    const elapsedLoops = Math.floor(timeSinceExpiration / loopDurationMs);
    
    // Check if we've exceeded the loop count
    if (this.loopCount > 0 && elapsedLoops >= this.loopCount) {
      // All loops completed
      this.currentLoopIteration = this.loopCount;
      this.targetDate = this.originalTargetDate + (this.loopCount * loopDurationMs);
    } else {
      // We're in an active loop
      this.currentLoopIteration = elapsedLoops;
      const currentLoopStart = this.originalTargetDate + (elapsedLoops * loopDurationMs);
      this.targetDate = currentLoopStart + loopDurationMs;
    }
  }

  initTimer() {
    // Ensure all flip elements are properly initialized
    this.ensureFlipElementsReady();
    
    // Update immediately, then start interval
    this.updateTimer();
    this.interval = setInterval(() => this.updateTimer(), 1000);
    
    // Add visibility change listener to pause/resume timer when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseTimer();
      } else {
        this.resumeTimer();
      }
    });
  }

  ensureFlipElementsReady() {
    // Wait for custom elements to be defined and initialized
    Object.keys(this.flips).forEach(type => {
      const element = this.flips[type];
      if (element && !element.updateValue) {
        // If updateValue method doesn't exist, define a simple fallback
        element.updateValue = function(value) {
          this.textContent = value.toString().padStart(2, '0');
        };
      }
    });
  }

  updateTimer() {
    const now = new Date().getTime();
    let remainingTime = this.targetDate - now;

    // Handle expiration
    if (remainingTime <= 0) {
      remainingTime = this.handleExpiration(now);
    }

    // Calculate time units
    const timeUnits = this.calculateTimeUnits(Math.max(0, remainingTime));
    
    // Update display
    this.updateDisplay(timeUnits);
    this.toggleDaysVisibility(timeUnits.days);
    
    // Dispatch custom event for external listeners
    this.dispatchEvent(new CustomEvent('countdown:update', {
      detail: { 
        timeUnits, 
        remainingTime: Math.max(0, remainingTime),
        isExpired: remainingTime <= 0
      }
    }));
  }

  handleExpiration(now) {
    switch (this.expirationBehavior) {
      case 'hide':
        this.hideTimer();
        return 0;
        
      case 'loop':
        return this.handleLoopExpiration(now);
        
      default: // 'show_zeros'
        return 0;
    }
  }

  handleLoopExpiration(now) {
    // Check if we can start another loop
    if (this.loopCount === 0 || this.currentLoopIteration < this.loopCount) {
      this.startNextLoop();
      return this.targetDate - now;
    } else {
      // All loops completed
      return 0;
    }
  }

  startNextLoop() {
    this.currentLoopIteration++;
    const loopDurationMs = this.loopDuration * 60 * 60 * 1000;
    this.targetDate = this.originalTargetDate + (this.currentLoopIteration * loopDurationMs) + loopDurationMs;
    
    // Dispatch loop event
    this.dispatchEvent(new CustomEvent('countdown:loop', {
      detail: { 
        loopIteration: this.currentLoopIteration,
        targetDate: this.targetDate
      }
    }));
  }

  calculateTimeUnits(remainingTime) {
    const days = Math.floor(remainingTime / (1000 * 60 * 60 * 24));
    const hours = Math.floor((remainingTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((remainingTime % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((remainingTime % (1000 * 60)) / 1000);
    
    return { days, hours, minutes, seconds };
  }

  updateDisplay({ days, hours, minutes, seconds }) {
    // Update each flip element if it exists and has updateValue method
    if (this.flips.days && typeof this.flips.days.updateValue === 'function') {
      this.flips.days.updateValue(days);
    } else if (this.flips.days) {
      this.flips.days.textContent = days.toString().padStart(2, '0');
    }
    
    if (this.flips.hours && typeof this.flips.hours.updateValue === 'function') {
      this.flips.hours.updateValue(hours);
    } else if (this.flips.hours) {
      this.flips.hours.textContent = hours.toString().padStart(2, '0');
    }
    
    if (this.flips.minutes && typeof this.flips.minutes.updateValue === 'function') {
      this.flips.minutes.updateValue(minutes);
    } else if (this.flips.minutes) {
      this.flips.minutes.textContent = minutes.toString().padStart(2, '0');
    }
    
    if (this.flips.seconds && typeof this.flips.seconds.updateValue === 'function') {
      this.flips.seconds.updateValue(seconds);
    } else if (this.flips.seconds) {
      this.flips.seconds.textContent = seconds.toString().padStart(2, '0');
    }
  }

  toggleDaysVisibility(days) {
    const shouldShowDays = days > 0;
    
    if (this.daysItem) {
      this.daysItem.style.display = shouldShowDays ? 'flex' : 'none';
      this.daysItem.classList.toggle('visible', shouldShowDays);
    }
    
    if (this.daysSeparator) {
      this.daysSeparator.style.display = shouldShowDays ? 'flex' : 'none';
      this.daysSeparator.classList.toggle('visible', shouldShowDays);
    }
  }

  hideTimer() {
    this.style.display = 'none';
    this.clearTimer();
    
    // Dispatch hidden event
    this.dispatchEvent(new CustomEvent('countdown:hidden'));
  }

  pauseTimer() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  resumeTimer() {
    if (!this.interval) {
      this.interval = setInterval(() => this.updateTimer(), 1000);
    }
  }

  clearTimer() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  // Public API methods
  reset() {
    this.targetDate = this.originalTargetDate;
    this.currentLoopIteration = 0;
    this.style.display = '';
    this.updateTimer();
  }

  pause() {
    this.pauseTimer();
  }

  resume() {
    this.resumeTimer();
  }

  // Lifecycle callbacks
  connectedCallback() {
    // Element added to DOM
    this.setAttribute('role', 'timer');
  }

  disconnectedCallback() {
    // Clean up when element is removed
    this.clearTimer();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
}

class CountdownTimerFlip extends HTMLElement {
  constructor() {
    super();
    this.currentValue = '00';
    this.setupShadowDOM();
  }

  setupShadowDOM() {
    this.attachShadow({ mode: 'open' });
    
    // Create flip digits based on initial content or default to "00"
    const initialValue = this.textContent.trim() || '00';
    this.currentValue = initialValue.padStart(2, '0');
    
    const digits = [...this.currentValue].map((digit, index) => 
      `<countdown-timer-flip-digit 
         part="digit" 
         data-digit="${digit}"
         style="display: inline-block;">${digit}</countdown-timer-flip-digit>`
    );
    
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: inline-block;
          font-variant-numeric: tabular-nums;
        }
        countdown-timer-flip-digit {
          display: inline-block;
        }
      </style>
      ${digits.join('')}
    `;
  }

  updateValue(value) {
    const newValue = Math.min(99, Math.max(0, value)).toString().padStart(2, '0');
    
    if (newValue !== this.currentValue) {
      this.currentValue = newValue;
      this.textContent = newValue;
      
      // Update shadow DOM digits
      const digits = this.shadowRoot.querySelectorAll('countdown-timer-flip-digit');
      [...newValue].forEach((digit, index) => {
        if (digits[index]) {
          digits[index].setAttribute('data-digit', digit);
          digits[index].textContent = digit;
        }
      });
      
      // Add flip animation class
      // this.classList.add('flipping');
      // setTimeout(() => this.classList.remove('flipping'), 300);
    }
  }

  connectedCallback() {
    // Ensure we have proper initial setup
    if (!this.shadowRoot) {
      this.setupShadowDOM();
    }
  }
}

class CountdownTimerFlipDigit extends HTMLElement {
  static observedAttributes = ['data-digit'];
  
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: inline-block;
          transition: transform 0.3s ease;
        }
        
        :host(.animating) {
          transform: rotateX(90deg);
        }
        
        @media (prefers-reduced-motion: reduce) {
          :host {
            transition: none;
          }
          
          :host(.animating) {
            transform: none;
          }
        }
        
        .digit {
          display: block;
        }
      </style>
      <span class="digit"><slot></slot></span>
    `;
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'data-digit' && oldValue !== newValue && oldValue !== null) {
      this.animateChange(newValue);
    } else if (name === 'data-digit') {
      this.textContent = newValue;
    }
  }

  animateChange(newDigit) {
    // Skip animation if user prefers reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.textContent = newDigit;
      return;
    }
    
    // Add animation class
    // this.classList.add('animating');
    
    // Update content after half the animation
    setTimeout(() => {
      this.textContent = newDigit;
    }, 150);
    
    // Remove animation class
    // setTimeout(() => {
    //   this.classList.remove('animating');
    // }, 300);
  }
}

// Register custom elements with proper initialization order
if (!customElements.get('countdown-timer-flip-digit')) {
  customElements.define('countdown-timer-flip-digit', CountdownTimerFlipDigit);
}

if (!customElements.get('countdown-timer-flip')) {
  customElements.define('countdown-timer-flip', CountdownTimerFlip);
}

if (!customElements.get('countdown-timer')) {
  customElements.define('countdown-timer', CountdownTimer);
}

// Export for potential module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CountdownTimer, CountdownTimerFlip, CountdownTimerFlipDigit };
}