// Paint Brands Showcase Functionality
class PaintBrandsShowcase {
  constructor() {
    this.tabs = document.querySelectorAll('.paint-brands-showcase__tab');
    this.contents = document.querySelectorAll('.paint-brands-showcase__content');
    this.productButtons = document.querySelectorAll('.paint-brands-showcase__product-btn');
    
    this.init();
  }
  
  init() {
    this.setupTabs();
    this.setupProductButtons();
    this.setupImageErrorHandling();
  }
  
  setupTabs() {
    this.tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const brandName = tab.dataset.brand;
        this.switchTab(brandName);
      });
    });
  }
  
  switchTab(brandName) {
    // Remove active class from all tabs and contents
    this.tabs.forEach(tab => tab.classList.remove('active'));
    this.contents.forEach(content => content.classList.remove('active'));
    
    // Add active class to selected tab and content
    const selectedTab = document.querySelector(`[data-brand="${brandName}"]`);
    const selectedContent = document.querySelector(`[data-content="${brandName}"]`);
    
    if (selectedTab && selectedContent) {
      selectedTab.classList.add('active');
      selectedContent.classList.add('active');
      
      // Smooth scroll to content
      selectedContent.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  }
  
  setupProductButtons() {
    this.productButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const productCard = e.target.closest('.paint-brands-showcase__product');
        const productName = productCard.querySelector('.paint-brands-showcase__product-name').textContent;
        
        // Add click animation
        button.style.transform = 'scale(0.95)';
        setTimeout(() => {
          button.style.transform = '';
        }, 150);
        
        // Handle product view (you can customize this)
        this.handleProductView(productName, productCard);
      });
    });
  }
  
  handleProductView(productName, productCard) {
    // Extract product information
    const productInfo = {
      name: productCard.querySelector('.paint-brands-showcase__product-name').textContent,
      features: productCard.querySelector('.paint-brands-showcase__product-features').textContent,
      price: productCard.querySelector('.paint-brands-showcase__product-price').textContent,
      image: productCard.querySelector('.paint-brands-showcase__product-image img').src,
      badge: productCard.querySelector('.paint-brands-showcase__product-badge')?.textContent || ''
    };
    
    // Show product modal or redirect to product page
    this.showProductModal(productInfo);
  }
  
  showProductModal(productInfo) {
    // Create modal HTML
    const modalHTML = `
      <div class="paint-product-modal" id="paintProductModal">
        <div class="paint-product-modal__overlay"></div>
        <div class="paint-product-modal__content">
          <button class="paint-product-modal__close">&times;</button>
          <div class="paint-product-modal__body">
            <div class="paint-product-modal__image">
              <img src="${productInfo.image}" alt="${productInfo.name}">
              ${productInfo.badge ? `<div class="paint-product-modal__badge">${productInfo.badge}</div>` : ''}
            </div>
            <div class="paint-product-modal__info">
              <h3 class="paint-product-modal__title">${productInfo.name}</h3>
              <p class="paint-product-modal__features">${productInfo.features}</p>
              <div class="paint-product-modal__price">${productInfo.price}</div>
              <div class="paint-product-modal__actions">
                <button class="paint-product-modal__btn paint-product-modal__btn--primary">Request Quote</button>
                <button class="paint-product-modal__btn paint-product-modal__btn--secondary">Contact Us</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    
    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Add modal styles
    this.addModalStyles();
    
    // Setup modal events
    this.setupModalEvents();
    
    // Show modal
    setTimeout(() => {
      document.getElementById('paintProductModal').classList.add('active');
    }, 10);
  }
  
  addModalStyles() {
    if (document.getElementById('paintModalStyles')) return;
    
    const styles = `
      <style id="paintModalStyles">
        .paint-product-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 10000;
          opacity: 0;
          visibility: hidden;
          transition: all 0.3s ease;
        }
        
        .paint-product-modal.active {
          opacity: 1;
          visibility: visible;
        }
        
        .paint-product-modal__overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(5px);
        }
        
        .paint-product-modal__content {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: white;
          border-radius: 12px;
          max-width: 600px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
        }
        
        .paint-product-modal__close {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: none;
          border: none;
          font-size: 2rem;
          cursor: pointer;
          color: #666;
          z-index: 1;
        }
        
        .paint-product-modal__body {
          padding: 2rem;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2rem;
          align-items: start;
        }
        
        .paint-product-modal__image {
          position: relative;
        }
        
        .paint-product-modal__image img {
          width: 100%;
          height: 200px;
          object-fit: cover;
          border-radius: 8px;
        }
        
        .paint-product-modal__badge {
          position: absolute;
          top: 0.5rem;
          right: 0.5rem;
          background: #FFA500;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .paint-product-modal__title {
          font-size: 1.5rem;
          font-weight: 600;
          color: #1a1a1a;
          margin-bottom: 1rem;
        }
        
        .paint-product-modal__features {
          color: #666;
          margin-bottom: 1rem;
          line-height: 1.5;
        }
        
        .paint-product-modal__price {
          font-size: 1.3rem;
          font-weight: 700;
          color: #FFA500;
          margin-bottom: 2rem;
        }
        
        .paint-product-modal__actions {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        
        .paint-product-modal__btn {
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          border: 2px solid #FFA500;
        }
        
        .paint-product-modal__btn--primary {
          background: #FFA500;
          color: white;
        }
        
        .paint-product-modal__btn--primary:hover {
          background: #FF8C00;
          border-color: #FF8C00;
        }
        
        .paint-product-modal__btn--secondary {
          background: white;
          color: #FFA500;
        }
        
        .paint-product-modal__btn--secondary:hover {
          background: #FFA500;
          color: white;
        }
        
        @media (max-width: 768px) {
          .paint-product-modal__body {
            grid-template-columns: 1fr;
            gap: 1rem;
            padding: 1.5rem;
          }
          
          .paint-product-modal__content {
            width: 95%;
          }
        }
      </style>
    `;
    
    document.head.insertAdjacentHTML('beforeend', styles);
  }
  
  setupModalEvents() {
    const modal = document.getElementById('paintProductModal');
    const closeBtn = modal.querySelector('.paint-product-modal__close');
    const overlay = modal.querySelector('.paint-product-modal__overlay');
    const quoteBtn = modal.querySelector('.paint-product-modal__btn--primary');
    const contactBtn = modal.querySelector('.paint-product-modal__btn--secondary');
    
    // Close modal events
    const closeModal = () => {
      modal.classList.remove('active');
      setTimeout(() => {
        modal.remove();
      }, 300);
    };
    
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);
    
    // Action buttons
    quoteBtn.addEventListener('click', () => {
      // Redirect to quote page or show quote form
      window.location.href = '/pages/quote-request';
    });
    
    contactBtn.addEventListener('click', () => {
      // Redirect to contact page
      window.location.href = '/pages/contact';
    });
    
    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
      }
    });
  }
  
  setupImageErrorHandling() {
    const images = document.querySelectorAll('.paint-brands-showcase__product-image img');
    
    images.forEach(img => {
      img.addEventListener('error', () => {
        // Replace with placeholder if image fails to load
        const brandName = img.closest('.paint-brands-showcase__content').dataset.content;
        const productName = img.closest('.paint-brands-showcase__product').querySelector('.paint-brands-showcase__product-name').textContent;
        
        // Create placeholder based on brand colors
        const brandColors = {
          'asian-paints': '#FF6B35',
          'berger-paints': '#4CAF50',
          'nerolac-paints': '#2196F3',
          'birla-paints': '#FF9800'
        };
        
        const color = brandColors[brandName] || '#FFA500';
        const encodedName = encodeURIComponent(productName);
        
        img.src = `https://via.placeholder.com/300x300/${color.substring(1)}/white?text=${encodedName}`;
      });
    });
  }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  if (document.querySelector('.paint-brands-showcase')) {
    const showcase = new PaintBrandsShowcase();
    
    // Handle anchor links from URL
    const hash = window.location.hash.substring(1);
    if (hash && ['asian-paints', 'berger-paints', 'nerolac-paints', 'birla-paints'].includes(hash)) {
      setTimeout(() => {
        showcase.switchTab(hash);
      }, 100);
    }
  }
});

// Add smooth scrolling for anchor links
document.addEventListener('click', function(e) {
  if (e.target.matches('a[href^="#"]')) {
    e.preventDefault();
    const target = document.querySelector(e.target.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }
});