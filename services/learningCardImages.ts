import { Directory, File, Paths } from 'expo-file-system';

const imagesDirectory = new Directory(Paths.document, 'learning-card-images');
const allowedExtensions = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']);

function getExtension(uri: string, mimeType?: string | null): string {
  const pathExtension = uri.split(/[?#]/, 1)[0]?.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  if (pathExtension && allowedExtensions.has(pathExtension)) return pathExtension;

  switch (mimeType?.toLowerCase()) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/heic':
      return 'heic';
    case 'image/heif':
      return 'heif';
    default:
      return 'img';
  }
}

export function storeLearningCardImage(
  sourceUri: string,
  fileId: string,
  mimeType?: string | null,
): string {
  if (!sourceUri.trim()) throw new Error('Choose a photo before saving this card.');
  if (!/^[\da-f-]{36}$/i.test(fileId)) throw new Error('The photo file ID is invalid.');

  imagesDirectory.create({ intermediates: true, idempotent: true });
  const destination = new File(imagesDirectory, `${fileId}.${getExtension(sourceUri, mimeType)}`);
  new File(sourceUri).copy(destination);
  return destination.uri;
}

export function isLocalLearningCardImageAvailable(uri: string): boolean {
  if (!uri.trim() || !/^(file|content):\/\//i.test(uri)) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export function deleteLearningCardImage(uri: string | null): void {
  if (!uri) return;
  const appImagePrefix = `${imagesDirectory.uri.replace(/\/+$/, '')}/`;
  if (!uri.startsWith(appImagePrefix)) return;
  const managedName = uri.slice(appImagePrefix.length);
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\.(jpg|jpeg|png|webp|heic|heif|img)$/i.test(managedName)) {
    return;
  }

  const image = new File(imagesDirectory, managedName);
  if (image.exists) image.delete();
}
