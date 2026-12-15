import { useEffect } from 'react';

const IMAGE_WRAPPER_SELECTOR =
  '[data-asset-wrapper], .asset-wrapper, .leaflet-tile-pane, .leaflet-marker-pane';

function isImageNode(node: EventTarget | null): boolean {
  if (!(node instanceof Element)) return false;
  if (node instanceof HTMLImageElement) return true;
  if (node instanceof HTMLCanvasElement) return true;
  if (node instanceof SVGImageElement) return true;
  return node.tagName.toLowerCase() === 'image';
}

function isProtectedImageTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (isImageNode(target)) return true;
  if (target.closest(IMAGE_WRAPPER_SELECTOR)) return true;
  return target.closest('img, canvas, svg image') !== null;
}

export function useAssetProtection(): void {
  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      if (isProtectedImageTarget(event.target)) {
        event.preventDefault();
      }
    };

    const handleDragStart = (event: DragEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (isImageNode(target) || target.closest('img')) {
        event.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
    };
  }, []);
}
