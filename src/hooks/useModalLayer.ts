import { useEffect, useId, useRef, useState } from 'react';
import {
  dismissModalLayer,
  pushModalLayer,
  updateModalLayerClose,
} from '../lib/modalStack.ts';

export function useModalLayer(
  open: boolean,
  idPrefix: string,
  onClose: () => void
): { zIndex: number; handleClose: () => void; dismissForNavigation: () => void } {
  const reactId = useId();
  const layerId = `${idPrefix}-${reactId}`;
  const [zIndex, setZIndex] = useState(600);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    updateModalLayerClose(layerId, () => onCloseRef.current());
  }, [onClose, layerId]);

  useEffect(() => {
    if (!open) return;
    const layerZ = pushModalLayer(layerId, () => onCloseRef.current());
    setZIndex(layerZ);
    return () => {
      dismissModalLayer(layerId, { skipHistoryBack: true });
    };
  }, [open, layerId]);

  const handleClose = () => {
    dismissModalLayer(layerId);
    onCloseRef.current();
  };

  const dismissForNavigation = () => {
    dismissModalLayer(layerId, { skipHistoryBack: true });
    onCloseRef.current();
  };

  return { zIndex, handleClose, dismissForNavigation };
}
