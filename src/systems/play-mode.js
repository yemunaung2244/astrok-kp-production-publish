export const isPlayStoreBuild = import.meta.env?.VITE_PLAY_STORE_BUILD === '1';

export function hasAndroidBridge() {
  return typeof window !== 'undefined' && typeof window.AstroKAndroid?.sharePdfBase64 === 'function';
}

export async function sharePdfViaAndroidBridge(blob, filename) {
  if (!hasAndroidBridge() || !blob) return false;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  window.AstroKAndroid.sharePdfBase64(filename, btoa(binary));
  return true;
}
