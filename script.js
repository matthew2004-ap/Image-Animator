class ImageAnimator {
   constructor() {
      this.images = [];
      this.selectedImage = null;
      this.timeline = [];
      this.isPlaying = false;
      this.currentFrame = 0;

      this.canvas = document.getElementById('preview-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.canvas.width = 1920;
      this.canvas.height = 1080;

      this.initEventListeners();
   }

   initEventListeners() {
      // Upload zone
      const uploadZone = document.getElementById('uploadZone');
      const fileInput = document.getElementById('fileInput');

      uploadZone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

      uploadZone.addEventListener('dragover', (e) => {
         e.preventDefault();
         uploadZone.classList.add('dragover');
      });

      uploadZone.addEventListener('dragleave', () => {
         uploadZone.classList.remove('dragover');
      });

      uploadZone.addEventListener('drop', (e) => {
         e.preventDefault();
         uploadZone.classList.remove('dragover');
         this.handleFileSelect(e);
      });

      // Controls
      document.getElementById('duration').addEventListener('input', (e) => {
         document.getElementById('durationValue').textContent = e.target.value + 's';
      });

      document.getElementById('delay').addEventListener('input', (e) => {
         document.getElementById('delayValue').textContent = e.target.value + 's';
      });

      document.getElementById('applyAnimation').addEventListener('click', () => this.applyAnimation());
      document.getElementById('previewAnimation').addEventListener('click', () => this.previewAnimation());
      document.getElementById('addToTimeline').addEventListener('click', () => this.addToTimeline());

      // Timeline controls
      document.getElementById('playBtn').addEventListener('click', () => this.playTimeline());
      document.getElementById('pauseBtn').addEventListener('click', () => this.pauseTimeline());
      document.getElementById('stopBtn').addEventListener('click', () => this.stopTimeline());
      document.getElementById('clearTimeline').addEventListener('click', () => this.clearTimeline());
   }

   handleFileSelect(e) {
      const files = e.dataTransfer ? e.dataTransfer.files : e.target.files;

      Array.from(files).forEach(file => {
         if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
               const img = new Image();
               img.onload = () => {
                  this.images.push({
                     id: Date.now() + Math.random(),
                     name: file.name,
                     img: img,
                     src: event.target.result
                  });
                  this.renderImageList();
               };
               img.src = event.target.result;
            };
            reader.readAsDataURL(file);
         }
      });
   }

   renderImageList() {
      const list = document.getElementById('imageList');
      list.innerHTML = '';

      this.images.forEach(image => {
         const item = document.createElement('div');
         item.className = 'image-item';
         if (this.selectedImage && this.selectedImage.id === image.id) {
            item.classList.add('selected');
         }

         item.innerHTML = `
                <img src="${image.src}" class="image-thumb" alt="${image.name}">
                <span class="image-name">${image.name}</span>
                <button class="delete-btn" data-id="${image.id}">×</button>
            `;

         item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('delete-btn')) {
               this.selectImage(image);
            }
         });

         item.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteImage(image.id);
         });

         list.appendChild(item);
      });
   }

   selectImage(image) {
      this.selectedImage = image;
      this.renderImageList();
      this.drawImage(image.img);
      document.getElementById('canvasPlaceholder').classList.add('hidden');
   }

   deleteImage(id) {
      this.images = this.images.filter(img => img.id !== id);
      if (this.selectedImage && this.selectedImage.id === id) {
         this.selectedImage = null;
         this.clearCanvas();
      }
      this.renderImageList();
   }

   drawImage(img, alpha = 1, transform = {}) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.save();

      // Calculate scale to fit
      const scale = Math.min(
         this.canvas.width / img.width,
         this.canvas.height / img.height
      );

      const width = img.width * scale;
      const height = img.height * scale;
      const x = (this.canvas.width - width) / 2;
      const y = (this.canvas.height - height) / 2;

      this.ctx.globalAlpha = alpha;

      // Apply transforms
      this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);

      if (transform.rotate) {
         this.ctx.rotate(transform.rotate * Math.PI / 180);
      }

      if (transform.scale) {
         this.ctx.scale(transform.scale, transform.scale);
      }

      if (transform.translateX || transform.translateY) {
         this.ctx.translate(
            transform.translateX || 0,
            transform.translateY || 0
         );
      }

      if (transform.blur) {
         this.ctx.filter = `blur(${transform.blur}px)`;
      }

      this.ctx.drawImage(
         img,
         -width / 2,
         -height / 2,
         width,
         height
      );

      this.ctx.restore();
   }

   clearCanvas() {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      document.getElementById('canvasPlaceholder').classList.remove('hidden');
   }

   applyAnimation() {
      if (!this.selectedImage) {
         alert('Please select an image first!');
         return;
      }

      const animationType = document.getElementById('animationType').value;
      const duration = parseFloat(document.getElementById('duration').value);
      const delay = parseFloat(document.getElementById('delay').value);
      const easing = document.getElementById('easing').value;

      this.selectedImage.animation = {
         type: animationType,
         duration: duration,
         delay: delay,
         easing: easing
      };

      alert('Animation applied! Click "Preview" to see it or "Add to Timeline" to add it to the sequence.');
   }

   previewAnimation() {
      if (!this.selectedImage || !this.selectedImage.animation) {
         alert('Please select an image and apply an animation first!');
         return;
      }

      this.animateImage(this.selectedImage);
   }

   animateImage(imageData) {
      const { img, animation } = imageData;
      const startTime = Date.now();
      const duration = animation.duration * 1000;
      const delay = animation.delay * 1000;

      const animate = () => {
         const elapsed = Date.now() - startTime - delay;

         if (elapsed < 0) {
            requestAnimationFrame(animate);
            return;
         }

         const progress = Math.min(elapsed / duration, 1);
         const easedProgress = this.applyEasing(progress, animation.easing);

         const transform = this.getTransform(animation.type, easedProgress);
         this.drawImage(img, transform.alpha, transform);

         if (progress < 1) {
            requestAnimationFrame(animate);
         }
      };

      animate();
   }

   getTransform(type, progress) {
      const transform = { alpha: 1 };

      switch (type) {
         case 'fade':
            transform.alpha = progress;
            break;
         case 'slide-left':
            transform.translateX = -this.canvas.width * (1 - progress);
            break;
         case 'slide-right':
            transform.translateX = this.canvas.width * (1 - progress);
            break;
         case 'slide-up':
            transform.translateY = this.canvas.height * (1 - progress);
            break;
         case 'slide-down':
            transform.translateY = -this.canvas.height * (1 - progress);
            break;
         case 'zoom-in':
            transform.scale = progress;
            transform.alpha = progress;
            break;
         case 'zoom-out':
            transform.scale = 2 - progress;
            transform.alpha = progress;
            break;
         case 'rotate':
            transform.rotate = 360 * progress;
            transform.alpha = progress;
            break;
         case 'flip-x':
            transform.scale = Math.cos(progress * Math.PI);
            break;
         case 'flip-y':
            transform.scale = Math.cos(progress * Math.PI);
            break;
         case 'blur':
            transform.blur = 20 * (1 - progress);
            break;
         case 'ken-burns':
            transform.scale = 1 + 0.3 * progress;
            transform.translateX = 100 * progress;
            transform.translateY = -50 * progress;
            break;
      }

      return transform;
   }

   applyEasing(t, easing) {
      switch (easing) {
         case 'linear':
            return t;
         case 'ease-in':
            return t * t;
         case 'ease-out':
            return t * (2 - t);
         case 'ease-in-out':
            return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
         default:
            return t;
      }
   }

   addToTimeline() {
      if (!this.selectedImage || !this.selectedImage.animation) {
         alert('Please select an image and apply an animation first!');
         return;
      }

      this.timeline.push({
         id: Date.now() + Math.random(),
         image: this.selectedImage
      });

      this.renderTimeline();
   }

   renderTimeline() {
      const track = document.getElementById('timelineTrack');

      if (this.timeline.length === 0) {
         track.innerHTML = '<div class="timeline-placeholder">Add images with animations to build your sequence</div>';
         return;
      }

      track.innerHTML = '';

      this.timeline.forEach((item, index) => {
         const element = document.createElement('div');
         element.className = 'timeline-item';
         element.innerHTML = `
                <img src="${item.image.src}" class="timeline-thumb" alt="${item.image.name}">
                <div class="timeline-info">
                    <div>${item.image.animation.type}</div>
                    <div class="timeline-duration">${item.image.animation.duration}s</div>
                </div>
            `;

         element.addEventListener('click', () => {
            this.selectTimelineItem(index);
         });

         track.appendChild(element);
      });
   }

   selectTimelineItem(index) {
      const items = document.querySelectorAll('.timeline-item');
      items.forEach(item => item.classList.remove('active'));
      items[index].classList.add('active');
      this.currentFrame = index;
   }

   playTimeline() {
      if (this.timeline.length === 0) {
         alert('Timeline is empty! Add some images first.');
         return;
      }

      this.isPlaying = true;
      document.getElementById('playBtn').classList.add('playing');
      this.playNextFrame(0);
   }

   playNextFrame(index) {
      if (!this.isPlaying || index >= this.timeline.length) {
         this.isPlaying = false;
         document.getElementById('playBtn').classList.remove('playing');
         return;
      }

      const item = this.timeline[index];
      this.selectTimelineItem(index);
      this.animateImage(item.image);

      setTimeout(() => {
         this.playNextFrame(index + 1);
      }, (item.image.animation.duration + item.image.animation.delay) * 1000);
   }

   pauseTimeline() {
      this.isPlaying = false;
      document.getElementById('playBtn').classList.remove('playing');
   }

   stopTimeline() {
      this.isPlaying = false;
      this.currentFrame = 0;
      this.clearCanvas();
      document.getElementById('playBtn').classList.remove('playing');
   }

   clearTimeline() {
      if (confirm('Clear the entire timeline?')) {
         this.timeline = [];
         this.renderTimeline();
         this.stopTimeline();
      }
   }
}

// Initialize the animator
const animator = new ImageAnimator();
