if (!customElements.get('media-gallery')) {
  customElements.define(
    'media-gallery',
    class MediaGallery extends HTMLElement {
      constructor() {
        super();
        console.log('🎬 MediaGallery constructor called');
        this.elements = {
          liveRegion: this.querySelector('[id^="GalleryStatus"]'),
          viewer: this.querySelector('[id^="GalleryViewer"]'),
          thumbnails: this.querySelector('[id^="GalleryThumbnails"]'),
        };
        console.log('🔍 Gallery elements found:', {
          viewer: !!this.elements.viewer,
          thumbnails: !!this.elements.thumbnails,
          viewerImages: this.elements.viewer?.querySelectorAll('[data-media-id]').length || 0,
          thumbnailButtons: this.elements.thumbnails?.querySelectorAll('[data-target]').length || 0
        });

        this.mql = window.matchMedia('(min-width: 750px)');

        this.elements.viewer.addEventListener('slideChanged', debounce(this.onSlideChanged.bind(this), 500));

        // Ensure exactly one image has is-active on initialization
        this.initializeActiveMedia();

        this.attachThumbnailClickListeners();
        if (this.dataset.desktopLayout.includes('thumbnail') && this.mql.matches) this.removeListSemantic();

        // Watch for DOM changes in thumbnails and re-attach listeners
        if (this.elements.thumbnails) {
          const observer = new MutationObserver(() => {
            console.log('🔄 Thumbnails DOM changed, re-attaching listeners');
            this.attachThumbnailClickListeners();
          });
          observer.observe(this.elements.thumbnails, { childList: true, subtree: true });
        }

        console.log('✅ MediaGallery initialized successfully');
      }

      initializeActiveMedia() {
        console.log('🎯 Initializing active media');
        const allMedia = this.elements.viewer.querySelectorAll('[data-media-id]');
        const activeMedia = this.elements.viewer.querySelector('[data-media-id].is-active');

        // If no active media or multiple active media, fix it
        const activeCount = this.elements.viewer.querySelectorAll('[data-media-id].is-active').length;
        console.log(`📊 Active media count: ${activeCount}, Total media: ${allMedia.length}`);

        if (activeCount !== 1) {
          console.log('⚠️ Fixing active media state');
          // Remove all is-active classes
          allMedia.forEach(el => el.classList.remove('is-active'));
          // Add to first media item
          if (allMedia.length > 0) {
            allMedia[0].classList.add('is-active');
            console.log('✅ Set first media as active');
          }
        }
      }

      attachThumbnailClickListeners() {
        console.log('👆 Attaching click listeners');
        let thumbnailCount = 0;
        let viewerCount = 0;

        // Attach to thumbnails
        if (this.elements.thumbnails) {
          this.elements.thumbnails.querySelectorAll('[data-target]').forEach((mediaToSwitch) => {
            const button = mediaToSwitch.querySelector('button');
            if (button && !button.dataset.clickHandlerAttached) {
              button.dataset.clickHandlerAttached = 'true';
              thumbnailCount++;
              button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const targetId = mediaToSwitch.dataset.target;
                console.log('🖱️ Thumbnail clicked! Target:', targetId);
                this.setActiveMedia(targetId, false);
              });
            }
          });
        }

        // Attach to main gallery images
        if (this.elements.viewer) {
          this.elements.viewer.querySelectorAll('[data-media-id]').forEach((mediaItem) => {
            if (!mediaItem.dataset.clickHandlerAttached) {
              mediaItem.dataset.clickHandlerAttached = 'true';
              viewerCount++;

              // Make visually clickable
              const imgElement = mediaItem.querySelector('img');
              if (imgElement) {
                imgElement.style.cursor = 'pointer';
              }

              // Add click to the whole media item
              mediaItem.addEventListener('click', (e) => {
                // Allow modal opener to work normally
                if (e.target.closest('.product__modal-opener--image')) {
                  return;
                }

                e.preventDefault();
                e.stopPropagation();
                console.log('🖱️ Gallery image clicked! Media ID:', mediaItem.dataset.mediaId);
                this.setActiveMedia(mediaItem.dataset.mediaId, false);
              });
            }
          });
        }

        console.log(`✅ Attached ${thumbnailCount} thumbnail listeners, ${viewerCount} viewer listeners`);
      }

      onSlideChanged(event) {
        const thumbnail = this.elements.thumbnails.querySelector(
          `[data-target="${event.detail.currentElement.dataset.mediaId}"]`
        );
        this.setActiveThumbnail(thumbnail);
      }

      setActiveMedia(mediaId, prepend) {
        console.log('🎯 setActiveMedia called with:', mediaId);

        if (!this.elements.viewer) {
          console.error('❌ Viewer element not found!');
          return;
        }

        let activeMedia = this.elements.viewer.querySelector(`[data-media-id="${mediaId}"]`);

        // Fallback 1: Manual iteration
        if (!activeMedia) {
          console.warn('⚠️ Direct selector failed, trying manual iteration...');
          const allMedia = this.elements.viewer.querySelectorAll('[data-media-id]');
          for (const media of allMedia) {
            if (media.dataset.mediaId === mediaId) {
              activeMedia = media;
              console.log('✅ Found media via manual iteration');
              break;
            }
          }
        }

        // Fallback 2: Suffix matching
        if (!activeMedia) {
          console.warn('⚠️ Manual iteration failed, trying suffix matching...');
          const suffix = mediaId.split('-').pop();
          const allMedia = this.elements.viewer.querySelectorAll('[data-media-id]');
          for (const media of allMedia) {
            if (media.dataset.mediaId && media.dataset.mediaId.endsWith(`-${suffix}`)) {
              activeMedia = media;
              console.log('✅ Found media via suffix match:', media.dataset.mediaId);
              break;
            }
          }
        }

        if (!activeMedia) {
          console.error('❌ No media found for ID:', mediaId, 'Falling back to first media');
          activeMedia = this.elements.viewer.querySelector('[data-media-id]');
        }

        if (!activeMedia) {
          console.error('❌ Absolutely no media found in viewer!');
          return;
        }

        console.log('✅ activating media:', activeMedia.dataset.mediaId);

        // Force remove is-active from ALL media items
        const allMediaItems = this.elements.viewer.querySelectorAll('[data-media-id]');
        allMediaItems.forEach((element) => {
          element.classList.remove('is-active');
        });

        // Add is-active to the selected media
        activeMedia.classList.add('is-active');

        // Force a reflow
        void activeMedia.offsetHeight;

        if (prepend) {
          if (activeMedia.parentElement.firstChild !== activeMedia) {
            console.log('🔄 Prepending active media to start');
            activeMedia.parentElement.prepend(activeMedia);
          }

          if (this.elements.thumbnails) {
            const activeThumbnail = this.elements.thumbnails.querySelector(`[data-target="${mediaId}"]`);
            if (activeThumbnail && activeThumbnail.parentElement.firstChild !== activeThumbnail) {
              activeThumbnail.parentElement.prepend(activeThumbnail);
            }
          }

          if (this.elements.viewer.slider) this.elements.viewer.resetPages();

          // Re-attach click listeners after DOM changes
          this.attachThumbnailClickListeners();
        }

        this.preventStickyHeader();

        // Scroll into view logic
        window.setTimeout(() => {
          if (!this.mql.matches || this.elements.thumbnails) {
            activeMedia.parentElement.scrollTo({ left: activeMedia.offsetLeft });
          }

          // Ensure it's visible
          activeMedia.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
        });

        this.playActiveMedia(activeMedia);

        if (!this.elements.thumbnails) return;
        const activeThumbnail = this.elements.thumbnails.querySelector(`[data-target="${mediaId}"]`);
        this.setActiveThumbnail(activeThumbnail);
        if (activeThumbnail) {
          this.announceLiveRegion(activeMedia, activeThumbnail.dataset.mediaPosition);
        }
      }

      setActiveThumbnail(thumbnail) {
        if (!this.elements.thumbnails || !thumbnail) return;

        this.elements.thumbnails
          .querySelectorAll('button')
          .forEach((element) => element.removeAttribute('aria-current'));
        thumbnail.querySelector('button').setAttribute('aria-current', true);
        if (this.elements.thumbnails.isSlideVisible(thumbnail, 10)) return;

        this.elements.thumbnails.slider.scrollTo({ left: thumbnail.offsetLeft });
      }

      announceLiveRegion(activeItem, position) {
        const image = activeItem.querySelector('.product__modal-opener--image img');
        if (!image) return;
        image.onload = () => {
          this.elements.liveRegion.setAttribute('aria-hidden', false);
          this.elements.liveRegion.innerHTML = window.accessibilityStrings.imageAvailable.replace('[index]', position);
          setTimeout(() => {
            this.elements.liveRegion.setAttribute('aria-hidden', true);
          }, 2000);
        };
        image.src = image.src;
      }

      playActiveMedia(activeItem) {
        window.pauseAllMedia();
        const deferredMedia = activeItem.querySelector('.deferred-media');
        if (deferredMedia) deferredMedia.loadContent(false);
      }

      preventStickyHeader() {
        this.stickyHeader = this.stickyHeader || document.querySelector('sticky-header');
        if (!this.stickyHeader) return;
        this.stickyHeader.dispatchEvent(new Event('preventHeaderReveal'));
      }

      removeListSemantic() {
        if (!this.elements.viewer.slider) return;
        this.elements.viewer.slider.setAttribute('role', 'presentation');
        this.elements.viewer.sliderItems.forEach((slide) => slide.setAttribute('role', 'presentation'));
      }
    }
  );
}
