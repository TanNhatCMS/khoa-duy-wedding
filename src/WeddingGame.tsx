import { useEffect, useRef, useState } from 'react';

const fallbackWishes = ['Trăm năm hạnh phúc!', 'Mãi yêu thương và đồng hành cùng nhau!', 'Chúc Đăng Khoa và Thuý Duy luôn ngọt ngào!', 'Một đời bình an, vạn dặm có nhau!', 'Sớm đầy nhà tiếng cười trẻ thơ!'];

let weddingSfxContext: AudioContext | undefined;
export function playWeddingCardSfx() {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = weddingSfxContext || (weddingSfxContext = new AudioCtx());
  void ctx.resume();
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(1, now);
  master.connect(ctx.destination);
  const playBell = (freq: number, start: number, duration: number, volume: number) => {
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start); gain.gain.linearRampToValueAtTime(volume, start + 0.008); gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    osc.connect(gain); gain.connect(master); osc.start(start); osc.stop(start + duration + 0.05);
  };
  playBell(1046.5, now, 0.7, 0.65); playBell(2093, now, 0.45, 0.2);
  [783.99, 880, 1046.5, 1174.66, 1318.51].forEach((freq, i) => {
    const t = now + 0.06 + i * 0.055; const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, t); gain.gain.setValueAtTime(0.001, t); gain.gain.linearRampToValueAtTime(0.28, t + 0.005); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + 0.42);
  });
  playBell(1567.98, now + 0.36, 0.55, 0.22); playBell(2093, now + 0.43, 0.65, 0.25); playBell(2637.02, now + 0.5, 0.75, 0.18);
  window.setTimeout(() => master.disconnect(), 1100);
}

export default function WeddingGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameAudioRef = useRef<HTMLAudioElement>(null);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [missed, setMissed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [lastWish, setLastWish] = useState('');
  const [showFirework, setShowFirework] = useState(false);
  const catchCountRef = useRef(0);
  const [remoteWishes, setRemoteWishes] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/game-wishes', { cache: 'no-store', signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ wishes?: Array<{ message?: string }> }> : null)
      .then((data) => {
        const approved = (data?.wishes || []).map((wish) => wish.message?.trim()).filter((message): message is string => Boolean(message));
        if (approved.length) setRemoteWishes(approved);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!lastWish) return;
    catchCountRef.current += 1;
    if ([5, 10, 15].includes(catchCountRef.current)) { setShowFirework(true); const timer = window.setTimeout(() => setShowFirework(false), 1300); return () => window.clearTimeout(timer); }
  }, [lastWish]);
  useEffect(() => { document.body.dataset.firework = showFirework ? 'true' : 'false'; return () => { delete document.body.dataset.firework; }; }, [showFirework]);

  useEffect(() => {
    if (!started || !canvasRef.current) return;
    const gameWishes = remoteWishes.length ? remoteWishes : fallbackWishes;
    window.dispatchEvent(new Event('wedding:pause-music'));
    if (gameAudioRef.current) gameAudioRef.current.volume = 0.5;
    void gameAudioRef.current?.play();
    const pauseAllAudio = () => gameAudioRef.current?.pause();
    window.addEventListener('wedding:pause-all', pauseAllAudio);
    setLoading(true);
    let disposed = false; let frame = 0; let cleanup = () => {};
    void import('three').then(async (THREE) => {
      if (disposed || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const loader = new THREE.TextureLoader();
      const [backgroundTexture, texture, cardTexture] = await Promise.all([
        loader.loadAsync('/game/mekong-wedding-bg.png'), loader.loadAsync('/game/khoa-duy-chibi.png'), loader.loadAsync('/game/wedding-card.png'),
      ]);
      if (disposed || !canvasRef.current) return;
      setLoading(false);
      const scene = new THREE.Scene(); backgroundTexture.colorSpace = THREE.SRGBColorSpace; scene.background = backgroundTexture;
      const camera = new THREE.OrthographicCamera(-7, 7, 4, -4, 0.1, 100); camera.position.z = 10;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      texture.colorSpace = THREE.SRGBColorSpace;
      const player = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      const playerAspect = (texture.image?.width || 1) / (texture.image?.height || 1); player.scale.set(3.55 * playerAspect, 3.55, 1); player.position.set(0, -2.55, 1); scene.add(player);
      cardTexture.colorSpace = THREE.SRGBColorSpace;
      const cardAspect = (cardTexture.image?.width || 1) / (cardTexture.image?.height || 1);
      const cards = Array.from({ length: Math.min(Math.max(gameWishes.length, 8), 12) }, (_, index) => { const card = new THREE.Sprite(new THREE.SpriteMaterial({ map: cardTexture, transparent: true })); const cardHeight = 1.48; card.scale.set(cardHeight * cardAspect, cardHeight, 1); card.position.set(-5.6 + Math.random() * 11.2, 4.8, 0); card.visible = false; card.userData.speed = 0.72 + Math.random() * 0.2; card.userData.startAt = index * 1.35 + Math.random() * 0.9; card.userData.index = index; scene.add(card); return card; });
      let ended = false; const floatingWishes: any[] = [];
      const makeWishTexture = (wish: string) => { const label = document.createElement('canvas'); label.width = 1200; label.height = 250; const ctx = label.getContext('2d')!; ctx.fillStyle = 'rgba(255, 250, 242, .97)'; ctx.beginPath(); ctx.roundRect(14, 14, 1172, 222, 38); ctx.fill(); ctx.font = 'bold 42px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8f1f32'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; const words = wish.split(' '); const lines: string[] = []; let line = ''; words.forEach((word) => { const next = line ? `${line} ${word}` : word; if (ctx.measureText(next).width > 1060 && line) { lines.push(line); line = word; } else line = next; }); if (line) lines.push(line); const lineHeight = 52; const startY = 125 - ((lines.length - 1) * lineHeight) / 2; lines.forEach((text, index) => ctx.fillText(text, 600, startY + index * lineHeight)); return new THREE.CanvasTexture(label); };
      const move = (event: PointerEvent) => { const rect = canvas.getBoundingClientRect(); player.position.x = Math.max(-5.8, Math.min(5.8, ((event.clientX - rect.left) / rect.width - 0.5) * 12)); };
      const resize = () => renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); canvas.addEventListener('pointermove', move); window.addEventListener('resize', resize);
      let previous = performance.now(); const gameStartedAt = previous;
      const tick = (now: number) => { if (disposed || ended) return; const delta = Math.min((now - previous) / 1000, 0.04); previous = now; const elapsed = (now - gameStartedAt) / 1000;
        cards.forEach((card) => { if (!card.visible && !card.userData.resolved && elapsed >= card.userData.startAt) card.visible = true; if (!card.visible) return; card.position.y -= card.userData.speed * delta; card.rotation.z = Math.sin(now / 500 + card.userData.index) * 0.08; if (card.position.distanceTo(player.position) < 1.35) { card.visible = false; card.userData.resolved = true; const wish = gameWishes[card.userData.index % gameWishes.length]; const music = gameAudioRef.current; const musicVolume = music?.volume ?? 0.28; if (music) music.volume = Math.min(musicVolume, 0.08); playWeddingCardSfx(); window.setTimeout(() => { if (music && !music.paused) music.volume = musicVolume; }, 1150); setLastWish(wish); const wishSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeWishTexture(wish), transparent: true, depthTest: false })); wishSprite.scale.set(7.2, 1.5, 1); wishSprite.position.set(player.position.x, player.position.y + 1.65, 2); wishSprite.userData.life = 0; scene.add(wishSprite); floatingWishes.push(wishSprite); } else if (card.position.y < -3.9) { card.visible = false; card.userData.resolved = true; } });
        if (cards.every((card) => card.userData.resolved)) { ended = true; gameAudioRef.current?.pause(); window.dispatchEvent(new Event('wedding:resume-music')); setFinished(true); setMissed(true); }
        floatingWishes.forEach((wishSprite, index) => { wishSprite.userData.life += delta; wishSprite.position.y += delta * 0.85; wishSprite.material.opacity = Math.max(0, 1 - wishSprite.userData.life / 1.6); if (wishSprite.userData.life > 1.6) { scene.remove(wishSprite); wishSprite.material.map?.dispose(); wishSprite.material.dispose(); floatingWishes.splice(index, 1); } }); renderer.render(scene, camera); frame = requestAnimationFrame(tick); };
      frame = requestAnimationFrame(tick);
      cleanup = () => { canvas.removeEventListener('pointermove', move); window.removeEventListener('resize', resize); cancelAnimationFrame(frame); renderer.dispose(); cards.forEach((card) => card.material.dispose()); cardTexture.dispose(); backgroundTexture.dispose(); floatingWishes.forEach((wishSprite) => { wishSprite.material.map?.dispose(); wishSprite.material.dispose(); }); player.material.map?.dispose(); player.material.dispose(); };
    });
    return () => { disposed = true; gameAudioRef.current?.pause(); window.removeEventListener('wedding:pause-all', pauseAllAudio); window.dispatchEvent(new Event('wedding:resume-music')); cleanup(); };
  }, [started, remoteWishes]);

  const reset = () => { setLastWish(''); setMissed(false); setFinished(false); setStarted(false); window.setTimeout(() => setStarted(true), 60); };
  return <section className="game-section" id="game" aria-labelledby="game-title"><div className="game-section__heading"><span className="section-mark">Một chút vui nho nhỏ</span><h2 id="game-title">Đón thiệp hỷ, gửi lời yêu thương</h2><p>Di chuyển nhân vật để đón những tấm thiệp đỏ may mắn. Mỗi tấm thiệp bắt được sẽ mở ra một lời chúc từ sổ lời chúc bay lên trong màn chơi.</p></div>{!started ? <button className="game-start" type="button" onClick={() => setStarted(true)}>Bắt đầu chơi <span aria-hidden="true">→</span></button> : <div className="game-board"><audio ref={gameAudioRef} loop preload="metadata" src="/audio/sunlight-on-the-delta.mp3" /><canvas ref={canvasRef} aria-label="Game đón thiệp hỷ" />{loading && <div className="game-loading" role="status"><span className="game-loading__spinner" />Đang chuẩn bị không gian cưới…</div>}{lastWish && !missed && <div className="game-score game-wish">“{lastWish}”</div>}{missed && <div className="game-over game-over--overlay"><strong>{finished ? 'Màn chơi đã kết thúc!' : 'Thiệp đã rơi xuống đất!'}</strong><span>{finished ? 'Những lời chúc đã kịp bay lên dành tặng Trần Đăng Khoa và Bùi Thị Thuý Duy.' : 'Hãy thử lại để đón thêm những lời chúc.'}</span><button className="game-start" type="button" onClick={reset}>Chơi lại</button><a className="game-link" href="#guestbook">Để lại một lời thương ↓</a></div>}</div>}</section>;
}
