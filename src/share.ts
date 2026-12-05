import { toPng } from 'html-to-image';
import { serialize } from './engine/persistence';
import type { PartyState } from './engine/types';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Render a node to PNG and hand it to the OS share sheet (LINE on iPad).
 * Falls back to a plain download when file sharing is unavailable.
 */
export async function shareOrDownloadImage(
  node: HTMLElement,
  filename: string,
): Promise<'shared' | 'downloaded'> {
  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    backgroundColor: '#160f2e',
    cacheBust: true,
  });
  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'จับฉลากของขวัญปีใหม่' });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared'; // user closed the sheet
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

export function downloadJson(state: PartyState): void {
  downloadBlob(
    new Blob([serialize(state)], { type: 'application/json' }),
    'chalark-backup.json',
  );
}
