/**
 * Client-side image compression & validation helper.
 * Compresses selected image files to a crisp JPEG/WebP Data URL so they upload
 * reliably and persist safely in MongoDB Atlas even on ephemeral hosts like Render.
 */
export function compressImageToDataURL(file, maxWidth = 1080, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, GIF, WebP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image must be smaller than 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not process this image file.'));
      img.onload = () => {
        // Keep animated GIFs as-is if small enough
        if (file.type === 'image/gif' && file.size < 1.5 * 1024 * 1024) {
          resolve(event.target.result);
          return;
        }

        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function isValidImageUrl(url) {
  if (!url) return false;
  return (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('data:image/')
  );
}
