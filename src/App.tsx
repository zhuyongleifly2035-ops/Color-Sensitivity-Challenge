/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Timer, 
  RefreshCw, 
  Play, 
  Info, 
  ChevronRight, 
  CheckCircle2, 
  XCircle,
  Palette
} from 'lucide-react';

// --- Types ---
interface Color {
  h: number;
  s: number;
  l: number;
}

interface GameState {
  status: 'idle' | 'playing' | 'gameOver' | 'victory';
  score: number;
  level: number;
  timeLeft: number;
  baseColor: Color;
  targetColor: Color;
  targetIndex: number;
  gridSize: number;
}

// --- Constants ---
const INITIAL_TIME = 45; 
const GRID_SIZE = 5; 
const MIN_DELTA = 3.0; 
const INITIAL_DELTA = 20; 
const WIN_SCORE = 30; 

// --- Utils ---
const colorToCss = (c: Color) => `hsl(${c.h}, ${c.s}%, ${c.l}%)`;

const generateRandomColor = (): Color => ({
  h: Math.floor(Math.random() * 360),
  s: 40 + Math.floor(Math.random() * 40), // 40-80%
  l: 40 + Math.floor(Math.random() * 30), // 40-70%
});

const getTargetColor = (base: Color, level: number): Color => {
  // Delta decreases slower as level increases (0.4 instead of 0.5)
  const delta = Math.max(MIN_DELTA, INITIAL_DELTA - (level * 0.4));
  
  // Randomly decide which property to shift
  const property = Math.random() < 0.5 ? 'l' : (Math.random() < 0.5 ? 's' : 'h');
  const direction = Math.random() < 0.5 ? 1 : -1;
  
  const target = { ...base };
  
  if (property === 'h') {
    target.h = (target.h + delta * direction + 360) % 360;
  } else if (property === 's') {
    target.s = Math.min(100, Math.max(0, target.s + delta * direction));
  } else {
    target.l = Math.min(100, Math.max(0, target.l + delta * direction));
  }
  
  return target;
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    status: 'idle',
    score: 0,
    level: 1,
    timeLeft: INITIAL_TIME,
    baseColor: { h: 0, s: 0, l: 0 },
    targetColor: { h: 0, s: 0, l: 0 },
    targetIndex: -1,
    gridSize: GRID_SIZE,
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startNewRound = useCallback((currentLevel: number) => {
    const base = generateRandomColor();
    const target = getTargetColor(base, currentLevel);
    const index = Math.floor(Math.random() * (GRID_SIZE * GRID_SIZE));
    
    setGameState(prev => ({
      ...prev,
      baseColor: base,
      targetColor: target,
      targetIndex: index,
    }));
  }, []);

  const startGame = () => {
    const initialLevel = 1;
    setGameState({
      status: 'playing',
      score: 0,
      level: initialLevel,
      timeLeft: INITIAL_TIME,
      baseColor: { h: 0, s: 0, l: 0 },
      targetColor: { h: 0, s: 0, l: 0 },
      targetIndex: -1,
      gridSize: GRID_SIZE,
    });
    startNewRound(initialLevel);
  };

  const handleBlockClick = (index: number) => {
    if (gameState.status !== 'playing') return;

    if (index === gameState.targetIndex) {
      // Correct!
      const nextScore = gameState.score + 1;
      
      if (nextScore >= WIN_SCORE) {
        setGameState(prev => ({
          ...prev,
          score: nextScore,
          status: 'victory',
        }));
        if (timerRef.current) clearInterval(timerRef.current);
        return;
      }

      const nextLevel = gameState.level + 1;
      setGameState(prev => ({
        ...prev,
        score: nextScore,
        level: nextLevel,
        timeLeft: Math.min(INITIAL_TIME, prev.timeLeft + 2), // Bonus time
      }));
      startNewRound(nextLevel);
    } else {
      // Wrong!
      setGameState(prev => ({
        ...prev,
        timeLeft: Math.max(0, prev.timeLeft - 5), // Penalty
      }));
    }
  };

  // Timer logic
  useEffect(() => {
    if (gameState.status === 'playing') {
      timerRef.current = setInterval(() => {
        setGameState(prev => {
          if (prev.timeLeft <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return { ...prev, timeLeft: 0, status: 'gameOver' };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState.status]);

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#1A1A1A] font-sans selection:bg-[#5A5A40] selection:text-white">
      <main className="max-w-4xl mx-auto px-4 py-8 md:py-12 flex flex-col items-center">
        
        {/* Header Section */}
        <div className="w-full mb-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-[#E5E5E0]">
              <Palette className="w-6 h-6 text-[#5A5A40]" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold tracking-tight">色彩敏感度挑战</h1>
              <p className="text-xs text-[#8E8E85] uppercase tracking-widest font-medium">Color Sensitivity Challenge</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-col items-center px-6 py-2 bg-white rounded-2xl border border-[#E5E5E0] shadow-sm">
              <span className="text-[10px] uppercase tracking-tighter text-[#8E8E85] font-bold">Score</span>
              <span className="text-xl font-mono font-bold">{gameState.score}</span>
            </div>
            <div className={`flex flex-col items-center px-6 py-2 bg-white rounded-2xl border border-[#E5E5E0] shadow-sm transition-colors ${gameState.timeLeft < 10 ? 'border-red-200 bg-red-50' : ''}`}>
              <span className="text-[10px] uppercase tracking-tighter text-[#8E8E85] font-bold">Time</span>
              <div className="flex items-center gap-1">
                <Timer className={`w-4 h-4 ${gameState.timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-[#5A5A40]'}`} />
                <span className={`text-xl font-mono font-bold ${gameState.timeLeft < 10 ? 'text-red-600' : ''}`}>{gameState.timeLeft}s</span>
              </div>
            </div>
          </div>
        </div>

        {/* Game Area */}
        <div className="relative w-full aspect-square max-w-[500px] bg-white p-4 rounded-[32px] shadow-xl border border-[#E5E5E0]">
          <AnimatePresence mode="wait">
            {gameState.status === 'idle' && (
              <motion.div 
                key="idle"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
              >
                <div className="w-20 h-20 mb-6 rounded-full bg-[#F5F5F0] flex items-center justify-center">
                  <Play className="w-8 h-8 text-[#5A5A40] fill-[#5A5A40]" />
                </div>
                <h2 className="text-3xl font-serif mb-4">准备好测试你的眼力了吗？</h2>
                <p className="text-[#8E8E85] mb-8 max-w-xs">
                  在 5x5 的色块矩阵中，找出那个颜色略有不同的“异类”。难度随关卡递增，连续答对 {WIN_SCORE} 题即可通关。
                </p>
                <button 
                  onClick={startGame}
                  className="px-10 py-4 bg-[#5A5A40] text-white rounded-full font-bold shadow-lg hover:bg-[#4A4A30] transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2"
                >
                  开始挑战 <ChevronRight className="w-5 h-5" />
                </button>
              </motion.div>
            )}

            {gameState.status === 'playing' && (
              <motion.div 
                key="playing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-5 gap-2 h-full w-full"
              >
                {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
                  <motion.button
                    key={i}
                    whileHover={{ scale: 0.98 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleBlockClick(i)}
                    className="rounded-lg shadow-sm w-full h-full transition-shadow hover:shadow-md"
                    style={{ 
                      backgroundColor: i === gameState.targetIndex 
                        ? colorToCss(gameState.targetColor) 
                        : colorToCss(gameState.baseColor)
                    }}
                  />
                ))}
              </motion.div>
            )}

            {gameState.status === 'gameOver' && (
              <motion.div 
                key="gameOver"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
              >
                <XCircle className="w-16 h-16 text-red-400 mb-4" />
                <h2 className="text-3xl font-serif mb-2">挑战失败</h2>
                <div className="flex flex-col gap-1 mb-8">
                  <p className="text-5xl font-mono font-bold text-[#5A5A40]">{gameState.score}</p>
                  <p className="text-xs text-[#8E8E85] uppercase tracking-widest">Final Score</p>
                </div>
                <button 
                  onClick={startGame}
                  className="px-10 py-4 bg-[#5A5A40] text-white rounded-full font-bold shadow-lg hover:bg-[#4A4A30] transition-all flex items-center gap-2"
                >
                  再试一次 <RefreshCw className="w-5 h-5" />
                </button>
              </motion.div>
            )}

            {gameState.status === 'victory' && (
              <motion.div 
                key="victory"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
              >
                <div className="relative mb-6">
                  <Trophy className="w-20 h-20 text-yellow-500" />
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute inset-0 bg-yellow-400/20 rounded-full blur-xl"
                  />
                </div>
                <h2 className="text-3xl font-serif mb-2 text-[#5A5A40]">恭喜通关！</h2>
                <p className="text-[#8E8E85] mb-8">
                  你展现了卓越的色彩敏感度，成功通过了全部 {WIN_SCORE} 个关卡。
                </p>
                <button 
                  onClick={startGame}
                  className="px-10 py-4 bg-[#5A5A40] text-white rounded-full font-bold shadow-lg hover:bg-[#4A4A30] transition-all flex items-center gap-2"
                >
                  重新挑战 <RefreshCw className="w-5 h-5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Educational Info Section */}
        <div className="w-full mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-[#E5E5E0] shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-5 h-5 text-[#5A5A40]" />
              <h3 className="font-serif font-bold">色彩差异说明</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg shadow-inner" style={{ backgroundColor: colorToCss(gameState.baseColor) }} />
                  <span className="text-sm font-medium">基准色</span>
                </div>
                <div className="text-right font-mono text-xs text-[#8E8E85]">
                  H:{gameState.baseColor.h} S:{gameState.baseColor.s}% L:{gameState.baseColor.l}%
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg shadow-inner border-2 border-white" style={{ backgroundColor: colorToCss(gameState.targetColor) }} />
                  <span className="text-sm font-medium">目标色</span>
                </div>
                <div className="text-right font-mono text-xs text-[#8E8E85]">
                  H:{gameState.targetColor.h} S:{gameState.targetColor.s}% L:{gameState.targetColor.l}%
                </div>
              </div>
              <p className="text-xs text-[#8E8E85] leading-relaxed">
                艺术生需要识别极小范围内的 <span className="text-[#1A1A1A] font-bold">色相 (Hue)</span>、<span className="text-[#1A1A1A] font-bold">饱和度 (Saturation)</span> 或 <span className="text-[#1A1A1A] font-bold">明度 (Lightness)</span> 变化。当前难度等级：{gameState.level}。
              </p>
            </div>
          </div>

          <div className="bg-[#5A5A40] p-6 rounded-3xl text-white shadow-lg overflow-hidden relative">
            <div className="relative z-10">
              <h3 className="font-serif font-bold mb-4">进阶技巧</h3>
              <ul className="space-y-3 text-sm opacity-90">
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>不要盯着一个点看，尝试放松视线，让差异色块“跳”出来。</span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>注意屏幕亮度，过低或过高的亮度都会掩盖细微的明度差异。</span>
                </li>
                <li className="flex gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>错误点击会扣除 5 秒时间，保持冷静比速度更重要。</span>
                </li>
              </ul>
            </div>
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-16 text-center text-[#8E8E85] text-xs">
          <p>© 2026 色彩敏感度挑战 · 专为艺术生打造的视觉训练工具</p>
        </footer>
      </main>
    </div>
  );
}
