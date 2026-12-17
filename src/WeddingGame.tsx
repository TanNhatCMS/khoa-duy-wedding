import { useEffect, useRef, useState } from 'react';

const defaultWishes = [
  'Trăm năm hạnh phúc!',
  'Mãi yêu thương và đồng hành cùng nhau!',
  'Chúc Trần Đăng Khoa và Bùi Thị Thuý Duy luôn ngọt ngào!',
  'Một đời bình an, vạn dặm có nhau!',
  'Sớm đầy nhà tiếng cười trẻ thơ!',
  'Tình yêu mãi đong đầy như ngày đầu tiên!',
  'Cùng nhau đi qua mọi mùa nắng mưa, bình yên bên nhau!',
  'Chúc hai bạn đầu bạc răng long, thuận vợ thuận chồng!',
  'Mỗi ngày bên nhau đều là một ngày hạnh phúc!',
  'Gia đình nhỏ luôn ngập tràn tiếng cười và sự sẻ chia!',
  'Yêu thương đủ lớn để mọi thử thách đều hóa nhẹ nhàng!',
  'Chúc mừng ngày chung đôi rực rỡ nhất của Khoa & Duy!',
  'Hạnh phúc viên mãn, an yên trọn đời bên nhau!',
  'Tay nắm chặt tay, đi hết chặng đường dài phía trước!',
  'Chúc tổ ấm mới luôn ấm áp, sum vầy và thịnh vượng!',
  'Mãi là bến đỗ bình yên nhất của đời nhau!',
  'Gửi ngàn lời chúc tốt đẹp nhất đến cô dâu và chú rể!',
  'Từ hôm nay, chung một mái nhà, chung một nhịp đập!',
];

function shuffleList(items: string[]): string[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function WeddingGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [wishes, setWishes] = useState<string[]>(defaultWishes);
  const wishesRef = useRef<string[]>(defaultWishes);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [caughtCount, setCaughtCount] = useState(0);
  const [lastWish, setLastWish] = useState('');

  useEffect(() => {
    wishesRef.current = wishes;
  }, [wishes]);

  useEffect(() => {
    let active = true;
    fetch('/api/game-wishes')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.wishes) && data.wishes.length > 0) {
          setWishes(data.wishes);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!started || finished || !canvasRef.current) return;
    setLoading(true);
    let disposed = false;
    let frame = 0;
    let cleanup = () => {};

    void import('three').then(async (THREE) => {
      if (disposed || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const loader = new THREE.TextureLoader();
      const [backgroundTexture, texture, cardTexture] = await Promise.all([
        loader.loadAsync('/game/mekong-wedding-bg.png'),
        loader.loadAsync('/game/khoa-duy-chibi.png'),
        loader.loadAsync('/game/wedding-card.png'),
      ]);
      if (disposed || !canvasRef.current) return;
      setLoading(false);

      const scene = new THREE.Scene();
      backgroundTexture.colorSpace = THREE.SRGBColorSpace;
      scene.background = backgroundTexture;

      const camera = new THREE.OrthographicCamera(-7, 7, 4, -4, 0.1, 100);
      camera.position.z = 10;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

      texture.colorSpace = THREE.SRGBColorSpace;
      const player = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      player.scale.set(3.55, 3.55, 1);
      player.position.set(0, -2.55, 1);
      scene.add(player);

      cardTexture.colorSpace = THREE.SRGBColorSpace;
      const cards = Array.from({ length: 6 }, (_, index) => {
        const card = new THREE.Sprite(new THREE.SpriteMaterial({ map: cardTexture, transparent: true }));
        card.scale.set(1.15, 1.48, 1);
        card.position.set(-5.6 + Math.random() * 11.2, 4.9 + Math.random() * 1.2, 0);
        card.visible = false;
        card.userData.speed = 0.72 + Math.random() * 0.28;
        card.userData.startAt = index * 0.9 + Math.random() * 0.5;
        card.userData.index = index;
        scene.add(card);
        return card;
      });

      const floatingWishes: any[] = [];
      let wishQueue: string[] = [];

      const nextWish = () => {
        if (wishQueue.length === 0) {
          const source = wishesRef.current.length > 0 ? wishesRef.current : defaultWishes;
          wishQueue = shuffleList(source);
        }
        return wishQueue.pop() ?? defaultWishes[0];
      };

      const makeWishTexture = (wish: string) => {
        const label = document.createElement('canvas');
        label.width = 1200;
        label.height = 250;
        const ctx = label.getContext('2d')!;
        ctx.fillStyle = 'rgba(255, 250, 242, .97)';
        ctx.beginPath();
        ctx.roundRect(14, 14, 1172, 222, 38);
        ctx.fill();
        ctx.font = 'bold 40px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#8f1f32';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 8;

        const words = wish.split(' ');
        const lines: string[] = [];
        let line = '';
        words.forEach((word) => {
          const next = line ? `${line} ${word}` : word;
          if (ctx.measureText(next).width > 1060 && line) {
            lines.push(line);
            line = word;
          } else {
            line = next;
          }
        });
        if (line) lines.push(line);

        const lineHeight = 50;
        const startY = 125 - ((lines.length - 1) * lineHeight) / 2;
        lines.slice(0, 3).forEach((text, idx) => ctx.fillText(text, 600, startY + idx * lineHeight));
        return new THREE.CanvasTexture(label);
      };

      const move = (event: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        player.position.x = Math.max(-5.8, Math.min(5.8, ((event.clientX - rect.left) / rect.width - 0.5) * 12));
      };
      const resize = () => renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      canvas.addEventListener('pointermove', move);
      window.addEventListener('resize', resize);

      let previous = performance.now();
      const gameStartedAt = previous;

      const respawnCard = (card: (typeof cards)[number], elapsed: number) => {
        card.visible = false;
        card.position.set(-5.6 + Math.random() * 11.2, 4.9 + Math.random() * 1.2, 0);
        card.userData.speed = 0.72 + Math.random() * 0.28;
        card.userData.startAt = elapsed + 0.25 + Math.random() * 0.9;
      };

      const tick = (now: number) => {
        if (disposed) return;
        const delta = Math.min((now - previous) / 1000, 0.04);
        previous = now;
        const elapsed = (now - gameStartedAt) / 1000;

        cards.forEach((card) => {
          if (!card.visible && elapsed >= card.userData.startAt) {
            card.visible = true;
          }
          if (!card.visible) return;
          card.position.y -= card.userData.speed * delta;
          card.rotation.z = Math.sin(now / 500 + card.userData.index) * 0.08;

          if (card.position.distanceTo(player.position) < 1.35) {
            respawnCard(card, elapsed);
            const wish = nextWish();
            setLastWish(wish);
            setCaughtCount((count) => count + 1);
            const wishSprite = new THREE.Sprite(
              new THREE.SpriteMaterial({ map: makeWishTexture(wish), transparent: true, depthTest: false }),
            );
            wishSprite.scale.set(7.2, 1.5, 1);
            wishSprite.position.set(player.position.x, player.position.y + 1.65, 2);
            wishSprite.userData.life = 0;
            scene.add(wishSprite);
            floatingWishes.push(wishSprite);
          } else if (card.position.y < -3.9) {
            respawnCard(card, elapsed);
          }
        });

        for (let i = floatingWishes.length - 1; i >= 0; i -= 1) {
          const wishSprite = floatingWishes[i];
          wishSprite.userData.life += delta;
          wishSprite.position.y += delta * 0.85;
          wishSprite.material.opacity = Math.max(0, 1 - wishSprite.userData.life / 1.6);
          if (wishSprite.userData.life > 1.6) {
            scene.remove(wishSprite);
            wishSprite.material.map?.dispose();
            wishSprite.material.dispose();
            floatingWishes.splice(i, 1);
          }
        }

        renderer.render(scene, camera);
        frame = requestAnimationFrame(tick);
      };

      frame = requestAnimationFrame(tick);
      cleanup = () => {
        canvas.removeEventListener('pointermove', move);
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(frame);
        renderer.dispose();
        cards.forEach((card) => card.material.dispose());
        cardTexture.dispose();
        backgroundTexture.dispose();
        floatingWishes.forEach((wishSprite) => {
          wishSprite.material.map?.dispose();
          wishSprite.material.dispose();
        });
        player.material.map?.dispose();
        player.material.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [started, finished]);

  const reset = () => {
    setLastWish('');
    setCaughtCount(0);
    setFinished(false);
    setStarted(false);
    window.setTimeout(() => setStarted(true), 60);
  };

  return (
    <section className="game-section" id="game" aria-labelledby="game-title">
      <div className="game-section__heading">
        <span className="section-mark">Một chút vui nho nhỏ</span>
        <h2 id="game-title">Hứng thiệp cưới, nhận lời yêu thương</h2>
        <p>
          Di chuyển nhân vật để hứng những tấm thiệp đỏ may mắn không giới hạn. Mỗi tấm thiệp bắt được sẽ mở ra một lời chúc ngẫu nhiên từ kho lời chúc và sổ lưu bút khách mời.
        </p>
      </div>

      {!started ? (
        <button className="game-start" type="button" onClick={() => setStarted(true)}>
          Bắt đầu chơi <span aria-hidden="true">→</span>
        </button>
      ) : (
        <div className="game-board">
          <canvas ref={canvasRef} aria-label="Game hứng thiệp cưới" />
          {loading && (
            <div className="game-loading" role="status">
              <span className="game-loading__spinner" />
              Đang chuẩn bị không gian cưới…
            </div>
          )}

          {!finished && (
            <>
              <div className="game-score">
                Đã hứng <strong>{caughtCount}</strong> thiệp cưới
                {' · '}
                <button
                  type="button"
                  onClick={() => setFinished(true)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: '#7a1f2b',
                    fontWeight: 600,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Kết thúc lượt chơi
                </button>
              </div>
              {lastWish && <div className="game-score game-wish">“{lastWish}”</div>}
            </>
          )}

          {finished && (
            <div className="game-over game-over--overlay">
              <strong>Bạn đã hứng được {caughtCount} lời chúc!</strong>
              <span>Những lời chúc yêu thương đã được gửi tới Trần Đăng Khoa và Bùi Thị Thuý Duy.</span>
              <button className="game-start" type="button" onClick={reset}>
                Chơi tiếp
              </button>
              <a className="game-link" href="#guestbook">
                Để lại một lời thương ↓
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
