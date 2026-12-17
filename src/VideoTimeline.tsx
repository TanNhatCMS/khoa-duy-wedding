import { useState } from 'react';

type VideoItem = { number: string; title: string; note: string; duration: string; id: string };
const videos: VideoItem[] = [
  { number: '01', title: 'Một ngày, một lời hẹn', note: 'Trailer Đăng Khoa & Thuý Duy', duration: '00:56', id: '5u2EPIfCvO4' },
  { number: '02', title: 'Những lời chúc dành cho Đăng Khoa & Thuý Duy', note: 'Phóng sự cưới', duration: '08:04', id: 'N6VIxGeSCEQ' },
  { number: '03', title: 'Xem trọn nghi lễ', note: 'Phim cưới truyền thống', duration: '28:20', id: 'pMKfQE2vZMI' },
];

function VideoCard({ item, active, onPlay }: { item: VideoItem; active: boolean; onPlay: () => void }) {
  return <article className={`video-timeline__card${active ? ' is-active' : ''}`}><div className="video-timeline__meta"><span>{item.number}</span><span>{item.duration}</span></div><div className="video-timeline__player">{active ? <iframe src={`https://www.youtube-nocookie.com/embed/${item.id}?rel=0&modestbranding=1`} title={item.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : <button className="video-timeline__poster" type="button" onClick={onPlay} aria-label={`Phát ${item.title}`}><img src={`https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`} alt="" loading="lazy" /><span>▶</span></button>}</div><div className="video-timeline__copy"><p className="section-mark">{item.note}</p><h3>{item.title}</h3><a href={`https://www.youtube.com/watch?v=${item.id}`} target="_blank" rel="noreferrer">Xem trên YouTube ↗</a></div></article>;
}

export default function VideoTimeline() {
  const [activeId, setActiveId] = useState<string | null>(null);
  return <section className="video-timeline" id="video-timeline" aria-labelledby="video-timeline-title"><div className="video-timeline__heading"><span className="section-mark">Thước phim ngày vui</span><h2 id="video-timeline-title">Câu chuyện của Đăng Khoa &amp; Thuý Duy</h2><p>Một timeline nhỏ đi từ rung động đầu tiên đến những nghi lễ gia đình. Bấm phát để xem từng chương.</p></div><div className="video-timeline__list">{videos.map((item) => <VideoCard key={item.id} item={item} active={activeId === item.id} onPlay={() => setActiveId(item.id)} />)}</div></section>;
}
