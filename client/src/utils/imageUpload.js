const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_AVATAR_SOURCE_BYTES = 5 * 1024 * 1024;
const MAX_LISTING_SOURCE_BYTES = 8 * 1024 * 1024;
const AVATAR_SIZE_PX = 320;
const MAX_AVATAR_DATA_URL_LENGTH = 340_000;
const MAX_LISTING_WIDTH_PX = 1200;
const MAX_LISTING_HEIGHT_PX = 900;
const MAX_LISTING_DATA_URL_LENGTH = 380_000;

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = src;
  });
}

function encodeCanvas(canvas, initialQuality = 0.85, maxLen = MAX_AVATAR_DATA_URL_LENGTH) {
  let dataUrl = canvas.toDataURL('image/webp', initialQuality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', initialQuality);
  }
  if (dataUrl.length > maxLen) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.65);
  }
  if (dataUrl.length > maxLen) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.5);
  }
  if (dataUrl.length > maxLen) {
    throw new Error('Compressed image is still too large. Please try a smaller photo.');
  }
  return dataUrl;
}

export async function processAvatarFile(file) {
  if (!file) {
    throw new Error('Please choose an image file.');
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
  }
  if (file.size > MAX_AVATAR_SOURCE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIZE_PX;
    canvas.height = AVATAR_SIZE_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser does not support image resizing.');
    }

    // Center-crop source image into a crisp square
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX);

    return encodeCanvas(canvas, 0.85, MAX_AVATAR_DATA_URL_LENGTH);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function processListingPhotoFile(file) {
  if (!file) {
    throw new Error('Please choose an image file.');
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(`${file.name}: please upload JPG, PNG, WebP, or GIF images only.`);
  }
  if (file.size > MAX_LISTING_SOURCE_BYTES) {
    throw new Error(`${file.name}: each photo must be 8 MB or smaller.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(
      1,
      MAX_LISTING_WIDTH_PX / img.naturalWidth,
      MAX_LISTING_HEIGHT_PX / img.naturalHeight
    );
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser does not support image resizing.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return encodeCanvas(canvas, 0.78, MAX_LISTING_DATA_URL_LENGTH);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
