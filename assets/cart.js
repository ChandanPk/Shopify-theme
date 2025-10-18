class CartRemoveButton extends HTMLElement {
  constructor() {
    super();

    this.addEventListener('click', (event) => {
      event.preventDefault();
      const cartItems = this.closest('cart-items') || this.closest('cart-drawer-items');
      cartItems.updateQuantity(this.dataset.index, 0, event);
    });
  }
}

customElements.define('cart-remove-button', CartRemoveButton);

class CartItems extends HTMLElement {
  constructor() {
    super();
    this.lineItemStatusElement =
      document.getElementById('shopping-cart-line-item-status') || document.getElementById('CartDrawer-LineItemStatus');

    const debouncedOnChange = debounce((event) => {
      this.onChange(event);
    }, ON_CHANGE_DEBOUNCE_TIMER);

    this.addEventListener('change', debouncedOnChange.bind(this));
  }

  cartUpdateUnsubscriber = undefined;

  connectedCallback() {
    this.cartUpdateUnsubscriber = subscribe(PUB_SUB_EVENTS.cartUpdate, (event) => {
      if (event.source === 'cart-items') {
        return;
      }
      return this.onCartUpdate();
    });
  }

  disconnectedCallback() {
    if (this.cartUpdateUnsubscriber) {
      this.cartUpdateUnsubscriber();
    }
  }

  resetQuantityInput(id) {
    const input = this.querySelector(`#Quantity-${id}`);
    input.value = input.getAttribute('value');
    this.isEnterPressed = false;
  }

  setValidity(event, index, message) {
    event.target.setCustomValidity(message);
    event.target.reportValidity();
    this.resetQuantityInput(index);
    event.target.select();
  }

  validateQuantity(event) {
    const inputValue = parseInt(event.target.value);
    const index = event.target.dataset.index;
    let message = '';

    if (inputValue < event.target.dataset.min) {
      message = window.quickOrderListStrings.min_error.replace('[min]', event.target.dataset.min);
    } else if (inputValue > parseInt(event.target.max)) {
      message = window.quickOrderListStrings.max_error.replace('[max]', event.target.max);
    } else if (inputValue % parseInt(event.target.step) !== 0) {
      message = window.quickOrderListStrings.step_error.replace('[step]', event.target.step);
    }

    if (message) {
      this.setValidity(event, index, message);
    } else {
      event.target.setCustomValidity('');
      event.target.reportValidity();
      this.updateQuantity(
        index,
        inputValue,
        event,
        document.activeElement.getAttribute('name'),
        event.target.dataset.quantityVariantId
      );
    }
  }

  onChange(event) {
    this.validateQuantity(event);
  }

  onCartUpdate() {
    if (this.tagName === 'CART-DRAWER-ITEMS') {
      return fetch(`${routes.cart_url}?section_id=cart-drawer`)
        .then((response) => response.text())
        .then((responseText) => {
          const html = new DOMParser().parseFromString(responseText, 'text/html');
          const selectors = ['cart-drawer-items', '.cart-drawer__footer'];
          for (const selector of selectors) {
            const targetElement = document.querySelector(selector);
            const sourceElement = html.querySelector(selector);
            if (targetElement && sourceElement) {
              targetElement.replaceWith(sourceElement);
            }
          }
        })
        .catch((e) => {
          console.error(e);
        });
    } else {
      return fetch(`${routes.cart_url}?section_id=main-cart-items`)
        .then((response) => response.text())
        .then((responseText) => {
          const html = new DOMParser().parseFromString(responseText, 'text/html');
          const sourceQty = html.querySelector('cart-items');
          this.innerHTML = sourceQty.innerHTML;
        })
        .catch((e) => {
          console.error(e);
        });
    }
  }

  getSectionsToRender() {
    return [
      {
        id: 'main-cart-items',
        section: document.getElementById('main-cart-items').dataset.id,
        selector: '.js-contents',
      },
      {
        id: 'cart-icon-bubble',
        section: 'cart-icon-bubble',
        selector: '.shopify-section',
      },
      {
        id: 'cart-live-region-text',
        section: 'cart-live-region-text',
        selector: '.shopify-section',
      },
      {
        id: 'main-cart-footer',
        section: document.getElementById('main-cart-footer').dataset.id,
        selector: '.js-contents',
      },
    ];
  }

  updateQuantity(line, quantity, event, name, variantId) {
    this.enableLoading(line);

    const body = JSON.stringify({
      line,
      quantity,
      sections: this.getSectionsToRender().map((section) => section.section),
      sections_url: window.location.pathname,
    });
    const eventTarget = event.currentTarget instanceof CartRemoveButton ? 'clear' : 'change';

    fetch(`${routes.cart_change_url}`, { ...fetchConfig(), ...{ body } })
      .then((response) => {
        return response.text();
      })
      .then((state) => {
        const parsedState = JSON.parse(state);

        CartPerformance.measure(`${eventTarget}:paint-updated-sections"`, () => {
          const quantityElement =
            document.getElementById(`Quantity-${line}`) || document.getElementById(`Drawer-quantity-${line}`);
          const items = document.querySelectorAll('.cart-item');

          if (parsedState.errors) {
            quantityElement.value = quantityElement.getAttribute('value');
            this.updateLiveRegions(line, parsedState.errors);
            return;
          }

          this.classList.toggle('is-empty', parsedState.item_count === 0);
          const cartDrawerWrapper = document.querySelector('cart-drawer');
          const cartFooter = document.getElementById('main-cart-footer');

          if (cartFooter) cartFooter.classList.toggle('is-empty', parsedState.item_count === 0);
          if (cartDrawerWrapper) cartDrawerWrapper.classList.toggle('is-empty', parsedState.item_count === 0);
          
          // Update cart count in header
          this.updateHeaderCartCount(parsedState.item_count);
          
          // Check for automatic discount eligibility
          this.checkAutomaticDiscount(parsedState);

          this.getSectionsToRender().forEach((section) => {
            const elementToReplace =
              document.getElementById(section.id).querySelector(section.selector) || document.getElementById(section.id);
            elementToReplace.innerHTML = this.getSectionInnerHTML(
              parsedState.sections[section.section],
              section.selector
            );
          });
          const updatedValue = parsedState.items[line - 1] ? parsedState.items[line - 1].quantity : undefined;
          let message = '';
          if (items.length === parsedState.items.length && updatedValue !== parseInt(quantityElement.value)) {
            if (typeof updatedValue === 'undefined') {
              message = window.cartStrings.error;
            } else {
              message = window.cartStrings.quantityError.replace('[quantity]', updatedValue);
            }
          }
          this.updateLiveRegions(line, message);

          const lineItem =
            document.getElementById(`CartItem-${line}`) || document.getElementById(`CartDrawer-Item-${line}`);
          if (lineItem && lineItem.querySelector(`[name="${name}"]`)) {
            cartDrawerWrapper
              ? trapFocus(cartDrawerWrapper, lineItem.querySelector(`[name="${name}"]`))
              : lineItem.querySelector(`[name="${name}"]`).focus();
          } else if (parsedState.item_count === 0 && cartDrawerWrapper) {
            trapFocus(cartDrawerWrapper.querySelector('.drawer__inner-empty'), cartDrawerWrapper.querySelector('a'));
          } else if (document.querySelector('.cart-item') && cartDrawerWrapper) {
            trapFocus(cartDrawerWrapper, document.querySelector('.cart-item__name'));
          }
        });

        CartPerformance.measureFromEvent(`${eventTarget}:user-action`, event);

        publish(PUB_SUB_EVENTS.cartUpdate, { source: 'cart-items', cartData: parsedState, variantId: variantId });
      })
      .catch(() => {
        this.querySelectorAll('.loading__spinner').forEach((overlay) => overlay.classList.add('hidden'));
        const errors = document.getElementById('cart-errors') || document.getElementById('CartDrawer-CartErrors');
        errors.textContent = window.cartStrings.error;
      })
      .finally(() => {
        this.disableLoading(line);
      });
  }

  updateLiveRegions(line, message) {
    const lineItemError =
      document.getElementById(`Line-item-error-${line}`) || document.getElementById(`CartDrawer-LineItemError-${line}`);
    if (lineItemError) lineItemError.querySelector('.cart-item__error-text').textContent = message;

    this.lineItemStatusElement.setAttribute('aria-hidden', true);

    const cartStatus =
      document.getElementById('cart-live-region-text') || document.getElementById('CartDrawer-LiveRegionText');
    cartStatus.setAttribute('aria-hidden', false);

    setTimeout(() => {
      cartStatus.setAttribute('aria-hidden', true);
    }, 1000);
  }

  getSectionInnerHTML(html, selector) {
    return new DOMParser().parseFromString(html, 'text/html').querySelector(selector).innerHTML;
  }

  enableLoading(line) {
    const mainCartItems = document.getElementById('main-cart-items') || document.getElementById('CartDrawer-CartItems');
    mainCartItems.classList.add('cart__items--disabled');

    const cartItemElements = this.querySelectorAll(`#CartItem-${line} .loading__spinner`);
    const cartDrawerItemElements = this.querySelectorAll(`#CartDrawer-Item-${line} .loading__spinner`);

    [...cartItemElements, ...cartDrawerItemElements].forEach((overlay) => overlay.classList.remove('hidden'));

    document.activeElement.blur();
    this.lineItemStatusElement.setAttribute('aria-hidden', false);
  }

  disableLoading(line) {
    const mainCartItems = document.getElementById('main-cart-items') || document.getElementById('CartDrawer-CartItems');
    mainCartItems.classList.remove('cart__items--disabled');

    const cartItemElements = this.querySelectorAll(`#CartItem-${line} .loading__spinner`);
    const cartDrawerItemElements = this.querySelectorAll(`#CartDrawer-Item-${line} .loading__spinner`);

    cartItemElements.forEach((overlay) => overlay.classList.add('hidden'));
    cartDrawerItemElements.forEach((overlay) => overlay.classList.add('hidden'));
  }

  updateHeaderCartCount(itemCount) {
    const cartWrapper = document.querySelector('.header-clean__cart-wrapper');
    let cartCountElement = document.querySelector('.header-clean__cart-count');
    
    if (itemCount > 0) {
      // Create cart count element if it doesn't exist
      if (!cartCountElement) {
        cartCountElement = document.createElement('span');
        cartCountElement.className = 'header-clean__cart-count';
        cartWrapper.appendChild(cartCountElement);
      }
      
      // Update the count
      cartCountElement.textContent = itemCount;
      cartCountElement.classList.remove('header-clean__cart-count--empty');
    } else {
      // Remove cart count element when cart is empty
      if (cartCountElement) {
        cartCountElement.remove();
      }
    }
  }

  checkAutomaticDiscount(cartData) {
    const DISCOUNT_THRESHOLD = 500000; // ₹5,000 in cents
    
    // Get banner elements
    const discountBanner = document.getElementById('discount-banner');
    const thresholdBanner = document.getElementById('threshold-banner');
    
    // Hide both banners first
    if (discountBanner) discountBanner.style.display = 'none';
    if (thresholdBanner) thresholdBanner.style.display = 'none';
    
    // Check the original total (before any discounts)
    const originalTotal = cartData.original_total_price || cartData.total_price;
    
    // Check if cart total exceeds threshold
    if (originalTotal >= DISCOUNT_THRESHOLD) {
      // Check if automatic discount is already applied
      const hasDiscount = cartData.discount_applications && 
                         cartData.discount_applications.some(discount => 
                           discount.type === 'automatic' ||
                           discount.title.includes('30%') ||
                           discount.value_type === 'percentage'
                         );
      
      if (hasDiscount) {
        // Discount is already applied, don't show banner
        console.log('Discount already applied, hiding banner');
      } else {
        // Show discount banner
        if (discountBanner) {
          discountBanner.style.display = 'block';
          // Add entrance animation
          discountBanner.style.opacity = '0';
          discountBanner.style.transform = 'translateY(-20px)';
          setTimeout(() => {
            discountBanner.style.transition = 'all 0.5s ease';
            discountBanner.style.opacity = '1';
            discountBanner.style.transform = 'translateY(0)';
          }, 100);
        }
      }
    } else {
      // Check if there's a discount applied but total is now below threshold
      const hasDiscount = cartData.discount_applications && 
                         cartData.discount_applications.some(discount => 
                           discount.type === 'automatic' ||
                           discount.title.includes('30%') ||
                           discount.value_type === 'percentage'
                         );
      
      if (hasDiscount) {
        // Discount is applied but total is below threshold - force cart refresh
        console.log('Discount applied but total below threshold, refreshing cart...');
        
        // Show a temporary message
        this.showTemporaryMessage('Updating cart to remove discount...');
        
        setTimeout(() => {
          window.location.reload();
        }, 1500);
        return;
      }
      
      // Show threshold banner with progress
      if (thresholdBanner) {
        thresholdBanner.style.display = 'block';
        
        // Update progress based on original total
        const currentTotal = Math.round(originalTotal / 100);
        const remaining = 5000 - currentTotal;
        const progress = Math.min((currentTotal / 5000) * 100, 100);
        
        // Update elements
        const remainingAmount = document.getElementById('remaining-amount');
        const progressFill = document.getElementById('progress-fill');
        const progressText = document.getElementById('progress-text');
        
        if (remainingAmount) remainingAmount.textContent = `₹${remaining}`;
        if (progressFill) progressFill.style.width = `${progress}%`;
        if (progressText) progressText.textContent = `${Math.round(progress)}% Complete`;
        
        // Add entrance animation
        thresholdBanner.style.opacity = '0';
        thresholdBanner.style.transform = 'translateY(-20px)';
        setTimeout(() => {
          thresholdBanner.style.transition = 'all 0.5s ease';
          thresholdBanner.style.opacity = '1';
          thresholdBanner.style.transform = 'translateY(0)';
        }, 100);
      }
    }
  }

  applyAutomaticDiscount(discountCode) {
    const body = JSON.stringify({ discount_code: discountCode });
    
    fetch('/cart/update.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: body
    })
    .then(response => response.json())
    .then(data => {
      if (data.status) {
        console.log('Discount applied successfully');
        this.showDiscountNotification('30% discount applied! You saved ₹' + 
          Math.round((data.total_price - data.original_total_price) / 100));
        // Refresh cart to show updated totals
        this.refreshCart();
      } else {
        console.log('Failed to apply discount:', data.description);
      }
    })
    .catch(error => {
      console.error('Error applying discount:', error);
    });
  }

  removeAutomaticDiscount(discountCode) {
    // Remove discount by updating cart without the discount code
    fetch('/cart/update.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ discount_code: '' })
    })
    .then(response => response.json())
    .then(data => {
      console.log('Discount removed');
      this.refreshCart();
    })
    .catch(error => {
      console.error('Error removing discount:', error);
    });
  }

  showDiscountNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'discount-notification';
    notification.innerHTML = `
      <div class="discount-notification__content">
        <span class="discount-notification__icon">🎉</span>
        <span class="discount-notification__message">${message}</span>
        <button class="discount-notification__close" onclick="this.parentElement.parentElement.remove()">×</button>
      </div>
    `;
    
    // Add styles
    notification.style.cssText = `
      position: fixed;
      top: 100px;
      right: 20px;
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      color: white;
      padding: 1rem;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
      z-index: 1000;
      animation: slideInRight 0.3s ease-out;
    `;
    
    // Add animation keyframes
    if (!document.querySelector('#discount-notification-styles')) {
      const style = document.createElement('style');
      style.id = 'discount-notification-styles';
      style.textContent = `
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .discount-notification__content {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .discount-notification__icon {
          font-size: 1.2rem;
        }
        .discount-notification__close {
          background: none;
          border: none;
          color: white;
          font-size: 1.5rem;
          cursor: pointer;
          margin-left: 0.5rem;
        }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 5000);
  }

  refreshCart() {
    // Refresh the cart page to show updated totals
    window.location.reload();
  }

  showAutomaticDiscountNotification() {
    const notification = document.createElement('div');
    notification.className = 'discount-notification';
    notification.innerHTML = `
      <div class="discount-notification__content">
        <span class="discount-notification__icon">🎉</span>
        <div class="discount-notification__message">
          <strong>30% Discount Applied!</strong><br>
          Automatically applied at checkout
        </div>
        <button class="discount-notification__close" onclick="this.parentElement.parentElement.remove()">×</button>
      </div>
    `;
    
    notification.style.cssText = `
      position: fixed;
      top: 100px;
      right: 20px;
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      color: white;
      padding: 1rem;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
      z-index: 1000;
      animation: slideInRight 0.3s ease-out;
      max-width: 300px;
    `;
    
    this.addNotificationStyles();
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 6000);
  }

  showDiscountAppliedNotification(cartData) {
    const savings = cartData.total_discount || 0;
    const notification = document.createElement('div');
    notification.className = 'discount-notification';
    notification.innerHTML = `
      <div class="discount-notification__content">
        <span class="discount-notification__icon">✅</span>
        <div class="discount-notification__message">
          <strong>30% Discount Applied!</strong><br>
          You saved ₹${Math.round(savings / 100)}
        </div>
        <button class="discount-notification__close" onclick="this.parentElement.parentElement.remove()">×</button>
      </div>
    `;
    
    notification.style.cssText = `
      position: fixed;
      top: 100px;
      right: 20px;
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      color: white;
      padding: 1rem;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
      z-index: 1000;
      animation: slideInRight 0.3s ease-out;
      max-width: 300px;
    `;
    
    this.addNotificationStyles();
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 5000);
  }

  showThresholdNotification(cartData) {
    const currentTotal = Math.round(cartData.total_price / 100);
    const remaining = 5000 - currentTotal;
    
    if (remaining > 0) {
      const notification = document.createElement('div');
      notification.className = 'discount-notification';
      notification.innerHTML = `
        <div class="discount-notification__content">
          <span class="discount-notification__icon">💰</span>
          <div class="discount-notification__message">
            <strong>Get 30% Off!</strong><br>
            Add ₹${remaining} more to unlock discount
          </div>
          <button class="discount-notification__close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
      `;
      
      notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
        color: white;
        padding: 1rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 123, 255, 0.3);
        z-index: 1000;
        animation: slideInRight 0.3s ease-out;
        max-width: 300px;
      `;
      
      this.addNotificationStyles();
      document.body.appendChild(notification);
      
      setTimeout(() => {
        if (notification.parentElement) {
          notification.remove();
        }
      }, 6000);
    }
  }

  addNotificationStyles() {
    if (!document.querySelector('#discount-notification-styles')) {
      const style = document.createElement('style');
      style.id = 'discount-notification-styles';
      style.textContent = `
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .discount-notification__content {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .discount-notification__icon {
          font-size: 1.2rem;
          flex-shrink: 0;
        }
        .discount-notification__message {
          flex: 1;
          line-height: 1.3;
        }
        .discount-notification__close {
          background: none;
          border: none;
          color: inherit;
          font-size: 1.5rem;
          cursor: pointer;
          margin-left: 0.5rem;
          flex-shrink: 0;
        }
      `;
      document.head.appendChild(style);
    }
  }

  showTemporaryMessage(message) {
    // Remove any existing temporary message
    const existingMessage = document.getElementById('temp-message');
    if (existingMessage) {
      existingMessage.remove();
    }
    
    const messageElement = document.createElement('div');
    messageElement.id = 'temp-message';
    messageElement.innerHTML = `
      <div style="
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        z-index: 10000;
        font-size: 1rem;
        font-weight: 500;
        text-align: center;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      ">
        ${message}
      </div>
    `;
    
    document.body.appendChild(messageElement);
    
    // Auto remove after 2 seconds
    setTimeout(() => {
      if (messageElement.parentElement) {
        messageElement.remove();
      }
    }, 2000);
  }
}

customElements.define('cart-items', CartItems);

if (!customElements.get('cart-note')) {
  customElements.define(
    'cart-note',
    class CartNote extends HTMLElement {
      constructor() {
        super();

        this.addEventListener(
          'input',
          debounce((event) => {
            const body = JSON.stringify({ note: event.target.value });
            fetch(`${routes.cart_update_url}`, { ...fetchConfig(), ...{ body } })
              .then(() => CartPerformance.measureFromEvent('note-update:user-action', event));
          }, ON_CHANGE_DEBOUNCE_TIMER)
        );
      }
    }
  );
}
