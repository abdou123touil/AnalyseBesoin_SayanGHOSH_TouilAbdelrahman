import { useRef, type PointerEvent } from 'react';
import { Button } from './TerrainUI';

export default function SignaturePad({ onSave, onEmpty }: { onSave: (value: string) => void; onEmpty: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawn = useRef(false);
  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - rect.x) * 350 / rect.width, (event.clientY - rect.y) * 180 / rect.height] as const;
  }
  return <>
    <canvas ref={ref} width={350} height={180} aria-label="Zone de signature"
      style={{ width: '100%', border: '1px solid #758e82', background: 'white', touchAction: 'none' }}
      onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const context = event.currentTarget.getContext('2d');
        context?.beginPath();
        context?.moveTo(...point(event));
      }}
      onPointerMove={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const context = event.currentTarget.getContext('2d');
        context?.lineTo(...point(event));
        context?.stroke();
        drawn.current = true;
      }} />
    <Button label="Effacer" secondary onPress={() => {
      ref.current?.getContext('2d')?.clearRect(0, 0, 350, 180);
      drawn.current = false;
    }} />
    <Button label="Enregistrer la signature" onPress={() => {
      if (drawn.current && ref.current) onSave(ref.current.toDataURL()); else onEmpty();
    }} />
  </>;
}
