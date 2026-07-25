import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const COLORS = ['#C9A24B', '#E3C476', '#8C6FE0', '#F2EADB', '#6D4AC4'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  rotate: number;
}

function makePieces(): Piece[] {
  return Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.4,
    duration: 1.5 + Math.random() * 1.1,
    color: COLORS[i % COLORS.length],
    size: 5 + Math.random() * 6,
    rotate: Math.random() * 360,
  }));
}

/**
 * Confetti bằng CSS thuần. Không chạy khi người dùng yêu cầu giảm chuyển động.
 */
export function Confetti({ active, onDone }: { active: boolean; onDone?: () => void }) {
  const reduced = useReducedMotion();
  const [pieces, setPieces] = useState<Piece[] | null>(null);

  useEffect(() => {
    if (!active) return undefined;
    if (reduced) {
      onDone?.();
      return undefined;
    }
    // Sinh lại mỗi lần bật để hình ảnh không lặp y nguyên.
    setPieces(makePieces());
    const timer = window.setTimeout(() => {
      setPieces(null);
      onDone?.();
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [active, reduced, onDone]);

  if (!pieces || reduced) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      <style>{`@keyframes tarot-fall{0%{transform:translateY(-12vh) rotate(0deg);opacity:1}100%{transform:translateY(105vh) rotate(540deg);opacity:0}}`}</style>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          style={{
            position: 'absolute',
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size * 1.8,
            background: piece.color,
            borderRadius: 2,
            transform: `rotate(${piece.rotate}deg)`,
            animation: `tarot-fall ${piece.duration}s ease-in ${piece.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
