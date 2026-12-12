import React, { useEffect, useRef, useState } from 'react';
import { Eraser, RotateCcw, Trash2, Clock, Sparkles } from 'lucide-react';
import { Player, SketchState, SketchStroke } from '../../types';
import { socket } from '../../socket';

interface SketchGameProps {
  sketch: SketchState;
  players: Player[];
  myPlayerId: string;
  isHost: boolean;
  onReturnLobby: () => void;
}

const PALETTE = [
  '#ffffff', '#94a3b8', '#0f172a', '#ef4444', '#f97316',
  '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899',
];

export const SketchGame: React.FC<SketchGameProps> = ({
  sketch,
  players,
  myPlayerId,
  isHost,
  onReturnLobby,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(5);
  const [isEraser, setIsEraser] = useState(false);
  const [strokes, setStrokes] = useState<SketchStroke[]>(sketch.strokes ?? []);
  const activeStrokeRef = useRef<SketchStroke | null>(null);
  const usedOneStrokeRef = useRef(false);

  const isDrawer = sketch.drawerId === myPlayerId;
  const canDraw = isDrawer && sketch.phase === 'drawing';

  // Sync strokes when round changes or server sends sync
  useEffect(() => {
    setStrokes(sketch.strokes ?? []);
    if (sketch.phase === 'choosing') {
      usedOneStrokeRef.current = false;
    }
  }, [sketch.phase, sketch.drawerId, sketch.round, sketch.strokes]);

  useEffect(() => {
    const onStroke = (stroke: SketchStroke) => {
      setStrokes((prev) => [...prev, stroke]);
    };
    const onClear = () => setStrokes([]);
    const onSync = (synced: SketchStroke[]) => setStrokes(synced);

    socket.on('sketch:stroke', onStroke);
    socket.on('sketch:clear', onClear);
    socket.on('sketch:strokes-sync', onSync);
    return () => {
      socket.off('sketch:stroke', onStroke);
      socket.off('sketch:clear', onClear);
      socket.off('sketch:strokes-sync', onSync);
    };
  }, []);

  // Redraw canvas whenever strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawList =
      sketch.chaosModifier === 'invisible-ink' && sketch.phase === 'drawing'
        ? strokes.slice(-2)
        : strokes;

    for (const s of drawList) {
      if (s.points.length === 0) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.isEraser ? '#090d16' : s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(s.points[0].x * canvas.width, s.points[0].y * canvas.height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * canvas.width, s.points[i].y * canvas.height);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x * canvas.width + 0.1, s.points[0].y * canvas.height + 0.1);
      }
      ctx.stroke();
    }
  }, [strokes, sketch.chaosModifier, sketch.phase]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    if (sketch.chaosModifier === 'one-stroke' && usedOneStrokeRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    const effectiveSize = sketch.chaosModifier === 'tiny-canvas' ? 2 : isEraser ? 16 : brushSize;
    const stroke: SketchStroke = {
      points: [pt],
      color,
      size: effectiveSize,
      isEraser,
    };
    activeStrokeRef.current = stroke;
    setStrokes((prev) => [...prev, stroke]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !activeStrokeRef.current) return;
    const pt = getNormalizedPoint(e);
    const current = activeStrokeRef.current;
    const last = current.points[current.points.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.004) return;
    current.points.push(pt);
    setStrokes((prev) => [...prev.slice(0, -1), { ...current, points: [...current.points] }]);
  };

  const handlePointerUp = () => {
    if (!activeStrokeRef.current) return;
    if (sketch.chaosModifier === 'one-stroke') {
      usedOneStrokeRef.current = true;
    }
    socket.emit('sketch:stroke', activeStrokeRef.current);
    activeStrokeRef.current = null;
  };

  if (sketch.phase === 'game-end') {
    const ranked = [...players].sort((a, b) => b.sessionScore - a.sessionScore);
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-center space-y-5">
        <h2 className="text-2xl font-bold text-white">Sketch & Guess Finished!</h2>
        <div className="max-w-sm mx-auto space-y-2">
          {ranked.map((p, i) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800"
            >
              <span className="text-sm font-medium text-white">
                #{i + 1} {p.name}
              </span>
              <span className="text-sm font-semibold text-sky-400">{p.sessionScore} pts</span>
            </div>
          ))}
        </div>
        {isHost && (
          <button
            type="button"
            onClick={onReturnLobby}
            className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            Back to Clubhouse
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-3 text-xs">
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
            Round {sketch.round}/{sketch.maxRounds}
          </span>
          <span className="text-slate-400">
            Drawer: <strong className="text-white">{sketch.drawerName}</strong>
          </span>
        </div>

        <div className="text-base sm:text-lg font-mono font-bold tracking-widest text-sky-400">
          {sketch.phase === 'choosing' ? 'CHOOSING WORD...' : sketch.maskedWord}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-amber-400">
          <Clock className="w-3.5 h-3.5" />
          {sketch.timeLeft}s
        </div>
      </div>

      {sketch.chaosModifier !== 'none' && sketch.phase === 'drawing' && (
        <div className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          Chaos Active: {sketch.chaosModifier.replace('-', ' ').toUpperCase()}
        </div>
      )}

      {/* Canvas Container */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#090d16] aspect-[4/3] sm:aspect-[16/10] w-full">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full touch-none ${canDraw ? 'cursor-crosshair' : 'cursor-default'}`}
        />

        {/* Word choice overlay for drawer */}
        {sketch.phase === 'choosing' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            {isDrawer && sketch.wordChoices ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">Choose a word to draw</h3>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {sketch.wordChoices.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => socket.emit('sketch:choose-word', w)}
                      className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-300">
                <strong>{sketch.drawerName}</strong> is picking a word...
              </p>
            )}
          </div>
        )}

        {/* Round-end overlay */}
        {sketch.phase === 'round-end' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center space-y-2">
            <span className="text-xs uppercase tracking-wider text-slate-400">The word was</span>
            <span className="text-2xl font-bold text-sky-400">{sketch.secretWord}</span>
          </div>
        )}
      </div>

      {/* Drawing toolbar (drawer only) */}
      {canDraw && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setIsEraser(false);
                }}
                className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                  !isEraser && color === c ? 'border-sky-400 scale-110' : 'border-slate-700'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {[3, 6, 12].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setBrushSize(sz);
                  setIsEraser(false);
                }}
                className={`px-2 py-1 rounded-lg text-xs font-mono border cursor-pointer ${
                  !isEraser && brushSize === sz
                    ? 'bg-slate-800 border-sky-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {sz}px
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsEraser((v) => !v)}
              className={`p-1.5 rounded-lg border cursor-pointer ${
                isEraser
                  ? 'bg-slate-800 border-sky-500 text-sky-400'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
              title="Eraser"
            >
              <Eraser className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => socket.emit('sketch:undo')}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              title="Undo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => socket.emit('sketch:clear')}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              title="Clear Canvas"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
