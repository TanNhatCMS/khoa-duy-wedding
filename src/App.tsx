import { useEffect, useRef, useState } from 'react';
import { photoCount, photos, r2BaseUrl, weddingVideoUrl } from './media';
import Guestbook from './Guestbook';
import Admin from './Admin';
import WeddingGame from './WeddingGame';
import VideoTimeline from './VideoTimeline';
import FallingBlessings from './FallingBlessings';

const weddingDate = new Date('2026-12-20T00:00:00+07:00');
const weddingDayEnd = new Date('2026-12-21T00:00:00+07:00');
const heroPhoto = photos.find((photo) => photo.filename === 'nu-hon-duoi-voan.jpg') ?? photos[20];
const slideDurationMs = 4500;

type Countdown = { days: number; hours: number; minutes: number; seconds: number };

function getCountdown(now = new Date()): Countdown | null {
  const remaining = weddingDate.getTime() - now.getTime();
  if (remaining <= 0) return null;
  const totalSeconds = Math.floor(remaining / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

function isWeddingDay(now = new Date()) {
  return now >= weddingDate && now < weddingDayEnd;
}

function pad(value: number) {
  return value.toString().padStart(2, '0');
}

function useCountdown() {
  const [countdown, setCountdown] = useState<Countdown | null>(() => getCountdown());
  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return countdown;
}

function PhotoCard({ index, onOpen }: { index: number; onOpen: () => void }) {
  const photo = photos[index];
  const [failed, setFailed] = useState(!photo.src);

  return (
    <button
      className={`photo-card${index % 9 === 3 ? ' photo-card--wide' : ''}`}
      type="button"
      onClick={onOpen}
      aria-label={`Mở ${photo.alt}`}
    >
      {failed ? (
        <span className="photo-placeholder" aria-hidden="true">
          <span>{pad(photo.number)}</span>
        </span>
      ) : (
        <img
          src={photo.src}
          alt={photo.alt}
          loading={index < 8 ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
        />
      )}
      <span className="photo-card__index">{pad(photo.number)}</span>
    </button>
  );
}

function App() {
  if (window.location.pathname === '/admin') return <Admin />;
  const countdown = useCountdown();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const [isSlideshowPlaying, setIsSlideshowPlaying] = useState(false);
  const [heroFailed, setHeroFailed] = useState(!heroPhoto.src);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (activePhotoIndex !== null && dialog && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }
  }, [activePhotoIndex]);

  useEffect(() => {
    if (activePhotoIndex === null || !isSlideshowPlaying) return;
    const nextPhoto = photos[(activePhotoIndex + 1) % photos.length];
    if (nextPhoto.src) new Image().src = nextPhoto.src;
    const timer = window.setTimeout(() => {
      setActivePhotoIndex((index) => index === null ? null : (index + 1) % photos.length);
    }, slideDurationMs);
    return () => window.clearTimeout(timer);
  }, [activePhotoIndex, isSlideshowPlaying]);

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) setIsSlideshowPlaying(false);
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, []);

  useEffect(() => {
    if (activePhotoIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActivePhotoIndex((index) => (index === null ? 0 : (index + 1) % photos.length));
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActivePhotoIndex((index) => (index === null ? 0 : (index - 1 + photos.length) % photos.length));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePhotoIndex]);

  const activePhoto = activePhotoIndex === null ? null : photos[activePhotoIndex];
  const closeLightbox = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    setActivePhotoIndex(null);
    setIsSlideshowPlaying(false);
  };

  return (
    <main>
      <FallingBlessings />
      <header className="site-header">
        <a className="monogram" href="#home" aria-label="Đăng Khoa và Thuý Duy, về đầu trang">K<span>&amp;</span>D</a>
        <nav aria-label="Điều hướng chính">
          <a href="#film">Phim cưới</a>
          <a href="#album">Pre Wedding</a>
          <a href="#guestbook">Sổ lời chúc</a>
        </nav>
        <a className="header-date" href="#date">20.12.2026</a>
      </header>

      <section className="hero" id="home" aria-labelledby="hero-title">
        {!heroFailed && <img className="hero__image" src={heroPhoto.src} alt="Trần Đăng Khoa và Bùi Thị Thuý Duy trong bộ ảnh Pre Wedding" onError={() => setHeroFailed(true)} />}
        <div className="hero__veil" />
        <span className="hero__double-happiness" aria-hidden="true">囍</span>
        <div className="hero__content">
          <h1 id="hero-title"><span>Trần Đăng Khoa</span><i>&amp;</i><span>Bùi Thị Thuý Duy</span></h1>
          <p className="hero__date">Chủ Nhật, ngày 20 tháng 12 năm 2026</p>
          <p className="hero__line">Một ngày để nhớ, một lời hẹn ước.</p>
          <a className="hero__button" href="#date">Xem ngày vui <span aria-hidden="true">↓</span></a>
        </div>
        <span className="hero__edge-note" aria-hidden="true">Trần Đăng Khoa &amp; Bùi Thị Thuý Duy · 2026</span>
      </section>

      <section className="date-section" id="date" aria-labelledby="date-title">
        <div className="date-section__intro">
          <span className="section-mark">Ngày vui</span>
          <h2 id="date-title">Chúng mình sắp nên duyên.</h2>
          <p>Chủ Nhật · 20.12.2026</p>
        </div>
        {countdown ? (
          <div className="countdown" aria-label="Thời gian còn lại đến ngày cưới">
            {([
              ['Ngày', countdown.days],
              ['Giờ', countdown.hours],
              ['Phút', countdown.minutes],
              ['Giây', countdown.seconds],
            ] as const).map(([label, value]) => (
              <div className="countdown__unit" key={label}>
                <span>{pad(value)}</span>
                <small>{label}</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="wedding-day">{isWeddingDay() ? 'Hôm nay là ngày vui của Trần Đăng Khoa và Bùi Thị Thuý Duy.' : 'Ngày vui đã qua, nhưng những khoảnh khắc vẫn còn mãi.'}</p>
        )}
      </section>

      <section className="film-section" id="film" aria-labelledby="film-title">
        <div className="section-heading section-heading--light">
          <span className="section-mark">Trước ngày chung đôi</span>
          <h2 id="film-title">Một thước phim của Đăng Khoa &amp; Thuý Duy</h2>
          <p>Những thước phim Pre Wedding của Đăng Khoa và Thuý Duy.</p>
        </div>
        {weddingVideoUrl ? (
          <video className="wedding-film" controls playsInline preload="metadata" poster={heroPhoto.src || undefined}>
            <source src={weddingVideoUrl} type="video/mp4" />
            Trình duyệt của bạn chưa hỗ trợ phát video.
          </video>
        ) : (
          <div className="video-placeholder">
            <span className="video-placeholder__icon" aria-hidden="true">▶</span>
            <p>Thêm URL R2 vào tệp <code>.env</code> để bật video cưới.</p>
          </div>
        )}
      </section>

      <VideoTimeline />

      <section className="album-section" id="album" aria-labelledby="album-title">
        <div className="section-heading section-heading--album">
          <span className="section-mark">Trước ngày cưới</span>
          <h2 id="album-title">Pre Wedding</h2>
          <p>Bộ ảnh Pre Wedding ghi lại những khoảnh khắc riêng của Đăng Khoa và Thuý Duy.</p>
        </div>
        <div className="photo-grid">
          {photos.map((photo, index) => (
            <PhotoCard key={photo.id} index={index} onOpen={() => {
              setActivePhotoIndex(index);
              setIsSlideshowPlaying(true);
            }} />
          ))}
        </div>
        <a className="album-preview" href="https://kdwedding.com.vn/show/albums/01a16dac-bd26-73bc-979a-726c056456b8" target="_blank" rel="noreferrer">
          <img src="https://image.shotpik.com/1wzinjDxhJ1-6ZviZJSLwmR4KLR3M5Tks?w=1600&v=1792841407" alt="Album lễ đính hôn của Khoa và Duy" loading="lazy" />
          <span className="album-preview__veil" />
          <span className="album-preview__content"><small>ALBUM CEREMONY | ĐÍNH HÔN</small><strong>ĐĂNG KHOA &amp; THÚY DUY</strong><em>Xem album <span aria-hidden="true">↗</span></em></span>
        </a>
      </section>

      <WeddingGame />

      <Guestbook />

      <footer className="site-footer">
        <p>Trần Đăng Khoa <span>&amp;</span> Bùi Thị Thuý Duy</p>
        <span>20 · 12 · 2026</span>
        <a className="site-footer__credit" href="https://mrkiet.name.vn" target="_blank" rel="noreferrer">Design By KietNT</a>
      </footer>

      {!r2BaseUrl && <p className="setup-notice">Ảnh và video sẽ hiện sau khi cấu hình URL công khai của bucket R2 trong `.env`.</p>}

      <dialog
        className="lightbox"
        ref={dialogRef}
        onClose={() => { setActivePhotoIndex(null); setIsSlideshowPlaying(false); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeLightbox(); }}
        aria-label="Xem ảnh Pre Wedding"
      >
        {activePhoto && (
          <div className="lightbox__content">
            <button className="lightbox__close" type="button" onClick={closeLightbox} ref={closeButtonRef} aria-label="Đóng ảnh">×</button>
            <button className="lightbox__arrow lightbox__arrow--prev" type="button" onClick={() => setActivePhotoIndex((activePhotoIndex! - 1 + photos.length) % photos.length)} aria-label="Ảnh trước">‹</button>
            <img key={activePhoto.id} src={activePhoto.src} alt={activePhoto.alt} />
            <button className="lightbox__arrow lightbox__arrow--next" type="button" onClick={() => setActivePhotoIndex((activePhotoIndex! + 1) % photos.length)} aria-label="Ảnh tiếp theo">›</button>
            <div className="lightbox__toolbar">
              <p>{pad(activePhoto.number)} / {pad(photoCount)}</p>
              <button type="button" onClick={() => setIsSlideshowPlaying((playing) => !playing)} aria-label={isSlideshowPlaying ? 'Tạm dừng tự chuyển ảnh' : 'Tiếp tục tự chuyển ảnh'}>
                {isSlideshowPlaying ? 'Tạm dừng' : 'Tiếp tục'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}

export default App;
