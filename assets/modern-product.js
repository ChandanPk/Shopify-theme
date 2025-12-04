// Modern Product Page Functionality
class ModernProduct {
  constructor() {
    console.log('🚀 ModernProduct initialized');
    const productJson = document.querySelector('[data-product-json]');
    if (productJson) {
      this.productData = JSON.parse(productJson.textContent);
    } else {
      console.error('❌ Product JSON not found!');
      return;
    }

    this.form = document.querySelector('[data-product-form]');
    this.variantSelect = document.querySelector('[data-variant-select]');
    this.addToCartBtn = document.querySelector('[data-add-to-cart]');
    this.priceElement = document.querySelector('[data-price]');
    this.inventoryElement = document.querySelector('[data-inventory]');

    this.init();
  }

  init() {
    this.setupImageGallery();
    this.setupQuantityControls();
    this.setupVariantSelection();
    this.setupTabs();
    this.setupFormSubmission();
  }

  setupImageGallery() {
    const mainImage = document.querySelector('[data-main-image]');
    const thumbnails = document.querySelectorAll('[data-thumbnail]');

    thumbnails.forEach(thumbnail => {
      thumbnail.addEventListener('click', () => {
        // Remove active class from all thumbnails
        thumbnails.forEach(t => t.classList.remove('active'));

        // Add active class to clicked thumbnail
        thumbnail.classList.add('active');

        // Update main image
        const img = thumbnail.querySelector('img');
        if (img && mainImage) {
          mainImage.src = img.src.replace('width=150', 'width=800');
          mainImage.alt = img.alt;
        }
      });
    });
  }

  setupQuantityControls() {
    const quantityInput = document.querySelector('[data-quantity-input]');
    const minusBtn = document.querySelector('[data-quantity-minus]');
    const plusBtn = document.querySelector('[data-quantity-plus]');

    if (!quantityInput || !minusBtn || !plusBtn) return;

    minusBtn.addEventListener('click', () => {
      const currentValue = parseInt(quantityInput.value);
      if (currentValue > 1) {
        quantityInput.value = currentValue - 1;
      }
    });

    plusBtn.addEventListener('click', () => {
      const currentValue = parseInt(quantityInput.value);
      quantityInput.value = currentValue + 1;
    });

    // Prevent invalid input
    quantityInput.addEventListener('input', () => {
      const value = parseInt(quantityInput.value);
      if (isNaN(value) || value < 1) {
        quantityInput.value = 1;
      }
    });
  }

  setupVariantSelection() {
    const optionInputs = document.querySelectorAll('.modern-product__option-input, .modern-product__color-input, .modern-product__size-input');

    optionInputs.forEach(input => {
      input.addEventListener('change', () => {
        this.updateVariant();
      });
    });

    // Initial variant update
    this.updateVariant();
  }

  updateVariant() {
    console.log('🔄 updateVariant called');
    const selectedOptions = {};
    const optionInputs = document.querySelectorAll('.modern-product__option-input:checked, .modern-product__color-input:checked, .modern-product__size-input:checked');

    optionInputs.forEach(input => {
      const optionName = input.name.replace('options[', '').replace(']', '');
      selectedOptions[optionName] = input.value;
    });
    console.log('📋 Selected Options:', selectedOptions);

    // Find matching variant
    const variant = this.productData.variants.find(v => {
      return v.options.every((option, index) => {
        const optionName = this.productData.options[index];
        // Handle potential case mismatch or trimming issues
        const selectedValue = selectedOptions[optionName];
        return selectedValue === option;
      });
    });

    console.log('✅ Found Variant:', variant);

    if (variant) {
      this.updateVariantInfo(variant);
      if (this.variantSelect) {
        this.variantSelect.value = variant.id;
      }
    } else {
      console.warn('❌ No matching variant found for options:', selectedOptions);
      console.log('Available variants:', this.productData.variants);
    }
  }

  updateVariantInfo(variant) {
    // Update Image
    this.updateImage(variant);
    // Update price
    this.updatePrice(variant);

    // Update inventory
    this.updateInventory(variant);

    // Update add to cart button
    this.updateAddToCartButton(variant);

    // Update SKU
    this.updateSKU(variant);
  }

  updateImage(variant) {
    console.log('🔄 updateImage called for variant:', variant.id);

    if (!variant || !variant.featured_media) {
      console.warn('⚠️ Variant has no featured_media');
      return;
    }

    const mediaId = variant.featured_media.id;
    const mainImage = document.querySelector('[data-main-image]');

    // 1. Direct Image Update (Primary Method)
    if (mainImage && variant.featured_media.preview_image && variant.featured_media.preview_image.src) {
      let newSrc = variant.featured_media.preview_image.src;
      if (newSrc.startsWith('//')) newSrc = 'https:' + newSrc;

      // Handle width parameter
      if (newSrc.includes('?')) {
        newSrc += '&width=800';
      } else {
        newSrc += '?width=800';
      }

      console.log('✅ Updating main image src to:', newSrc);
      mainImage.src = newSrc;
      mainImage.alt = variant.featured_media.alt || this.productData.title;
    } else {
      console.error('❌ Cannot update main image: missing element or source');
    }

    // 2. Highlight Thumbnail (Visual Feedback)
    const thumbnails = document.querySelectorAll('.modern-product__thumbnail');
    thumbnails.forEach(t => t.classList.remove('active'));

    const targetThumbnail = document.querySelector(`.modern-product__thumbnail[data-media-id="${mediaId}"]`);
    if (targetThumbnail) {
      console.log('✅ Highlighting thumbnail');
      targetThumbnail.classList.add('active');
      targetThumbnail.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    } else {
      console.warn(`⚠️ Thumbnail not found for media ID: ${mediaId}`);
    }
  }

  updatePrice(variant) {
    if (!this.priceElement) return;

    const priceHTML = this.generatePriceHTML(variant);
    this.priceElement.innerHTML = priceHTML;
  }

  generatePriceHTML(variant) {
    const price = this.formatMoney(variant.price);
    const comparePrice = variant.compare_at_price;

    if (comparePrice && comparePrice > variant.price) {
      const comparePriceFormatted = this.formatMoney(comparePrice);
      const savings = this.formatMoney(comparePrice - variant.price);

      return `
        <span class="modern-product__price-regular">${comparePriceFormatted}</span>
        <span class="modern-product__price-sale">${price}</span>
        <span class="modern-product__price-badge">Save ${savings}</span>
      `;
    } else {
      return `<span class="modern-product__price-current">${price}</span>`;
    }
  }

  updateInventory(variant) {
    if (!this.inventoryElement) return;

    const inventory = variant.inventory_quantity;
    let statusHTML = '';

    if (inventory > 10) {
      statusHTML = '<span class="modern-product__stock-status modern-product__stock-status--in-stock">In Stock</span>';
    } else if (inventory > 0) {
      statusHTML = `<span class="modern-product__stock-status modern-product__stock-status--low-stock">Only ${inventory} left in stock</span>`;
    } else {
      statusHTML = '<span class="modern-product__stock-status modern-product__stock-status--out-of-stock">Out of Stock</span>';
    }

    this.inventoryElement.innerHTML = statusHTML;
  }

  updateAddToCartButton(variant) {
    if (!this.addToCartBtn) return;

    const textElement = this.addToCartBtn.querySelector('[data-add-to-cart-text]');

    if (variant.available) {
      this.addToCartBtn.disabled = false;
      if (textElement) textElement.textContent = 'Add to Cart';
    } else {
      this.addToCartBtn.disabled = true;
      if (textElement) textElement.textContent = 'Sold Out';
    }
  }

  updateSKU(variant) {
    const skuElement = document.querySelector('.modern-product__sku');
    if (skuElement && variant.sku) {
      skuElement.textContent = `Product Code: ${variant.sku}`;
    }
  }

  setupTabs() {
    const tabs = document.querySelectorAll('.modern-product__tab');
    const panels = document.querySelectorAll('.modern-product__tab-panel');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetPanel = tab.dataset.tab;

        // Remove active class from all tabs and panels
        tabs.forEach(t => t.classList.remove('active'));
        panels.forEach(p => p.classList.remove('active'));

        // Add active class to clicked tab and corresponding panel
        tab.classList.add('active');
        const panel = document.querySelector(`[data-panel="${targetPanel}"]`);
        if (panel) {
          panel.classList.add('active');
        }
      });
    });
  }

  setupFormSubmission() {
    if (!this.form) return;

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();

      const formData = new FormData(this.form);
      const addToCartBtn = this.addToCartBtn;
      const originalText = addToCartBtn.querySelector('[data-add-to-cart-text]').textContent;

      // Update button state
      addToCartBtn.disabled = true;
      addToCartBtn.querySelector('[data-add-to-cart-text]').textContent = 'Adding...';

      // Submit to cart
      fetch('/cart/add.js', {
        method: 'POST',
        body: formData
      })
        .then(response => response.json())
        .then(data => {
          // Success - show notification or redirect
          this.showAddToCartSuccess();

          // Reset button
          addToCartBtn.disabled = false;
          addToCartBtn.querySelector('[data-add-to-cart-text]').textContent = originalText;

          // Update cart count if element exists
          this.updateCartCount();
        })
        .catch(error => {
          console.error('Error adding to cart:', error);

          // Reset button
          addToCartBtn.disabled = false;
          addToCartBtn.querySelector('[data-add-to-cart-text]').textContent = originalText;

          // Show error message
          this.showAddToCartError();
        });
    });
  }

  showAddToCartSuccess() {
    // Simple success notification
    const notification = document.createElement('div');
    notification.className = 'modern-product__notification modern-product__notification--success';
    notification.textContent = 'Product added to cart successfully!';
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #28a745;
      color: white;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      z-index: 10000;
      animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  showAddToCartError() {
    const notification = document.createElement('div');
    notification.className = 'modern-product__notification modern-product__notification--error';
    notification.textContent = 'Error adding product to cart. Please try again.';
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #dc3545;
      color: white;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      z-index: 10000;
      animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  updateCartCount() {
    // Update cart count in header if element exists
    fetch('/cart.js')
      .then(response => response.json())
      .then(cart => {
        const cartWrapper = document.querySelector('.header-clean__cart-wrapper');
        let cartCountElement = document.querySelector('.header-clean__cart-count');

        if (cart.item_count > 0) {
          // Create cart count element if it doesn't exist
          if (!cartCountElement) {
            cartCountElement = document.createElement('span');
            cartCountElement.className = 'header-clean__cart-count';
            cartWrapper.appendChild(cartCountElement);
          }

          // Update the count
          cartCountElement.textContent = cart.item_count;
          cartCountElement.classList.remove('header-clean__cart-count--empty');
        } else {
          // Remove cart count element when cart is empty
          if (cartCountElement) {
            cartCountElement.remove();
          }
        }
      })
      .catch(error => {
        console.error('Error updating cart count:', error);
      });
  }

  formatMoney(cents) {
    // Simple money formatting for Indian Rupees
    const rupees = (cents / 100).toFixed(2);
    return `₹ ${rupees}`;
  }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
  if (document.querySelector('[data-product-json]')) {
    new ModernProduct();
  }
});

// Add CSS animation for notifications
const notificationStyle = document.createElement('style');
notificationStyle.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
`;
document.head.appendChild(notificationStyle);