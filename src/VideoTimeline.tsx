import { useEffect, useState } from 'react';

type VideoItem = { number: string; title: string; note: string; duration: string; id: string };
const videos: VideoItem[] = [
  { number: '01', title: 'Một ngày, một lời hẹn', note: 'Trailer Đăng Khoa & Thuý Duy', duration: '00:56', id: '5u2EPIfCvO4' },
  { number: '02', title: 'Những lời chúc dành cho Đăng Khoa & Thuý Duy', note: 'Phóng sự cưới', duration: '08:04', id: 'N6VIxGeSCEQ' },
  { number: '03', title: 'Xem trọn nghi lễ', note: 'Phim cưới truyền thống', duration: '28:20', id: 'pMKfQE2vZMI' },
];

function VideoCard({ item, onPlay }: { item: VideoItem; onPlay: () => void }) {
  return <article className="video-timeline__card"><div className="video-timeline__meta"><span>{item.number}</span><span>{item.duration}</span></div><div className="video-timeline__player"><button className="video-timeline__poster" type="button" onClick={onPlay} aria-label={`Phát ${item.title}`}><img src={`https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`} alt="" loading="lazy" /><span>▶</span></button></div><div className="video-timeline__copy"><p className="section-mark">{item.note}</p><h3>{item.title}</h3><a href={`https://www.youtube.com/watch?v=${item.id}`} target="_blank" rel="noreferrer" onClick={() => window.dispatchEvent(new Event('wedding:pause-all'))}>Xem trên YouTube ↗</a></div></article>;
}

export default function VideoTimeline() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeVideo = videos.find((item) => item.id === activeId) ?? null;
  useEffect(() => {
    if (!activeVideo) return;
    window.dispatchEvent(new Event('wedding:pause-all'));
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setActiveId(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); window.dispatchEvent(new Event('wedding:resume-music')); };
  }, [activeVideo]);
  return <section className="video-timeline" id="video-timeline" aria-labelledby="video-timeline-title"><div className="video-timeline__heading"><span className="section-mark">Thước phim ngày vui</span><h2 id="video-timeline-title">Câu chuyện của Đăng Khoa &amp; Thuý Duy</h2><p>Một timeline nhỏ đi từ rung động đầu tiên đến những nghi lễ gia đình. Bấm phát để xem từng chương.</p></div><div className="video-timeline__list">{videos.map((item) => <VideoCard key={item.id} item={item} onPlay={() => setActiveId(item.id)} />)}</div>{activeVideo && <div className="video-lightbox" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveId(null); }}><div className="video-lightbox__dialog" role="dialog" aria-modal="true" aria-label={activeVideo.title}><button className="video-lightbox__close" type="button" onClick={() => setActiveId(null)} aria-label="Đóng video">×</button><div className="video-lightbox__player"><iframe onLoad={() => window.dispatchEvent(new Event('wedding:pause-all'))} src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?rel=0&modestbranding=1&autoplay=1`} title={activeVideo.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div><p>{activeVideo.note} · {activeVideo.duration}</p></div></div>}</section>;
}
