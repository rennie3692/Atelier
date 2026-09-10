import { UploadedImage } from '../types';

/**
 * Compresses an image file client-side using an off-screen HTML canvas.
 * Restricts max width and height to 1200px and targets under 800KB JPEG
 * to ensure mobile camera uploads do not trigger HTTP 413 payload errors.
 */
export async function compressImageFile(file: File): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error('Failed to read image file'));

    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to parse image element'));

      img.onload = () => {
        const MAX_DIMENSION = 1200;
        let width = img.width;
        let height = img.height;

        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Failed to acquire canvas 2D rendering context'));
          return;
        }

        // Fill canvas with white background (useful for transparent PNG croquis)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to JPEG with quality 0.82
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        let sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);

        // If still exceeding 800KB, drop quality slightly
        if (sizeKb > 800) {
          quality = 0.65;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        }

        resolve({
          id: 'img_' + Math.random().toString(36).substring(2, 9),
          name: file.name || 'garment-capture.jpg',
          dataUrl,
          mimeType: 'image/jpeg',
          sizeKb,
        });
      };

      img.src = reader.result as string;
    };

    reader.readAsDataURL(file);
  });
}
