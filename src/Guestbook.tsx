import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

type Wish = { id: string; name: string; message: string; createdAt: string };
type MyWish = { name: string; message: string; status?: string; canEdit: boolean; editUntil: number };
type TurnstileApi = {
  render: (element: HTMLElement, options: { sitekey: string; theme: 'light'; callback: (token: string) => void; 'expired-callback': () => void; 'error-callback': () => void }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileApi }
}

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const submissionDeadline = new Date('2027-01-01T00:00:00+07:00');
const mockWishes: Wish[] = Array.from({ length: 12 }, (_, index) => ({
  id: `mock-${index + 1}`,
  name: ['Minh Anh', 'Hoàng Nam', 'Lan Phương', 'Tuấn Minh', 'Ngọc Hân', 'Gia đình Khoa'][index % 6],
  message: ['Chúc hai bạn trăm năm hạnh phúc, luôn nắm tay nhau qua mọi chặng đường!', 'Một ngày thật đẹp và một hành trình thật nhiều tiếng cười. Chúc mừng Đăng Khoa và Thuý Duy!', 'Chúc tình yêu của hai bạn luôn dịu dàng, ấm áp và đầy ắp những kỷ niệm đáng nhớ.'][index % 3],
  createdAt: new Date(Date.now() - index * 86400000).toISOString(),
}));
const mockMode = new URLSearchParams(window.location.search).has('mock-wishes');
const blockedLanguage = /\b(đụ|địt|đéo|cặc|lồn|loz|đĩ|điếm|fuck|shit|bitch|cunt|asshole)\b/i;

function Turnstile({ onToken, resetCount }: { onToken: (token: string) => void; resetCount: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let mounted = true;
    const render = () => {
      if (!mounted || !containerRef.current || !window.turnstile || widgetRef.current) return;
      widgetRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: 'light',
        callback: onToken,
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken(''),
      });
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
    if (existing) {
      existing.addEventListener('load', render);
      render();
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = 'true';
      script.addEventListener('load', render);
      document.head.appendChild(script);
    }
    return () => {
      mounted = false;
      existing?.removeEventListener('load', render);
      if (widgetRef.current && window.turnstile) window.turnstile.remove(widgetRef.current);
      widgetRef.current = null;
    };
  }, [onToken]);

  useEffect(() => {
    if (resetCount > 0 && widgetRef.current) window.turnstile?.reset(widgetRef.current);
  }, [resetCount]);

  return <div ref={containerRef} className="guestbook__turnstile" aria-label="Xác minh chống spam" />;
}

export default function Guestbook() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [token, setToken] = useState('');
  const [resetCount, setResetCount] = useState(0);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [closed, setClosed] = useState(() => new Date() >= submissionDeadline);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [myWish, setMyWish] = useState<MyWish | null>(null);
  const [editing, setEditing] = useState(false);
  const [carouselPage, setCarouselPage] = useState(0);
  const entriesRef = useRef<HTMLDivElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [moderationStatus, setModerationStatus] = useState<'idle' | 'checking' | 'clear' | 'needs-edit'>('idle');
  const [moderationIssue, setModerationIssue] = useState<'name' | 'message' | 'both' | 'offtopic' | 'other'>('other');
  const [nameCheck, setNameCheck] = useState<'idle' | 'checking' | 'clear' | 'pending' | 'rejected'>('idle');
  const [nameCheckMessage, setNameCheckMessage] = useState('');
  const handleToken = useRef((value: string) => setToken(value)).current;

  const loadWishes = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(false);
    try {
      const response = await fetch('/api/wishes', { signal, cache: 'no-store' });
      if (!response.ok) throw new Error('Không tải được lời chúc');
      const data = await response.json() as { wishes: Wish[]; alreadySubmitted?: boolean; myWish?: MyWish | null; closed?: boolean };
      setWishes(mockMode ? [...mockWishes, ...data.wishes] : data.wishes);
      setAlreadySubmitted(Boolean(data.alreadySubmitted));
      setMyWish(data.myWish || null);
      setClosed(Boolean(data.closed));
    } catch (error: unknown) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadWishes(controller.signal);
    return () => controller.abort();
  }, [loadWishes]);

  useEffect(() => {
    const trimmed = message.trim();
    const identity = name.trim();
    if (!modalOpen || (!identity && !trimmed)) { setModerationStatus('idle'); setModerationIssue('other'); return; }
    setModerationStatus('checking');
    const timer = window.setTimeout(() => {
      const badName = blockedLanguage.test(identity);
      const badMessage = blockedLanguage.test(trimmed);
      const likelyWedding = /(khoa|duy|đám cưới|hạnh phúc|chúc|trăm năm|yêu thương|hôn nhân|lứa đôi|tân hôn)/i.test(trimmed);
      const offTopic = trimmed.length < 12 || !likelyWedding;
      const needsEdit = badName || badMessage || offTopic || /https?:\/\/|www\.|telegram|zalo|casino|bán hàng|quảng cáo|free money|contact me/i.test(`${identity} ${trimmed}`);
      setModerationIssue(badName && badMessage ? 'both' : badName ? 'name' : badMessage ? 'message' : offTopic ? 'offtopic' : 'other');
      setModerationStatus(needsEdit ? 'needs-edit' : 'clear');
    }, 450);
    return () => window.clearTimeout(timer);
  }, [message, modalOpen]);

  useEffect(() => {
    const value = name.trim();
    if (!modalOpen || value.length < 2) { setNameCheck('idle'); setNameCheckMessage(''); return; }
    setNameCheck('checking');
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch('/api/moderate-name', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: value }), signal: controller.signal })
        .then((response) => response.json() as Promise<{ ok?: boolean; pending?: boolean; message?: string }>)
        .then((data) => { setNameCheck(data.pending ? 'pending' : data.ok ? 'clear' : 'rejected'); setNameCheckMessage(data.message || ''); })
        .catch(() => { if (!controller.signal.aborted) { setNameCheck('clear'); setNameCheckMessage('Tên sẽ được kiểm tra lần cuối khi gửi.'); } });
    }, 500);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [name, modalOpen]);

  useEffect(() => {
    const timer = window.setInterval(() => setClosed(new Date() >= submissionDeadline), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  async function sendWish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || sending || closed || (alreadySubmitted && !editing)) return;
    setSending(true);
    setFeedback('');
    try {
      const response = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), message: message.trim(), token }),
      });
      const data = await response.json() as { message?: string; editUntil?: number };
      if (!response.ok) throw new Error(data.message || 'Chưa gửi được lời chúc. Vui lòng thử lại.');
      // The moderation result is now persisted. Re-read D1 so approved wishes
      // appear immediately and the visitor status matches the server.
      await loadWishes();
      setEditing(false);
      setName('');
      setMessage('');
      setModalOpen(false);
      setModerationStatus('idle');
      setFeedback(data.message || 'Lời chúc đã được ghi nhận. Cảm ơn bạn!');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Chưa gửi được lời chúc. Vui lòng thử lại.');
    } finally {
      setToken('');
      setResetCount((count) => count + 1);
      setSending(false);
    }
  }

  function startEditing() {
    if (!myWish?.canEdit || closed) return;
    setName(myWish.name);
    setMessage(myWish.message);
    setEditing(true);
    setModalOpen(true);
    setFeedback('Bạn có thể sửa lời chúc trong 10 phút đầu. Bản sửa sẽ được AI kiểm duyệt lại.');
  }

  const totalCards = wishes.length + 1;
  const pageCount = Math.max(1, Math.ceil(totalCards / 2));

  useEffect(() => {
    const container = entriesRef.current;
    if (!container) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer = 0;
    const stop = () => { if (timer) window.clearInterval(timer); timer = 0; };
    const start = () => {
      stop();
      timer = window.setInterval(() => {
        const max = container.scrollWidth - container.clientWidth;
        const next = container.scrollLeft + container.clientWidth;
        container.scrollTo({ left: next >= max - 4 ? 0 : next, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }, 4200);
    };
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting ? start() : stop(), { threshold: .15, rootMargin: '0px 0px -10% 0px' });
    const updatePage = () => setCarouselPage(Math.min(pageCount - 1, Math.round(container.scrollLeft / container.clientWidth)));
    observer.observe(container);
    container.addEventListener('scroll', updatePage, { passive: true });
    container.addEventListener('focusin', stop);
    container.addEventListener('focusout', start);
    const rect = container.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) start();
    return () => { stop(); observer.disconnect(); container.removeEventListener('scroll', updatePage); container.removeEventListener('focusin', stop); container.removeEventListener('focusout', start); };
  }, [loading, wishes.length, pageCount]);

  function goToCarouselPage(page: number) {
    entriesRef.current?.scrollTo({ left: page * (entriesRef.current.clientWidth || 0), behavior: 'smooth' });
    setCarouselPage(page);
  }

  return (
    <section className="guestbook" id="guestbook" aria-labelledby="guestbook-title">
      <div className="guestbook__heading">
        <p className="section-mark">Sổ lời chúc</p>
        <h2 id="guestbook-title">Để lại một lời thương</h2>
        <p>Gửi lời chúc tới Đăng Khoa và Thuý Duy trong ngày vui này.</p>
      </div>
      <div className="guestbook__layout">
        <div className="guestbook__form">
          {!modalOpen && !closed && (!alreadySubmitted || editing) && <button type="button" className="guestbook__open" onClick={() => setModalOpen(true)}>{editing ? 'Tiếp tục sửa lời chúc' : 'Gửi lời chúc'}</button>}
          {!modalOpen && closed && <p className="guestbook__notice">Sổ lời chúc đã đóng sau ngày 31/12/2026.</p>}
          {!modalOpen && alreadySubmitted && !editing && <p className="guestbook__notice">Bạn đã gửi lời chúc rồi. Cảm ơn bạn!</p>}
          {!modalOpen && alreadySubmitted && !editing && myWish?.canEdit && <button type="button" className="guestbook__edit" onClick={startEditing}>Sửa lời chúc</button>}
          {!modalOpen && feedback && <p className="guestbook__feedback" role="status">{feedback}</p>}
          {modalOpen && <div className="wish-modal" role="dialog" aria-modal="true" aria-labelledby="wish-modal-title">
            <div className="wish-modal__panel">
              <button type="button" className="wish-modal__close" onClick={() => setModalOpen(false)} aria-label="Đóng form">×</button>
              <p className="section-mark">Sổ lời chúc</p>
              <h3 id="wish-modal-title">Để lại một lời thương</h3>
              <form onSubmit={sendWish}>
          <label htmlFor="wish-name">Tên của bạn</label>
          <input id="wish-name" name="name" autoComplete="name" maxLength={50} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Bạn tên gì?" />
          {nameCheck !== 'idle' && <p className={`guestbook__live-status guestbook__live-status--${nameCheck === 'rejected' ? 'needs-edit' : nameCheck === 'clear' ? 'clear' : 'checking'}`} role="status">{nameCheck === 'checking' ? 'AI Kiểm Duyệt đang kiểm tra tên…' : nameCheck === 'clear' ? `AI Kiểm Duyệt tên: ${nameCheckMessage || 'phù hợp.'}` : nameCheck === 'pending' ? 'AI Kiểm Duyệt tên: chưa có kết quả, sẽ kiểm tra lại khi gửi.' : `AI Kiểm Duyệt tên: ${nameCheckMessage || 'không phù hợp.'}`}</p>}
          <label htmlFor="wish-message">Lời chúc</label>
          <textarea id="wish-message" name="message" rows={5} maxLength={500} required value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Viết vài dòng gửi Đăng Khoa và Thuý Duy..." />
          <span className="guestbook__limit">{message.length}/500</span>
          {closed ? <p className="guestbook__notice">Sổ lời chúc đã đóng sau ngày 31/12/2026.</p> : alreadySubmitted && !editing ? <p className="guestbook__notice">Bạn đã gửi lời chúc rồi. Cảm ơn bạn!</p> : siteKey ? <Turnstile onToken={handleToken} resetCount={resetCount} /> : <p className="guestbook__notice">Sổ lời chúc đang được chuẩn bị.</p>}
          {alreadySubmitted && !editing && myWish?.canEdit && <button type="button" className="guestbook__edit" onClick={startEditing}>Sửa lời chúc</button>}
          {(!alreadySubmitted || editing) && <button type="submit" disabled={closed || !siteKey || !token || sending || moderationStatus === 'needs-edit' || nameCheck === 'checking' || nameCheck === 'rejected'}>{sending ? 'Đang kiểm duyệt…' : editing ? 'Lưu lời chúc đã sửa' : 'Gửi lời chúc'}</button>}
          {moderationStatus !== 'idle' && <p className={`guestbook__live-status guestbook__live-status--${moderationStatus}`} role="status">{moderationStatus === 'checking' ? 'AI Kiểm Duyệt đang phân tích tên và lời chúc…' : moderationStatus === 'clear' ? 'AI Kiểm Duyệt: tên và lời chúc phù hợp để gửi.' : moderationIssue === 'both' ? 'AI Kiểm Duyệt: tên và lời chúc đều có ngôn từ tục tĩu hoặc không phù hợp.' : moderationIssue === 'name' ? 'AI Kiểm Duyệt: tên người gửi có ngôn từ tục tĩu hoặc không phù hợp.' : moderationIssue === 'message' ? 'AI Kiểm Duyệt: lời chúc có ngôn từ tục tĩu hoặc không phù hợp.' : moderationIssue === 'offtopic' ? 'AI Kiểm Duyệt: hãy nhập lời chúc liên quan đến đám cưới Khoa và Duy.' : 'AI Kiểm Duyệt: hãy bỏ liên kết, quảng cáo hoặc nội dung ngoài lề khỏi tên và lời chúc.'}</p>}
          <p className="guestbook__moderation">AI Kiểm Duyệt sẽ kiểm tra lần cuối trước khi lời chúc hiển thị.</p>
          {feedback && <p className="guestbook__feedback" role="status">{feedback}</p>}
              </form>
            </div>
          </div>}
        </div>
        <div className="guestbook__entries-wrap">
          <div ref={entriesRef} className="guestbook__entries" aria-live="polite">
          {loading && <p className="guestbook__empty">Đang tải lời chúc…</p>}
          {!loading && loadError && <p className="guestbook__empty">Chưa tải được sổ lời chúc. Vui lòng thử lại sau.</p>}
          <article className="guestbook__entry guestbook__entry--featured">
            <p>“Chúc mừng anh Đăng Khoa và chị Thuý Duy trăm năm hạnh phúc! Chúc anh chị luôn yêu thương, thấu hiểu và đồng hành cùng nhau, để mỗi ngày bên nhau đều là một ngày thật vui và bình yên.”</p>
            <div><strong>Nguyễn Tuấn Kiệt · Lời chúc mở đầu</strong></div>
          </article>
          {wishes.map((wish) => (
            <article className="guestbook__entry" key={wish.id}>
              <p>“{wish.message}”</p>
              <div><strong>{wish.name}</strong><time dateTime={wish.createdAt}>{new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(wish.createdAt))}</time></div>
            </article>
          ))}
          </div>
          {(totalCards > 1 || mockMode) && <div className="guestbook__dots" aria-label="Trang lời chúc">{Array.from({ length: pageCount }, (_, index) => <button key={index} className={index === carouselPage ? 'is-active' : ''} type="button" onClick={() => goToCarouselPage(index)} aria-label={`Xem nhóm lời chúc ${index + 1}`} />)}</div>}
        </div>
      </div>
    </section>
  );
}
