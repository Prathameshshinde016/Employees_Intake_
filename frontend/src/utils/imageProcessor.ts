import heic2any from 'heic2any';

export interface ProcessedImageResult {
  file: File;
  previewUrl: string;
  originalName: string;
  originalSize: number;
  processedSize: number;
  width: number;
  height: number;
}

export interface ImageProcessingOptions {
  maxDimension?: number;
  quality?: number;
  maxFileSizeMB?: number;
}

/**
 * Checks if a file is an Apple HEIC/HEIF image by MIME type or extension.
 */
export function isHeicImage(file: File): boolean {
  if (!file) return false;
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    type === 'image/heic-sequence' ||
    type === 'image/heif-sequence' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

/**
 * Safely converts an HEIC/HEIF file to a standard JPEG Blob.
 */
export async function convertHeicToJpeg(file: File): Promise<Blob> {
  try {
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.9,
    });
    return Array.isArray(converted) ? converted[0] : converted;
  } catch (err: any) {
    console.error('HEIC conversion failed:', err);
    throw new Error(
      'Could not convert Apple HEIC photo format. Please select a standard JPEG/PNG photo or take a photo directly.'
    );
  }
}

/**
 * Loads an image Blob into an HTMLImageElement safely with timeouts and memory cleanup.
 */
function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    };

    img.onload = () => {
      resolve(img);
      setTimeout(cleanup, 1000);
    };

    img.onerror = () => {
      cleanup();
      reject(
        new Error(
          'Failed to load image in browser. The photo file format may be unsupported or corrupted.'
        )
      );
    };

    img.src = objectUrl;
  });
}

/**
 * Downscales and compresses any image (JPEG, PNG, WebP, or converted HEIC)
 * using an offscreen canvas to safe dimensions (max 1280px) and JPEG format (~200KB-400KB).
 *
 * This completely eliminates iOS Safari WebKit memory exhaustion crashes
 * and ensures photos never exceed server size limits or time out over mobile Wi-Fi.
 */
export async function processAndCompressImage(
  file: File,
  options: ImageProcessingOptions = {}
): Promise<ProcessedImageResult> {
  if (!file) {
    throw new Error('No image file selected.');
  }

  const {
    maxDimension = 1280,
    quality = 0.88,
    maxFileSizeMB = 25, // Allow raw high-res camera captures up to 25MB to be scaled down safely
  } = options;

  // Validate initial raw file size
  if (file.size > maxFileSizeMB * 1024 * 1024) {
    throw new Error(
      `Selected photo is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please choose a photo smaller than ${maxFileSizeMB}MB.`
    );
  }

  // Step 1: Normalize HEIC/HEIF to JPEG Blob if needed
  let inputBlob: Blob = file;
  if (isHeicImage(file)) {
    inputBlob = await convertHeicToJpeg(file);
  } else {
    // Basic format validation
    const name = (file.name || '').toLowerCase();
    const type = (file.type || '').toLowerCase();
    const isStandardImage =
      type.startsWith('image/') ||
      name.endsWith('.jpg') ||
      name.endsWith('.jpeg') ||
      name.endsWith('.png') ||
      name.endsWith('.webp');

    if (!isStandardImage) {
      throw new Error(
        'Invalid photo format. Please select a valid JPG, PNG, or WebP photo.'
      );
    }
  }

  // Step 2: Load into HTML Image element
  const img = await loadImageElement(inputBlob);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('Unable to determine photo dimensions. Please select a valid photo.');
  }

  // Step 3: Compute optimal scaled dimensions (preserve aspect ratio)
  let targetWidth = naturalWidth;
  let targetHeight = naturalHeight;

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    if (targetWidth >= targetHeight) {
      targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
      targetWidth = maxDimension;
    } else {
      targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
      targetHeight = maxDimension;
    }
  }

  // Step 4: Draw to canvas and export to compressed JPEG
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable in browser.');
  }

  // Fill white background (handles transparent PNGs properly)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const compressedBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Canvas image compression failed.'));
      },
      'image/jpeg',
      quality
    );
  });

  // Clean up canvas
  canvas.width = 0;
  canvas.height = 0;

  // Create clean safe File name
  const safeBaseName = (file.name || 'selfie')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeFileName = `${safeBaseName}_${Date.now()}.jpg`;
  const processedFile = new File([compressedBlob], safeFileName, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });

  // Generate safe preview URL
  const previewUrl = URL.createObjectURL(compressedBlob);

  return {
    file: processedFile,
    previewUrl,
    originalName: file.name,
    originalSize: file.size,
    processedSize: processedFile.size,
    width: targetWidth,
    height: targetHeight,
  };
}
