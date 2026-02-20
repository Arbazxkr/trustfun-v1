import React, { useEffect, useRef, useState, Suspense } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../services/apiClient.js';
import { useUserStore, useWalletStore } from '../store';
import * as THREE from 'three';
const spaceBg = '/space_background.PNG';
const birdImgUrl = '/dynamite_bird.PNG';

// Inline Starfield Background Component
function TrustfunFlappyBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 120;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const setSize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    setSize();
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    // Starfield layers
    const starsGroup = new THREE.Group();
    scene.add(starsGroup);

    const makeStarLayer = (count, spreadXY, size, colorHex, opacity, zMin, zMax) => {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        positions[ix] = (Math.random() - 0.5) * spreadXY;
        positions[ix + 1] = (Math.random() - 0.5) * spreadXY;
        const z = zMin + Math.random() * (zMax - zMin);
        positions[ix + 2] = z;
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        color: colorHex,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        sizeAttenuation: true
      });
      const points = new THREE.Points(geometry, material);
      return { geometry, material, points };
    };

    const near = makeStarLayer(1200, 1600, 0.9, 0x88e5ff, 0.95, -240, -140);
    const mid = makeStarLayer(1800, 2000, 0.7, 0xffffff, 0.8, -300, -200);
    const far = makeStarLayer(2200, 2600, 0.5, 0xbad7ff, 0.6, -360, -260);
    starsGroup.add(near.points);
    starsGroup.add(mid.points);
    starsGroup.add(far.points);

    const sparkles = makeStarLayer(160, 1600, 1.0, 0xa0ffff, 0.9, -220, -180);
    starsGroup.add(sparkles.points);

    // Pointer-driven parallax
    let targetRotX = 0;
    let targetRotY = 0;
    const onMouseMove = (e) => {
      const mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      const mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mouseX * 0.15;
      targetRotX = mouseY * 0.1;
    };
    const onTouchMove = (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      const mouseX = (t.clientX / window.innerWidth) * 2 - 1;
      const mouseY = (t.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mouseX * 0.15;
      targetRotX = mouseY * 0.1;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    let t = 0;
    const animate = () => {
      t += 0.005;
      starsGroup.rotation.y += 0.0008;
      starsGroup.rotation.x += 0.0004;
      starsGroup.rotation.y += (targetRotY - starsGroup.rotation.y) * 0.02;
      starsGroup.rotation.x += (targetRotX - starsGroup.rotation.x) * 0.02;
      sparkles.material.size = 2.2 + Math.sin(t * 3.0) * 0.6;
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(animate);

    window.addEventListener('resize', setSize);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', setSize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      [near, mid, far, sparkles].forEach(layer => {
        starsGroup.remove(layer.points);
        layer.geometry.dispose();
        layer.material.dispose();
      });
      scene.remove(starsGroup);
      renderer.dispose();
      try { container.removeChild(renderer.domElement); } catch { }
    };
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true" />
  );
}
const pillImgUrl = '/pill.PNG';
const solLogo = '/solana-sol-logo.svg';
const shockImg = '/shock.png';
import AnimatedRobotR1 from '../components/AnimatedRobotR1.jsx';
// Local meme sound (bundled). If you rename the file, update this import path.

/**
 * Trustfun  - Flappy-style game
 * Plain HTML5 Canvas game logic (no external engine) embedded in React page.
 */
export default function TrustfunFlappy() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [typingText, setTypingText] = useState('');
  const typingRef = useRef({ step: 0, idx: 0, timer: null });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const user = useUserStore(state => state.user);
  const { wallet, isConnected } = useWalletStore();
  // Per-identity local high score storage to avoid leaking scores across accounts
  const identity = (user && (user.id || user._id)) || wallet || 'anon';
  const storageKey = `tf-flappy-highscore:${identity}`;
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem(storageKey) || 0));
  const submittedBestRef = useRef(false);

  // Fullscreen policy: mobile must be fullscreen to play
  const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const [simulateFullscreen, setSimulateFullscreen] = useState(false);

  // Assets
  const birdImageRef = useRef(null);
  const pillImageRef = useRef(null);
  const bgImageRef = useRef(null);
  const solImageRef = useRef(null);
  const shockImageRef = useRef(null);
  const deathAudioRef = useRef(null);
  const deathStopTimerRef = useRef(null);

  // Game state refs (to avoid re-renders)
  const rafRef = useRef(null);
  const timeRef = useRef(0);
  const pixelRatioRef = useRef(1);
  const ctxRef = useRef(null);
  const stateRef = useRef({
    width: 0,
    height: 0,
    bird: { x: 120, y: 200, vy: 0, r: 32 },
    gravity: 0.35,
    flap: -6.2,
    speed: 1.9,
    speedIncrease: 0.0006,
    pipes: [],
    pipeGap: 180,
    pipeInterval: 1500, // ms
    lastPipeTime: 0,
    bgOffset: 0,
    score: 0,
    passedIndex: 0,
    alive: false,
    invulnUntil: 0,
    hasPlayedDeathSound: false,
    shieldLevel: 0,
  });

  // Simple WebAudio beeps
  const audioCtxRef = useRef(null);
  function playBeep(freq = 600, dur = 0.07, type = 'sine', vol = 0.05) {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq; o.type = type;
      g.gain.value = vol;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch { }
  }

  // Create a short, sharp death sound using Web Audio API
  function playDeathSound() {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;

      // Quick descending beep
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(400, now);
      oscillator.frequency.exponentialRampToValueAtTime(200, now + 0.5);

      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(now);
      oscillator.stop(now + 0.5);

      console.log('💥 Short death sound playing');
    } catch (error) {
      console.error('❌ Death sound error:', error);
      // Fallback to simple beep
      playBeep(220, 0.2, 'sine', 0.15);
    }
  }

  // Helpers
  const preload = () => new Promise((resolve) => {
    const bird = new Image(); bird.src = birdImgUrl; bird.onload = () => { birdImageRef.current = bird; maybeDone(); };
    const pill = new Image(); pill.src = pillImgUrl; pill.onload = () => { pillImageRef.current = pill; maybeDone(); };
    const bg = new Image(); bg.src = spaceBg; bg.onload = () => { bgImageRef.current = bg; maybeDone(); };
    const sol = new Image(); sol.src = solLogo; sol.onload = () => { solImageRef.current = sol; maybeDone(); };
    const shock = new Image(); shock.src = shockImg; shock.onload = () => { shockImageRef.current = shock; maybeDone(); };
    let loaded = 0;
    function maybeDone() { loaded += 1; if (loaded === 5) resolve(); }
  });

  // Start generation flow
  async function handleGenerate() {
    // Enforce fullscreen on mobile before starting
    if (isMobileDevice && !(document.fullscreenElement || simulateFullscreen)) {
      await ensureFullscreen();
      if (!(document.fullscreenElement || simulateFullscreen)) {
        return; // still not fullscreen; do not start
      }
    }
    // Demo mode: allow play even with no wallet. Only Google-signed users can submit to leaderboard.
    const hasOAuth = Boolean(user && (user._id || user.id));
    const hasWallet = Boolean(wallet || isConnected);
    if (!hasWallet) {
      toast('Demo mode: connect wallet and Sign in with Google to compete on the weekly leaderboard.', {
        icon: '🎮',
        duration: 4000,
      });
    }
    setIsGenerating(true);
    await preload();
    // Simulate 3–5s radar scan with typewriter
    const lines = ['Scanning Solana Metaverse...', 'Locating Competitors...', 'Loading Sequence...'];
    await new Promise((resolve) => {
      const state = typingRef.current; state.step = 0; state.idx = 0;
      const tick = () => {
        const current = lines[state.step] || '';
        setTypingText(current.slice(0, state.idx));
        state.idx += 1;
        const doneLine = state.idx > current.length;
        if (doneLine) {
          state.step += 1; state.idx = 0;
          if (state.step >= lines.length) {
            state.timer = setTimeout(() => { clearTimeout(state.timer); resolve(); }, 800);
            return;
          }
          state.timer = setTimeout(tick, 500);
          return;
        }
        state.timer = setTimeout(tick, 28 + Math.random() * 22);
      };
      tick();
    });
    setIsGenerating(false);
    // enter fullscreen
    try {
      if (containerRef.current && containerRef.current.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch { }
    startGame();
  }

  async function ensureFullscreen() {
    try {
      const el = containerRef.current;
      if (el && el.requestFullscreen) {
        await el.requestFullscreen();
        return true;
      }
    } catch { }
    // Fallback for iOS Safari or when Fullscreen API isn't available
    try {
      setSimulateFullscreen(true);
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      return true;
    } catch { }
    return false;
  }

  function resizeCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    pixelRatioRef.current = dpr;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    const s = stateRef.current;
    s.width = canvas.width; s.height = canvas.height;
  }

  function startGame() {
    setIsPlaying(true); setIsGameOver(false); setScore(0);
    const s = stateRef.current;
    // Ensure any previous death audio is stopped
    try {
      if (deathStopTimerRef.current) { clearTimeout(deathStopTimerRef.current); deathStopTimerRef.current = null; }
      const a = deathAudioRef.current; if (a) { a.pause(); a.currentTime = 0; }
    } catch { }
    s.bird.y = Math.max(80 * pixelRatioRef.current, s.height * 0.4);
    s.bird.vy = 0;
    s.pipes = []; s.score = 0; s.passedIndex = 0; s.speed = 1.9 * pixelRatioRef.current; s.lastPipeTime = 0; s.bgOffset = 0; s.alive = true; s.hasPlayedDeathSound = false; s.invulnUntil = 0; s.shieldLevel = 0;
    s.boosts = []; s.lastBoostTime = 0; s.shield = false;
    cancelAnimationFrame(rafRef.current);
    timeRef.current = performance.now();
    gameLoop();
  }

  function resetGameToDefault() {
    // Exit fullscreen if in fullscreen
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen();
    }
    if (simulateFullscreen) {
      setSimulateFullscreen(false);
    }

    // Reset game state to default (not playing, not game over)
    setIsPlaying(false);
    setIsGameOver(false);
    setScore(0);

    // Reset game state refs
    const s = stateRef.current;
    s.bird.y = Math.max(80 * pixelRatioRef.current, s.height * 0.4);
    s.bird.vy = 0;
    s.pipes = [];
    s.score = 0;
    s.passedIndex = 0;
    s.speed = 1.9 * pixelRatioRef.current;
    s.lastPipeTime = 0;
    s.bgOffset = 0;
    s.alive = false;
    s.hasPlayedDeathSound = false;
    s.invulnUntil = 0;
    s.shieldLevel = 0;
    s.boosts = [];
    s.lastBoostTime = 0;
    s.shield = false;

    // Stop any ongoing game loop
    cancelAnimationFrame(rafRef.current);

    // Stop any death audio
    try {
      if (deathStopTimerRef.current) {
        clearTimeout(deathStopTimerRef.current);
        deathStopTimerRef.current = null;
      }
      const a = deathAudioRef.current;
      if (a) {
        a.pause();
        a.currentTime = 0;
      }
    } catch { }
  }

  function respawnWithShield() {
    const s = stateRef.current;
    const now = timeRef.current;

    // Use one shield level for respawn
    s.shieldLevel = Math.max(0, s.shieldLevel - 1);

    // Respawn at center
    s.bird.x = 120;
    s.bird.y = s.height / 2;
    s.bird.vy = 0;

    // 2 seconds of invincibility
    s.invulnUntil = now + 2000;

    // Play shield sound
    playBeep(980, 0.15, 'triangle', 0.1);

    // Visual feedback - brief flash or effect could be added here
    console.log('🛡️ Respawned with shield! Invulnerable for 2 seconds');
  }

  function endGame() {
    setIsGameOver(true); setIsPlaying(false);
    const s = stateRef.current;
    setScore(s.score);
    s.alive = false;
    // Only use this session's score for server submission to prevent tampering via localStorage
    const currentBest = s.score;
    if (s.score > highScore) {
      setHighScore(s.score);
      localStorage.setItem(storageKey, String(s.score));
    }
    // Only persist to server if OAuth session is present
    // Try submitting regardless; backend will ignore if not authenticated
    submitHighScore(s.score).catch(() => { });
    cancelAnimationFrame(rafRef.current);
    if (!s.hasPlayedDeathSound) {
      s.hasPlayedDeathSound = true;
      // Use Web Audio API death sound instead of file-based audio
      playDeathSound();
    }
  }

  async function submitHighScore(best) {
    try {
      const response = await apiClient.post('/game/highscore', { score: best, when: Date.now() });
      if (!response.success && response.status && response.status >= 400) throw new Error('Failed to submit');
    } catch (err) {
      // silent fail; we still keep local high score
    }
  }

  // When identity changes (login/logout/account switch), refresh local high score from identity-scoped key
  useEffect(() => {
    try { setHighScore(Number(localStorage.getItem(storageKey) || '0')); } catch { }
  }, [storageKey]);

  // On login, sync server high score for the current identity only
  useEffect(() => {
    const hasOAuth = Boolean(user && (user._id || user.id));
    if (hasOAuth) {
      (async () => {
        try {
          // Fetch server best for this user
          const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
          const res = await fetch(`${backendUrl}/api/game/highscore`, { credentials: 'include' });
          if (res.ok) {
            const data = await res.json();
            const serverBest = Number(data?.score || 0);
            const localBest = Number(localStorage.getItem(storageKey) || '0');
            const displayBest = Math.max(serverBest, localBest);
            setHighScore(displayBest);
            localStorage.setItem(storageKey, String(displayBest));
          }
        } catch { }
      })();
    }
  }, [user]);

  // Input handling & fullscreen exit
  useEffect(() => {
    function flap() {
      if (!isPlaying) return;
      const s = stateRef.current; s.bird.vy = s.flap * pixelRatioRef.current; playBeep(740, 0.06);
    }
    const onKey = (e) => {
      if (e.code === 'Escape') {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen();
        }
        return;
      }
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); flap(); }
      if (e.code === 'Enter' && isGameOver) { e.preventDefault(); startGame(); }
    };
    const onPointerDown = (e) => {
      // Use pointer events to avoid double-trigger on mobile (touchstart + mousedown)
      if (e.isPrimary === false) return;
      flap();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isPlaying]);

  // Fullscreen change tracking
  useEffect(() => {
    const onFs = () => setIsFullScreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Clean up simulated fullscreen on unmount
  useEffect(() => () => {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }, []);

  // Setup canvas
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); ctxRef.current = ctx;
    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => { ro.disconnect(); cancelAnimationFrame(rafRef.current); };
  }, []);

  // Cleanup any pending death sound timer on unmount
  useEffect(() => {
    return () => {
      try { if (deathStopTimerRef.current) { clearTimeout(deathStopTimerRef.current); deathStopTimerRef.current = null; } } catch { }
      try { const a = deathAudioRef.current; if (a) { a.pause(); a.currentTime = 0; } } catch { }
    };
  }, []);

  // Game loop
  function gameLoop() {
    const now = performance.now();
    const dt = Math.min(32, now - timeRef.current); // ms
    timeRef.current = now;
    update(dt);
    render();
    rafRef.current = requestAnimationFrame(gameLoop);
  }

  function spawnPipe() {
    const s = stateRef.current; const h = s.height / pixelRatioRef.current;
    const gap = s.pipeGap; // in CSS pixels
    const minTop = 40; const maxTop = Math.max(minTop + 50, h - gap - 80);
    const top = Math.random() * (maxTop - minTop) + minTop;
    const x = s.width / pixelRatioRef.current + 20;
    s.pipes.push({ x, top, bottom: top + gap, scored: false });
  }

  function spawnBoost() {
    const s = stateRef.current; const h = s.height / pixelRatioRef.current;
    const x = s.width / pixelRatioRef.current + 40;
    // Try to align with latest pipe gap if available
    let y = h / 2;
    const lastPipe = s.pipes[s.pipes.length - 1];
    if (lastPipe) {
      const safeTop = lastPipe.top + 24;
      const safeBottom = lastPipe.bottom - 24;
      y = (safeTop + safeBottom) / 2;
    } else {
      y = Math.max(60, Math.min(h - 60, (h / 2) + (Math.random() * 160 - 80)));
    }
    s.boosts.push({ x, y, r: 16, collected: false });
  }

  function update(dtMs) {
    const s = stateRef.current; const dt = dtMs / 16.6667; // normalize
    // Difficulty scaling - speed increases with score
    const baseSpeedIncrease = s.speedIncrease * dt;
    const scoreMultiplier = 1 + (s.score * 0.05); // 5% speed increase per point
    s.speed += baseSpeedIncrease * scoreMultiplier;
    s.bgOffset += s.speed * 0.4 * dt;
    // Bird physics
    // Bird physics
    s.bird.vy += s.gravity * dt;
    // Clamp vertical velocity for better control
    s.bird.vy = Math.max(-9, Math.min(12, s.bird.vy));
    s.bird.y += s.bird.vy * dt * pixelRatioRef.current;
    // Pipes
    if (timeRef.current - s.lastPipeTime > s.pipeInterval) { spawnPipe(); s.lastPipeTime = timeRef.current; }
    const move = s.speed * dt;
    s.pipes.forEach(p => p.x -= move);
    // Boosts
    if (timeRef.current - (s.lastBoostTime || 0) > (s.boostInterval || 6000)) { spawnBoost(); s.lastBoostTime = timeRef.current; }
    s.boosts?.forEach(b => b.x -= move);
    // Collisions (check before scoring to avoid awarding on death frame)
    const birdRect = { x: s.bird.x - s.bird.r, y: s.bird.y - s.bird.r, w: s.bird.r * 2, h: s.bird.r * 2 };
    // Boundary collision with shield check
    if (s.bird.y < 0 || s.bird.y > s.height - 1) {
      const now = timeRef.current;
      if (now < (s.invulnUntil || 0)) {
        // currently invulnerable, just reposition
        s.bird.y = Math.max(s.bird.r, Math.min(s.height - s.bird.r, s.bird.y));
        s.bird.vy = 0;
      } else if ((s.shieldLevel || 0) > 0) {
        // Has shield - respawn at center with invincibility
        respawnWithShield();
        return;
      } else {
        endGame();
        return;
      }
    }
    const now = timeRef.current;
    for (const p of s.pipes) {
      const pipeW = 52;
      const bx = p.x * pixelRatioRef.current; const bw = pipeW * pixelRatioRef.current;
      // Top pipe rect
      const topRect = { x: bx, y: 0, w: bw, h: p.top * pixelRatioRef.current };
      // Bottom pipe rect
      const botRect = { x: bx, y: p.bottom * pixelRatioRef.current, w: bw, h: s.height - topRect.h - s.pipeGap * pixelRatioRef.current };
      if (now < (s.invulnUntil || 0)) {
        // currently invulnerable, skip collision checks
      } else if (rectsOverlap(birdRect, topRect) || rectsOverlap(birdRect, botRect)) {
        if ((s.shieldLevel || 0) > 0) {
          s.shieldLevel = Math.max(0, s.shieldLevel - 1);
          s.invulnUntil = now + 800; // 0.8s invulnerability window
          s.bird.vy = Math.min(s.bird.vy, -6); // bounce up
          s.bird.y -= 10 * pixelRatioRef.current; // quick nudge out of overlap
          playBeep(520, 0.08, 'sawtooth', 0.08);
          // mark this pipe as shocked
          p.shockUntil = now + 300;
          break; // stop further collision processing this frame
        } else { endGame(); return; }
      }
    }
    // Collect boost
    (s.boosts || []).forEach(b => {
      if (!b.collected) {
        const dx = (s.bird.x) - b.x * pixelRatioRef.current; const dy = (s.bird.y) - b.y * pixelRatioRef.current;
        const dist2 = dx * dx + dy * dy; const rr = (s.bird.r * pixelRatioRef.current + b.r * pixelRatioRef.current) ** 2;
        if (dist2 <= rr) {
          b.collected = true;
          s.shieldLevel = Math.min(10, (s.shieldLevel || 0) + 1);
          playBeep(980, 0.09, 'triangle', 0.08);
        }
      }
    });
    // Score (only when alive)
    if (s.alive) {
      s.pipes.forEach(p => {
        if (!p.scored && p.x + 40 < s.bird.x / pixelRatioRef.current) {
          p.scored = true; s.score += 1; playBeep(880, 0.05);
        }
      });
    }
    // Cull
    s.pipes = s.pipes.filter(p => p.x > -80);
    s.boosts = (s.boosts || []).filter(b => b.x > -40 && !b.collected);
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function drawStarfield(ctx, width, height, offset) {
    const img = bgImageRef.current; if (!img) return;
    const w = img.width, h = img.height;
    const scale = Math.max(width / w, height / h);
    const dw = w * scale, dh = h * scale;
    let x = - (offset % dw);
    ctx.drawImage(img, x, 0, dw, dh);
    ctx.drawImage(img, x + dw, 0, dw, dh);
  }

  function render() {
    const ctx = ctxRef.current; if (!ctx) return;
    const s = stateRef.current; const dpr = pixelRatioRef.current;
    ctx.clearRect(0, 0, s.width, s.height);
    // Background
    drawStarfield(ctx, s.width, s.height, s.bgOffset * dpr);
    // Pipes
    const pill = pillImageRef.current; const pipeW = 52 * dpr;
    s.pipes.forEach(p => {
      const isShocked = Boolean(p.shockUntil) && timeRef.current < p.shockUntil;
      const shake = isShocked ? Math.sin(timeRef.current / 20) * 5 * dpr : 0;
      const scale = isShocked ? 1.08 : 1.0;
      const img = isShocked && shockImageRef.current ? shockImageRef.current : pill;
      const step = 40 * dpr;
      const columnX = Math.floor(p.x * dpr + shake);
      // draw stacked pills for top column
      for (let y = 0; y < p.top * dpr; y += step) {
        ctx.save();
        ctx.translate(columnX + pipeW / 2, y + step / 2);
        ctx.scale(scale, scale);
        ctx.drawImage(img, -pipeW / 2, -step / 2, pipeW, step);
        ctx.restore();
      }
      // draw stacked pills for bottom column
      for (let y = p.bottom * dpr; y < s.height; y += step) {
        ctx.save();
        ctx.translate(columnX + pipeW / 2, y + step / 2);
        ctx.scale(scale, scale);
        ctx.drawImage(img, -pipeW / 2, -step / 2, pipeW, step);
        ctx.restore();
      }
    });
    // Boosts (Sol logo)
    const sol = solImageRef.current; if (sol) {
      (s.boosts || []).forEach(b => {
        const cx = Math.floor(b.x * dpr); const cy = Math.floor(b.y * dpr);
        // Purple circle backdrop
        ctx.save();
        ctx.fillStyle = 'rgba(124, 58, 237, 0.6)'; // purple-600
        ctx.beginPath(); ctx.arc(cx, cy, 18 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.drawImage(sol, cx - 16 * dpr, cy - 16 * dpr, 32 * dpr, 32 * dpr);
        ctx.restore();
      });
    }
    // Bird
    const bird = birdImageRef.current; const br = s.bird.r * dpr;
    const bx = Math.floor(s.bird.x); const by = Math.floor(s.bird.y);
    const angle = Math.max(-0.25, Math.min(0.45, s.bird.vy / 12));
    ctx.save();
    ctx.translate(bx, by); ctx.rotate(angle);
    ctx.drawImage(bird, -br, -br, br * 2, br * 2);
    ctx.restore();
    // Shield visual (stacked rings for multiple levels)
    if ((s.shieldLevel || 0) > 0) {
      const rings = Math.min(6, s.shieldLevel);
      for (let i = 0; i < rings; i++) {
        ctx.save();
        const alpha = 0.7 - i * 0.1;
        ctx.strokeStyle = `rgba(255, 213, 74, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 3 * dpr;
        ctx.beginPath();
        ctx.arc(bx, by, br + (6 + i * 6) * dpr, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    // HUD
    ctx.fillStyle = '#D4FFDA'; ctx.font = `${16 * dpr}px monospace`;
    ctx.fillText(`Score: ${s.score}`, 12 * dpr, 24 * dpr);
    ctx.fillText(`Best: ${highScore}`, 12 * dpr, 44 * dpr);
  }

  return (
    <div className="relative w-full max-w-5xl mx-auto px-4 py-6">
      {/* BG1 full-screen background */}
      <Suspense fallback={null}>
        <TrustfunFlappyBackground />
      </Suspense>
      {/* Reward Alert Banner */}
      <div className="news-broadcast-container mb-6 mx-auto max-w-4xl relative z-10">
        {/* Scrolling Message */}
        <div className="news-ticker bg-black border-2 border-red-600 overflow-hidden">
          <div className="news-scroll">
            <span className="news-text">
              🏆 WEEKLY REWARD ALERT: Top Scorer Users Receive 1 SOL Every Week!
              💰 Play Trustfun Game Now!
              📊 Check Current Rankings & Leaderboards!
              🎮 Compete for Weekly SOL Prizes!
              🚀 Join the Competition Today!
            </span>
          </div>
        </div>
      </div>
      {/* Start button moved into the game area overlay */}
      <div className="text-gray-400 text-sm text-center mb-4 relative z-10">High Score: <span className="text-white font-bold">{highScore}</span></div>

      <div
        ref={containerRef}
        className={simulateFullscreen ? 'fixed inset-0 w-screen h-screen bg-black overflow-hidden' : 'relative z-10 w-full aspect-[3/2] bg-black/60 rounded-xl overflow-hidden border border-gray-700'}
        style={simulateFullscreen ? { zIndex: 2147483647 } : undefined}
      >
        {/* Fullscreen toggle button (only when not in fullscreen) */}
        {!isFullScreen && (
          <button
            onClick={async () => {
              if (containerRef.current && containerRef.current.requestFullscreen) {
                await containerRef.current.requestFullscreen();
              }
            }}
            className="absolute top-3 right-3 z-30 p-2 bg-black/50 hover:bg-black/70 rounded-lg border border-gray-600 transition-all duration-200"
            title="Enter Fullscreen"
          >
            <svg className="w-5 h-5 text-gray-300 hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>
        )}
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Idle overlay background in the game box */}
        {!isPlaying && (
          <div
            className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/40 pointer-events-auto"
            role="button"
            aria-label="Start game"
            tabIndex={0}
            onClick={async () => {
              if (!isGenerating) {
                if (isMobileDevice && !(document.fullscreenElement || simulateFullscreen)) {
                  await ensureFullscreen();
                } else {
                  handleGenerate();
                }
              }
            }}
            onKeyDown={async (e) => {
              if (!isGenerating && (e.key === ' ' || e.key === 'Enter')) {
                e.preventDefault();
                if (isMobileDevice && !(document.fullscreenElement || simulateFullscreen)) {
                  await ensureFullscreen();
                } else {
                  handleGenerate();
                }
              }
            }}
          >
            {/* Full-box starfield instead of radar spinner */}
            <StarfieldOverlay />

            {/* R1 Robot in center of start screen (no sign) */}
            {!isPlaying && !isGameOver && (
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-48 md:w-64">
                <AnimatedRobotR1 hideSign={true} />
              </div>
            )}

            {/* Subtle instruction at bottom */}
            {!isGenerating && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full border border-cyan-400/30 bg-black/40 text-cyan-200 text-xs md:text-sm backdrop-blur-sm shadow-[0_0_16px_#00ffff33] animate-pulse">
                {isMobileDevice && !(document.fullscreenElement || simulateFullscreen) ? 'Tap to enter fullscreen' : 'Tap anywhere or press Space to start'}
              </div>
            )}
            {isGenerating && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-cyan-300 text-sm md:text-base font-mono tracking-wide drop-shadow-[0_0_6px_#00FFFF]">
                {typingText}
              </div>
            )}
          </div>
        )}

        {/* Game over modal */}
        {isGameOver && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70">
            <div className="bg-[#111] border border-gray-700 rounded-xl p-6 text-center shadow-neon relative">
              {/* Cross button */}
              <button
                onClick={resetGameToDefault}
                className="absolute top-3 right-3 text-cyan-400/70 hover:text-cyan-400 transition-colors duration-200"
                aria-label="Close game over modal"
              >
                ✕
              </button>
              <div className="text-white text-2xl font-bold mb-2">Game Over</div>
              <div className="text-gray-300 mb-4">Score: <span className="text-white font-bold">{score}</span></div>
              <button className="btn-game px-8 py-3 font-bold text-lg rounded-xl" onClick={startGame}>Restart</button>
            </div>
          </div>
        )}
      </div>

      {/* Local styles for radar */}
      <style>{`
        .shadow-neon { box-shadow: 0 0 20px #00ffff22, 0 0 50px #8bfff122; }
        
        /* News Broadcasting Styles */
        .news-broadcast-container {
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
          animation: news-glow 2s ease-in-out infinite alternate;
        }
        
        @keyframes news-glow {
          from { box-shadow: 0 8px 32px rgba(220, 38, 38, 0.3); }
          to { box-shadow: 0 8px 32px rgba(220, 38, 38, 0.6); }
        }
        
        .news-live-indicator {
          width: 8px;
          height: 8px;
          background: #fff;
          border-radius: 50%;
          animation: pulse-live 1s ease-in-out infinite;
        }
        
        @keyframes pulse-live {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.2); }
        }
        
        .news-ticker {
          height: 50px;
          position: relative;
          background: linear-gradient(90deg, #000 0%, #1a1a1a 50%, #000 100%);
        }
        
        .news-scroll {
          position: absolute;
          white-space: nowrap;
          animation: scroll-news 30s linear infinite;
          display: flex;
          align-items: center;
          height: 100%;
          padding-left: 100%;
        }
        
        .news-text {
          font-size: 16px;
          font-weight: 600;
          color: #ffffff;
          text-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
          letter-spacing: 1px;
        }
        
        @keyframes scroll-news {
          0% { transform: translateX(0); }
          100% { transform: translateX(-100%); }
        }
        
        .news-header {
          background: linear-gradient(90deg, #dc2626 0%, #b91c1c 100%);
          position: relative;
          overflow: hidden;
        }
        
        .news-header::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
          animation: news-shine 3s ease-in-out infinite;
        }
        
        @keyframes news-shine {
          0% { left: -100%; }
          50% { left: 100%; }
          100% { left: 100%; }
        }
        
        .news-footer {
          background: linear-gradient(90deg, #111827 0%, #374151 50%, #111827 100%);
        }
        
        /* Responsive adjustments */
        @media (max-width: 768px) {
          .news-text { font-size: 14px; }
          .news-ticker { height: 40px; }
          .news-scroll { animation-duration: 25s; }
        }
        
        .Trustfun-title {
          background: linear-gradient(90deg, #d4ffda, #8bfff1, #d4ffda);
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: tf-gradient 3.5s linear infinite;
          text-shadow: 0 0 10px rgba(139,255,241,0.25), 0 0 20px rgba(212,255,218,0.15);
          letter-spacing: 1px;
        }
        @keyframes tf-gradient { to { background-position: 200% 0; } }
        .btn-game {
          color: #04110a;
          background: radial-gradient(ellipse at top left, #66ffb5 0%, #22e1ff 40%, #1dd1a1 100%);
          border: 1px solid rgba(34,211,238,0.5);
          border-radius: 0.75rem;
          box-shadow: 0 0 18px rgba(139,255,241,0.35), 0 0 40px rgba(0,255,204,0.15);
          transition: transform .15s ease, box-shadow .2s ease, filter .2s ease;
        }
        .btn-game:hover { transform: translateY(-1px) scale(1.02); filter: brightness(1.05); }
        .btn-game:disabled { opacity: .7; cursor: not-allowed; }
      `}</style>
    </div>
  );
}

function StarfieldOverlay() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    const stars = [];
    const MAX = 320;
    const DPR = Math.min(2, window.devicePixelRatio || 1);
    function resize() {
      const parent = canvas.parentElement;
      const w = parent.clientWidth, h = parent.clientHeight;
      canvas.width = Math.floor(w * DPR);
      canvas.height = Math.floor(h * DPR);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    }
    function spawnStars() {
      stars.length = 0;
      for (let i = 0; i < MAX; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          z: Math.random() * 1 + 0.4,
          r: Math.random() * 1.6 + 0.4,
          tw: Math.random() * 2 * Math.PI,
        });
      }
    }
    function draw(t) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000';
      // subtle vignette
      const grd = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.2, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.7);
      grd.addColorStop(0, 'rgba(0,0,0,0.2)');
      grd.addColorStop(1, 'rgba(0,0,0,0.65)');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, canvas.width, canvas.height);
      // stars
      for (const s of stars) {
        s.x += s.z * 0.25; // drift
        if (s.x > canvas.width) s.x = 0;
        const twinkle = 0.6 + 0.4 * Math.sin(s.tw + t * 0.002 + s.x * 0.001);
        ctx.fillStyle = `rgba(200, 240, 255, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * DPR, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    }
    resize();
    spawnStars();
    raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => { resize(); spawnStars(); });
    ro.observe(canvas.parentElement);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

function RadarSpinner({ fullSize = false }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current; const ctx = canvas.getContext('2d');
    let raf; const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = fullSize ? 480 : 256;
    canvas.width = size * dpr; canvas.height = size * dpr; canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
    let angle = 0;
    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2, cy = canvas.height / 2, r = canvas.width / 2 - 6 * dpr;
      // rings
      for (let i = 1; i <= 4; i++) { ctx.strokeStyle = `rgba(0,255,255,${0.12 * i})`; ctx.lineWidth = 1 * dpr; ctx.beginPath(); ctx.arc(cx, cy, (r * i) / 4, 0, Math.PI * 2); ctx.stroke(); }
      // rotating wedge
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, 'rgba(0,255,255,0.0)');
      grad.addColorStop(1, 'rgba(0,255,255,0.35)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, angle, angle + Math.PI / 4); ctx.closePath(); ctx.fill();
      angle += 0.03; raf = requestAnimationFrame(loop);
    }
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={canvasRef} />;
}

