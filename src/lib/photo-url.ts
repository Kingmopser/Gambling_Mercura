/** Stored photo paths are either a local file name, an absolute app path (seed portraits) or a Blob URL. */
export function photoUrl(path: string): string {
  if (path.startsWith("/") || path.startsWith("http://") || path.startsWith("https://")) return path;
  return `/api/files/photos/${path}`;
}
