// Modern Categories Carousel Functionality
class CategoryCarousel {
  constructor(carouselName) {
    this.carouselName = carouselName;
    this.container = document.querySelector(`[data-carousel-container="${carouselName}"]`);
    this.track = document.querySelector(`[data-carousel-track="${carouselName}"]`);
    this.prevBtn = document.querySelector(`[data-carousel="${carouselName}"].categories-clean__carousel-prev`);
    this.nextBtn = document.querySelector(`[data-carousel="${carouselName}"].categories-clean__carousel-next`);
    
    if (!this.container || !this.track) return;
    
    this.items = this.track.querySelectorAll('.categories-clean__carousel-item');
    this.itemWidth = 250 + 24; // item width + gap
    this.currentIndex = 0;
    this.maxIndex = Math.max(0, this.items.length - this.getVisibleItems());
    
    this.init();
  }
  
  init() {
    this.updateButtons();
    this.bindEvents();
    this.handleResize();
  }
  
  getVisibleItems() {
    const containerWidth = this.container.offsetWidth;
    return Math.floor(containerWidth / this.itemWidth);
  }
  
  updateCarousel() {
    const translateX = -this.currentIndex * this.itemWidth;
    this.track.style.transform = `translateX(${translateX}px)`;
    this.updateButtons();
  }
  
  updateButtons() {
    if (this.prevBtn) {
      this.prevBtn.style.opacity = this.currentIndex === 0 ? '0.5' : '1';
      this.prevBtn.style.pointerEvents = this.currentIndex === 0 ? 'none' : 'auto';
    }
    
    if (this.nextBtn) {
      this.nextBtn.style.opacity = this.currentIndex >= this.maxIndex ? '0.5' : '1';
      this.nextBtn.style.pointerEvents = this.currentIndex >= this.maxIndex ? 'none' : 'auto';
    }
  }
  
  prev() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.updateCarousel();
    }
  }
  
  next() {
    if (this.currentIndex < this.maxIndex) {
      this.currentIndex++;
      this.updateCarousel();
    }
  }
  
  bindEvents() {
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => this.prev());
    }
    
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => this.next());
    }
    
    // Touch/swipe support
    let startX = 0;
    let isDragging = false;
    
    this.container.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      isDragging = true;
    });
    
    this.container.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
    });
    
    this.container.addEventListener('touchend', (e) => {
      if (!isDragging) return;
      isDragging = false;
      
      const endX = e.changedTouches[0].clientX;
      const diff = startX - endX;
      
      if (Math.abs(diff) > 50) {
        if (diff > 0) {
          this.next();
        } else {
          this.prev();
        }
      }
    });
  }
  
  handleResize() {
    window.addEventListener('resize', () => {
      this.maxIndex = Math.max(0, this.items.length - this.getVisibleItems());
      if (this.currentIndex > this.maxIndex) {
        this.currentIndex = this.maxIndex;
      }
      this.updateCarousel();
    });
  }
}

// Initialize carousels when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  // Initialize all carousels
  const carouselNames = ['handles', 'plywood', 'tiles', 'paints'];
  
  carouselNames.forEach(name => {
    new CategoryCarousel(name);
  });
  
  // Add smooth scroll behavior for category cards
  const categoryCards = document.querySelectorAll('.categories-clean__category-card');
  categoryCards.forEach(card => {
    card.addEventListener('click', function() {
      // Add click animation
      this.style.transform = 'scale(0.98)';
      setTimeout(() => {
        this.style.transform = '';
      }, 150);
    });
  });
  
  // Add hover effects for product cards
  const productCards = document.querySelectorAll('.categories-clean__product-card');
  productCards.forEach(card => {
    card.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-3px)';
    });
    
    card.addEventListener('mouseleave', function() {
      this.style.transform = '';
    });
  });
});
// 
Handle paint brand category card clicks
document.addEventListener('DOMContentLoaded', function() {
  const paintCategoryCards = document.querySelectorAll('.categories-clean__category-card[data-brand]');
  
  paintCategoryCards.forEach(card => {
    card.addEventListener('click', function(e) {
      e.preventDefault();
      
      const brandName = this.dataset.brand;
      const paintsSection = document.getElementById('paints-section');
      
      if (paintsSection) {
        // Scroll to paints section
        paintsSection.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start' 
        });
        
        // Wait for scroll to complete, then switch tab
        setTimeout(() => {
          // Find and click the corresponding brand tab
          const brandTab = document.querySelector(`[data-brand="${brandName}"]`);
          if (brandTab && brandTab.classList.contains('paint-brands-showcase__tab')) {
            brandTab.click();
          }
        }, 800);
      }
    });
  });
  
  // Handle header paints link
  const headerPaintsLink = document.querySelector('a[href="#paints-section"]');
  if (headerPaintsLink) {
    headerPaintsLink.addEventListener('click', function(e) {
      e.preventDefault();
      
      const paintsSection = document.getElementById('paints-section');
      if (paintsSection) {
        paintsSection.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start' 
        });
      }
    });
  }
});