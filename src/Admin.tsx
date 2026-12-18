import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import './admin.css';

type Wish = {
  id: string;
  name: string;
  message: string;
  status: string;
  aiStatus: string;
  aiReason: string;
  createdAt: string;
  moderatedAt?: string | null;
};

type Settings = {
  namePrompt: string;
  messagePrompt: string;
};

type NavSection = 'overview' | 'wishes' | 'game' | 'settings';
type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type SortOrder = 'newest' | 'oldest';
type Banner = { type: 'success' | 'error'; text: string } | null;

const NAME_PROMPT_MAX = 2000;
const MESSAGE_PROMPT_MAX = 4000;
const GAME_WISH_MAX_LENGTH = 200;
const GAME_WISH_MAX_COUNT = 30;
const DEFAULT_GAME_WISHES = [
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

function normalizeStatus(status: string): 'approved' | 'rejected' | 'pending' {
  if (status === 'approved') return 'approved';
  if (status === 'rejected') return 'rejected';
  return 'pending';
}

function statusLabel(status: string): string {
  const norm = normalizeStatus(status);
  if (norm === 'approved') return 'Đã duyệt';
  if (norm === 'rejected') return 'Từ chối';
  return 'Chờ duyệt';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ---------- Inline SVG Icons (1.75px stroke, Phosphor/Lucide style) ---------- */
function IconDashboard() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}

function IconMessage() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function IconSparkles() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M5 19l.9 2.1L8 22l-2.1.9L5 25l-.9-2.1L2 22l2.1-.9L5 19z" transform="translate(0 -3)" />
    </svg>
  );
}

function IconRefresh({ spinning = false }: { spinning?: boolean }) {
  return (
    <svg className={spinning ? 'adm-spin' : undefined} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  );
}

function IconX() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconMenu() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function IconLogout() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function IconGamepad() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="6" y1="12" x2="10" y2="12" />
      <line x1="8" y1="10" x2="8" y2="14" />
      <line x1="15" y1="13" x2="15.01" y2="13" />
      <line x1="18" y1="11" x2="18.01" y2="11" />
      <rect x="2" y="6" width="20" height="12" rx="4" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function IconArrowUp() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  );
}

function IconArrowDown() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IconExternal() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function IconEye({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function Admin() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [wishes, setWishes] = useState<Wish[]>([]);
  const [settings, setSettings] = useState<Settings>({ namePrompt: '', messagePrompt: '' });
  const [gameWishes, setGameWishes] = useState<string[]>(DEFAULT_GAME_WISHES);
  const [newGameWish, setNewGameWish] = useState('');
  const [savingGameWishes, setSavingGameWishes] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [loginError, setLoginError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [busyWishId, setBusyWishId] = useState<string | null>(null);
  const [wishToDelete, setWishToDelete] = useState<Wish | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const autoRetryingAi = useRef(new Set<string>());
  const [promptUnlocked, setPromptUnlocked] = useState(false);
  const [promptPasskey, setPromptPasskey] = useState('');
  const [promptError, setPromptError] = useState('');

  const load = useCallback(async () => {
    setLoadingData(true);
    try {
      const response = await fetch('/api/admin/wishes');
      if (response.ok) {
        const data = await response.json();
        setLoggedIn(true);
        setWishes(Array.isArray(data.wishes) ? data.wishes : []);
        if (data.settings) {
          setSettings({
            namePrompt: data.settings.namePrompt ?? '',
            messagePrompt: data.settings.messagePrompt ?? '',
          });
        }
        if (Array.isArray(data.gameWishes) && data.gameWishes.length > 0) {
          // Be tolerant of older deployments that returned D1 rows instead of
          // the string[] contract expected by the editor.
          const normalizedGameWishes = data.gameWishes
            .map((item: unknown) => typeof item === 'string' ? item : (item && typeof item === 'object' && 'message' in item && typeof item.message === 'string' ? item.message : ''))
            .filter(Boolean);
          if (normalizedGameWishes.length > 0) setGameWishes(normalizedGameWishes);
        }
        setLastSyncedAt(new Date());
      } else if (response.status === 401) {
        setLoggedIn(false);
      }
    } catch {
      setBanner({ type: 'error', text: 'Không thể tải dữ liệu từ máy chủ.' });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const pending = wishes.filter((wish) => wish.aiStatus === 'pending' && !autoRetryingAi.current.has(wish.id));
    if (pending.length === 0) return;
    pending.forEach((wish) => autoRetryingAi.current.add(wish.id));
    void Promise.all(pending.map((wish) => fetch('/api/admin/wishes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'retry-ai', id: wish.id }),
    }))).then(() => load());
  }, [wishes, load]);

  useEffect(() => {
    if (!wishToDelete) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) {
        setWishToDelete(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wishToDelete, deleting]);

  async function login(event: FormEvent) {
    event.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setLoginError(data.message || 'Đăng nhập thất bại.');
        return;
      }
      setPassword('');
      setLoggedIn(true);
      await load();
    } catch {
      setLoginError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function moderate(id: string, status: 'approved' | 'rejected') {
    setBusyWishId(id);
    setBanner(null);
    try {
      const response = await fetch('/api/admin/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setBanner({ type: 'error', text: data.message || 'Không thể cập nhật trạng thái lời chúc.' });
        return;
      }
      setBanner({
        type: 'success',
        text: status === 'approved' ? 'Đã duyệt lời chúc và hiển thị trên sổ lưu bút.' : 'Đã từ chối lời chúc.',
      });
      await load();
    } catch {
      setBanner({ type: 'error', text: 'Lỗi kết nối khi cập nhật lời chúc.' });
    } finally {
      setBusyWishId(null);
    }
  }

  async function confirmDeleteWish() {
    if (!wishToDelete) return;
    setDeleting(true);
    setBanner(null);
    try {
      const response = await fetch('/api/admin/wishes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: wishToDelete.id }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setBanner({ type: 'error', text: data.message || 'Không thể xoá lời chúc.' });
        return;
      }
      setWishToDelete(null);
      setBanner({ type: 'success', text: 'Đã xoá lời chúc khỏi hệ thống.' });
      await load();
    } catch {
      setBanner({ type: 'error', text: 'Lỗi kết nối khi xoá lời chúc.' });
    } finally {
      setDeleting(false);
    }
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    setBanner(null);
    try {
      const response = await fetch('/api/admin/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save-settings', ...settings }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBanner({ type: 'error', text: data.message || 'Không lưu được cài đặt AI.' });
        return;
      }
      setBanner({ type: 'success', text: 'Đã lưu cài đặt prompt kiểm duyệt AI.' });
    } catch {
      setBanner({ type: 'error', text: 'Lỗi kết nối khi lưu cài đặt.' });
    } finally {
      setSavingSettings(false);
    }
  }

  function addGameWish() {
    const trimmed = newGameWish.trim();
    if (!trimmed) return;
    if (gameWishes.length >= GAME_WISH_MAX_COUNT) {
      setBanner({ type: 'error', text: `Chỉ hỗ trợ tối đa ${GAME_WISH_MAX_COUNT} câu chúc cho game.` });
      return;
    }
    setGameWishes((prev) => [...prev, trimmed.slice(0, GAME_WISH_MAX_LENGTH)]);
    setNewGameWish('');
    setBanner(null);
  }

  function updateGameWish(index: number, value: string) {
    setGameWishes((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function moveGameWish(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= gameWishes.length) return;
    setGameWishes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function removeGameWish(index: number) {
    if (gameWishes.length <= 1) {
      setBanner({ type: 'error', text: 'Cần giữ lại ít nhất 1 câu chúc cho game.' });
      return;
    }
    setGameWishes((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function saveGameWishes(event: FormEvent) {
    event.preventDefault();
    const cleaned = gameWishes.map((item) => item.trim()).filter(Boolean);
    if (cleaned.length === 0) {
      setBanner({ type: 'error', text: 'Danh sách phải có ít nhất 1 câu chúc hợp lệ.' });
      return;
    }
    setSavingGameWishes(true);
    setBanner(null);
    try {
      const response = await fetch('/api/admin/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save-game-wishes', gameWishes: cleaned }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBanner({ type: 'error', text: data.message || 'Không lưu được danh sách câu chúc game.' });
        return;
      }
      if (Array.isArray(data.gameWishes)) {
        const normalizedGameWishes = data.gameWishes
          .map((item: unknown) => typeof item === 'string' ? item : (item && typeof item === 'object' && 'message' in item && typeof item.message === 'string' ? item.message : ''))
          .filter(Boolean);
        if (normalizedGameWishes.length > 0) setGameWishes(normalizedGameWishes);
      }
      setBanner({ type: 'success', text: 'Đã lưu danh sách câu chúc cho game.' });
    } catch {
      setBanner({ type: 'error', text: 'Lỗi kết nối khi lưu danh sách câu chúc game.' });
    } finally {
      setSavingGameWishes(false);
    }
  }

  function logout() {
    document.cookie = 'khoa_duy_admin=; Max-Age=0; Path=/';
    setLoggedIn(false);
    setPromptUnlocked(false);
    setPromptPasskey('');
    setPromptError('');
    setBanner(null);
  }

  const stats = useMemo(() => {
    let approved = 0;
    let pending = 0;
    let rejected = 0;
    for (const wish of wishes) {
      const norm = normalizeStatus(wish.status);
      if (norm === 'approved') approved += 1;
      else if (norm === 'rejected') rejected += 1;
      else pending += 1;
    }
    const total = wishes.length;
    const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;
    return { total, approved, pending, rejected, approvalRate };
  }, [wishes]);

  const filteredWishes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = wishes.filter((wish) => {
      const norm = normalizeStatus(wish.status);
      if (statusFilter !== 'all' && norm !== statusFilter) return false;
      if (!query) return true;
      return (
        wish.name.toLowerCase().includes(query) ||
        wish.message.toLowerCase().includes(query) ||
        (wish.aiReason && wish.aiReason.toLowerCase().includes(query))
      );
    });
    list.sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });
    return list;
  }, [wishes, statusFilter, searchQuery, sortOrder]);

  const recentQueue = useMemo(() => {
    const pendingFirst = [...wishes].sort((a, b) => {
      const pa = normalizeStatus(a.status) === 'pending' ? 0 : 1;
      const pb = normalizeStatus(b.status) === 'pending' ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return pendingFirst.slice(0, 5);
  }, [wishes]);

  function openWishesWithFilter(filter: StatusFilter) {
    setStatusFilter(filter);
    setActiveNav('wishes');
    setSidebarOpen(false);
  }

  function renderWishCard(wish: Wish) {
    const norm = normalizeStatus(wish.status);
    const isBusy = busyWishId === wish.id;
    return (
      <article className="adm-wish-card" key={wish.id}>
        <div className="adm-wish-card__top">
          <div className="adm-wish-author">
            <span className="adm-avatar" aria-hidden="true">{getInitials(wish.name)}</span>
            <div className="adm-wish-author__meta">
              <strong>{wish.name}</strong>
              <time className="adm-tabular" dateTime={wish.createdAt}>
                {formatDateTime(wish.createdAt)}
              </time>
            </div>
          </div>
          <div className="adm-badges">
            <span className={`adm-badge adm-badge--${norm}`}>
              {norm === 'approved' && <IconCheck />}
              {norm === 'pending' && <IconClock />}
              {norm === 'rejected' && <IconX />}
              {statusLabel(wish.status)}
            </span>
            <span className="adm-badge" title="Kết quả phân loại từ AI">
              <IconSparkles />
              AI: {statusLabel(wish.aiStatus)}
            </span>
          </div>
        </div>

        <p className="adm-wish-message">{wish.message}</p>

        {wish.aiReason && (
          <div className="adm-ai-note">
            <IconSparkles />
            <span>
              <strong>Ghi chú AI:</strong> {wish.aiReason}
            </span>
          </div>
        )}

        <div className="adm-wish-actions">
          <div className="adm-wish-actions__group">
            <button
              type="button"
              className="adm-btn adm-btn--approve"
              disabled={isBusy || norm === 'approved'}
              onClick={() => void moderate(wish.id, 'approved')}
            >
              <IconCheck />
              {norm === 'approved' ? 'Đã duyệt' : 'Duyệt'}
            </button>
            <button
              type="button"
              className="adm-btn adm-btn--reject"
              disabled={isBusy || norm === 'rejected'}
              onClick={() => void moderate(wish.id, 'rejected')}
            >
              <IconX />
              {norm === 'rejected' ? 'Đã từ chối' : 'Từ chối'}
            </button>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn--danger"
            disabled={isBusy}
            onClick={() => setWishToDelete(wish)}
          >
            <IconTrash />
            Xoá
          </button>
        </div>
      </article>
    );
  }

  /* ---------- Unauthenticated Login View ---------- */
  if (!loggedIn) {
    return (
      <main className="adm-login-wrap">
        <form className="adm-login-card" onSubmit={login}>
          <div className="adm-login-brand">
            <span className="adm-monogram" aria-hidden="true">
              K<span>&amp;</span>D
            </span>
            <div>
              <p className="adm-eyebrow">Khoa &amp; Duy Wedding</p>
            </div>
          </div>

          <h1>Quản trị lời chúc</h1>
          <p className="adm-login-sub">
            Đăng nhập để kiểm duyệt sổ lưu bút và cấu hình bộ lọc AI.
          </p>

          <div className="adm-field">
            <label htmlFor="admin-password">Mật khẩu quản trị</label>
            <div className="adm-input-group">
              <input
                id="admin-password"
                className="adm-input adm-input--with-action"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Nhập mật khẩu..."
                autoComplete="current-password"
                required
                autoFocus
              />
              <button
                type="button"
                className="adm-input-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                <IconEye open={showPassword} />
              </button>
            </div>
          </div>

          {loginError && (
            <div className="adm-alert adm-alert--error" role="alert" style={{ marginBottom: 16 }}>
              <span>{loginError}</span>
            </div>
          )}

          <button type="submit" className="adm-btn adm-btn--primary adm-btn--lg" disabled={loggingIn}>
            {loggingIn ? 'Đang xác thực...' : 'Đăng nhập Dashboard'}
          </button>

          <div className="adm-login-footer">
            <a className="adm-link" href="/">
              ← Quay lại thiệp cưới
            </a>
          </div>
        </form>
      </main>
    );
  }

  /* ---------- Authenticated Dashboard Shell ---------- */
  const pageMeta: Record<NavSection, { eyebrow: string; title: string }> = {
    overview: { eyebrow: 'Admin / Tổng quan', title: 'Tổng quan kiểm duyệt' },
    wishes: { eyebrow: 'Admin / Sổ lưu bút', title: 'Quản lý lời chúc' },
    game: { eyebrow: 'Admin / Mini-game', title: 'Danh sách câu chúc Game' },
    settings: { eyebrow: 'Admin / Cấu hình', title: 'Cài đặt kiểm duyệt AI' },
  };

  return (
    <div className="adm-root">
      <div className="adm-shell">
        {sidebarOpen && (
          <div className="adm-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        )}

        <aside className={`adm-sidebar${sidebarOpen ? ' adm-sidebar--open' : ''}`} aria-label="Điều hướng quản trị">
          <div className="adm-sidebar__brand">
            <span className="adm-monogram" aria-hidden="true">
              K<span>&amp;</span>D
            </span>
            <div className="adm-sidebar__title">
              <strong>Khoa &amp; Duy</strong>
              <span>Admin Dashboard</span>
            </div>
          </div>

          <nav className="adm-nav">
            <button
              type="button"
              className="adm-nav__item"
              aria-current={activeNav === 'overview' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('overview');
                setSidebarOpen(false);
              }}
            >
              <span className="adm-nav__left">
                <IconDashboard />
                Tổng quan
              </span>
            </button>

            <button
              type="button"
              className="adm-nav__item"
              aria-current={activeNav === 'wishes' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('wishes');
                setSidebarOpen(false);
              }}
            >
              <span className="adm-nav__left">
                <IconMessage />
                Lời chúc
              </span>
              <span className={`adm-nav__badge adm-tabular${stats.pending > 0 ? ' adm-nav__badge--warn' : ''}`}>
                {stats.pending > 0 ? `${stats.pending} chờ` : stats.total}
              </span>
            </button>

            <button
              type="button"
              className="adm-nav__item"
              aria-current={activeNav === 'game' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('game');
                setSidebarOpen(false);
              }}
            >
              <span className="adm-nav__left">
                <IconGamepad />
                Câu chúc Game
              </span>
              <span className="adm-nav__badge adm-tabular">{gameWishes.length}</span>
            </button>

            <button
              type="button"
              className="adm-nav__item"
              aria-current={activeNav === 'settings' ? 'page' : undefined}
              onClick={() => {
                setActiveNav('settings');
                setSidebarOpen(false);
              }}
            >
              <span className="adm-nav__left">
                <IconSparkles />
                Cài đặt AI
              </span>
            </button>
          </nav>

          <div className="adm-sidebar__footer">
            <a className="adm-sidebar__link" href="/" target="_blank" rel="noreferrer">
              <IconExternal />
              Xem thiệp cưới
            </a>
            <button type="button" className="adm-sidebar__logout" onClick={logout}>
              <IconLogout />
              Đăng xuất
            </button>
          </div>
        </aside>

        <div className="adm-main">
          <header className="adm-topbar">
            <div className="adm-topbar__left">
              <button
                type="button"
                className="adm-menu-btn"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label="Mở menu điều hướng"
              >
                <IconMenu />
              </button>
              <div className="adm-topbar__heading">
                <p className="adm-eyebrow">{pageMeta[activeNav].eyebrow}</p>
                <h1>{pageMeta[activeNav].title}</h1>
              </div>
            </div>

            <div className="adm-topbar__right">
              {lastSyncedAt && (
                <span className="adm-sync-time adm-tabular">
                  Cập nhật lúc {lastSyncedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
              <button
                type="button"
                className="adm-btn adm-btn--secondary"
                onClick={() => void load()}
                disabled={loadingData}
              >
                <IconRefresh spinning={loadingData} />
                Làm mới
              </button>
            </div>
          </header>

          <main className="adm-content">
            {banner && (
              <div
                className={`adm-alert ${banner.type === 'error' ? 'adm-alert--error' : 'adm-alert--success'}`}
                role={banner.type === 'error' ? 'alert' : 'status'}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  className="adm-alert__close"
                  onClick={() => setBanner(null)}
                  aria-label="Đóng thông báo"
                >
                  <IconX />
                </button>
              </div>
            )}

            {/* ---------- OVERVIEW SECTION ---------- */}
            {activeNav === 'overview' && (
              <>
                <section className="adm-kpi-grid" aria-label="Thống kê lời chúc">
                  <button
                    type="button"
                    className="adm-kpi-card adm-kpi-card--interactive"
                    onClick={() => openWishesWithFilter('all')}
                  >
                    <div className="adm-kpi-top">
                      <span className="adm-kpi-label">Tổng lời chúc</span>
                      <span className="adm-kpi-icon">
                        <IconMessage />
                      </span>
                    </div>
                    <strong className="adm-kpi-value adm-tabular">{stats.total}</strong>
                    <span className="adm-kpi-meta">100 lời chúc gần nhất</span>
                  </button>

                  <button
                    type="button"
                    className="adm-kpi-card adm-kpi-card--interactive"
                    onClick={() => openWishesWithFilter('approved')}
                  >
                    <div className="adm-kpi-top">
                      <span className="adm-kpi-label">Đã duyệt</span>
                      <span className="adm-kpi-icon adm-kpi-icon--success">
                        <IconCheck />
                      </span>
                    </div>
                    <strong className="adm-kpi-value adm-tabular">{stats.approved}</strong>
                    <span className="adm-kpi-meta adm-tabular">Tỉ lệ duyệt {stats.approvalRate}%</span>
                  </button>

                  <button
                    type="button"
                    className="adm-kpi-card adm-kpi-card--interactive"
                    onClick={() => openWishesWithFilter('pending')}
                  >
                    <div className="adm-kpi-top">
                      <span className="adm-kpi-label">Chờ kiểm duyệt</span>
                      <span className="adm-kpi-icon adm-kpi-icon--warn">
                        <IconClock />
                      </span>
                    </div>
                    <strong className="adm-kpi-value adm-tabular">{stats.pending}</strong>
                    <span className="adm-kpi-meta">
                      {stats.pending > 0 ? 'Cần xem xét thủ công' : 'Không có mục tồn đọng'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="adm-kpi-card adm-kpi-card--interactive"
                    onClick={() => openWishesWithFilter('rejected')}
                  >
                    <div className="adm-kpi-top">
                      <span className="adm-kpi-label">Đã từ chối</span>
                      <span className="adm-kpi-icon adm-kpi-icon--danger">
                        <IconX />
                      </span>
                    </div>
                    <strong className="adm-kpi-value adm-tabular">{stats.rejected}</strong>
                    <span className="adm-kpi-meta">Ẩn khỏi trang công khai</span>
                  </button>
                </section>

                <section className="adm-panel" aria-label="Phân bổ trạng thái">
                  <div className="adm-panel__header">
                    <div>
                      <h2>Phân bổ kiểm duyệt</h2>
                      <p className="adm-panel__sub">Tỉ lệ trạng thái hiện tại của các lời chúc trong sổ lưu bút</p>
                    </div>
                  </div>
                  <div className="adm-panel__body">
                    <div className="adm-progress-track" role="img" aria-label={`Đã duyệt ${stats.approved}, Chờ duyệt ${stats.pending}, Từ chối ${stats.rejected}`}>
                      {stats.total > 0 && (
                        <>
                          <div
                            className="adm-progress-seg--approved"
                            style={{ width: `${(stats.approved / stats.total) * 100}%` }}
                          />
                          <div
                            className="adm-progress-seg--pending"
                            style={{ width: `${(stats.pending / stats.total) * 100}%` }}
                          />
                          <div
                            className="adm-progress-seg--rejected"
                            style={{ width: `${(stats.rejected / stats.total) * 100}%` }}
                          />
                        </>
                      )}
                    </div>
                    <div className="adm-legend">
                      <span className="adm-legend__item adm-tabular">
                        <span className="adm-dot adm-dot--approved" />
                        Đã duyệt ({stats.approved})
                      </span>
                      <span className="adm-legend__item adm-tabular">
                        <span className="adm-dot adm-dot--pending" />
                        Chờ duyệt ({stats.pending})
                      </span>
                      <span className="adm-legend__item adm-tabular">
                        <span className="adm-dot adm-dot--rejected" />
                        Từ chối ({stats.rejected})
                      </span>
                    </div>
                  </div>
                </section>

                <section className="adm-panel" aria-label="Hàng đợi cần chú ý">
                  <div className="adm-panel__header">
                    <div>
                      <h2>Lời chúc cần chú ý &amp; gần đây</h2>
                      <p className="adm-panel__sub">Ưu tiên hiển thị các lời chúc đang chờ duyệt</p>
                    </div>
                    <button
                      type="button"
                      className="adm-btn adm-btn--secondary"
                      onClick={() => openWishesWithFilter('all')}
                    >
                      Xem tất cả ({stats.total})
                    </button>
                  </div>
                  <div className="adm-panel__body">
                    {recentQueue.length === 0 ? (
                      <div className="adm-empty">
                        <IconMessage />
                        <h3>Chưa có lời chúc nào</h3>
                        <p>Khi khách mời gửi lời chúc từ trang thiệp cưới, nội dung sẽ xuất hiện tại đây.</p>
                      </div>
                    ) : (
                      <div className="adm-wishes-list">
                        {recentQueue.map(renderWishCard)}
                      </div>
                    )}
                  </div>
                </section>
              </>
            )}

            {/* ---------- WISHES MANAGEMENT SECTION ---------- */}
            {activeNav === 'wishes' && (
              <>
                <div className="adm-toolbar">
                  <div className="adm-tabs" role="group" aria-label="Lọc theo trạng thái">
                    {(
                      [
                        { key: 'all', label: 'Tất cả', count: stats.total },
                        { key: 'pending', label: 'Chờ duyệt', count: stats.pending },
                        { key: 'approved', label: 'Đã duyệt', count: stats.approved },
                        { key: 'rejected', label: 'Từ chối', count: stats.rejected },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        className="adm-tab"
                        aria-pressed={statusFilter === tab.key}
                        onClick={() => setStatusFilter(tab.key)}
                      >
                        {tab.label}
                        <span className="adm-tab__count adm-tabular">{tab.count}</span>
                      </button>
                    ))}
                  </div>

                  <div className="adm-toolbar__controls">
                    <div className="adm-search">
                      <span className="adm-search__icon">
                        <IconSearch />
                      </span>
                      <input
                        type="search"
                        className="adm-input"
                        placeholder="Tìm tên, nội dung, lý do AI..."
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        aria-label="Tìm kiếm lời chúc"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className="adm-search__clear"
                          onClick={() => setSearchQuery('')}
                          aria-label="Xoá từ khoá tìm kiếm"
                        >
                          <IconX />
                        </button>
                      )}
                    </div>

                    <select
                      className="adm-select"
                      value={sortOrder}
                      onChange={(event) => setSortOrder(event.target.value as SortOrder)}
                      aria-label="Sắp xếp lời chúc"
                    >
                      <option value="newest">Mới nhất trước</option>
                      <option value="oldest">Cũ nhất trước</option>
                    </select>
                  </div>
                </div>

                {filteredWishes.length === 0 ? (
                  <div className="adm-empty">
                    <IconSearch />
                    <h3>Không tìm thấy lời chúc phù hợp</h3>
                    <p>Thử thay đổi bộ lọc trạng thái hoặc từ khoá tìm kiếm hiện tại.</p>
                    {(statusFilter !== 'all' || searchQuery) && (
                      <button
                        type="button"
                        className="adm-btn adm-btn--secondary"
                        onClick={() => {
                          setStatusFilter('all');
                          setSearchQuery('');
                        }}
                      >
                        Xoá bộ lọc
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="adm-wishes-list">
                    {filteredWishes.map(renderWishCard)}
                  </div>
                )}
              </>
            )}

            {/* ---------- GAME WISHES SECTION ---------- */}
            {activeNav === 'game' && (
              <div className="adm-settings-grid">
                <form className="adm-panel" onSubmit={saveGameWishes}>
                  <div className="adm-panel__header">
                    <div>
                      <h2>Câu chúc hiển thị trong Game</h2>
                      <p className="adm-panel__sub">
                        Các câu chúc này sẽ bay lên khi khách mời hứng được thiệp cưới ở mục Mini-game
                      </p>
                    </div>
                    <span className="adm-badge adm-tabular">
                      {gameWishes.length}/{GAME_WISH_MAX_COUNT} câu
                    </span>
                  </div>

                  <div className="adm-panel__body">
                    <div className="adm-game-add">
                      <input
                        type="text"
                        className="adm-input"
                        value={newGameWish}
                        maxLength={GAME_WISH_MAX_LENGTH}
                        placeholder="Nhập câu chúc mới (tối đa 200 ký tự)..."
                        aria-label="Nhập câu chúc mới cho game"
                        onChange={(event) => setNewGameWish(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            addGameWish();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn--secondary"
                        onClick={addGameWish}
                        disabled={!newGameWish.trim() || gameWishes.length >= GAME_WISH_MAX_COUNT}
                      >
                        <IconPlus />
                        Thêm câu chúc
                      </button>
                    </div>

                    <div className="adm-game-list" aria-label="Danh sách câu chúc game">
                      {gameWishes.map((wish, index) => (
                        <div className="adm-game-row" key={index}>
                          <span className="adm-game-index adm-tabular">#{index + 1}</span>
                          <input
                            type="text"
                            className="adm-input"
                            value={wish}
                            maxLength={GAME_WISH_MAX_LENGTH}
                            aria-label={`Câu chúc số ${index + 1}`}
                            onChange={(event) => updateGameWish(index, event.target.value)}
                            required
                          />
                          <div className="adm-game-row__actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              disabled={index === 0}
                              onClick={() => moveGameWish(index, -1)}
                              aria-label={`Di chuyển câu chúc ${index + 1} lên`}
                              title="Di chuyển lên"
                            >
                              <IconArrowUp />
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn"
                              disabled={index === gameWishes.length - 1}
                              onClick={() => moveGameWish(index, 1)}
                              aria-label={`Di chuyển câu chúc ${index + 1} xuống`}
                              title="Di chuyển xuống"
                            >
                              <IconArrowDown />
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn--danger"
                              disabled={gameWishes.length <= 1}
                              onClick={() => removeGameWish(index)}
                              aria-label={`Xoá câu chúc ${index + 1}`}
                              title="Xoá câu chúc"
                            >
                              <IconTrash />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="adm-game-footer">
                      <button
                        type="button"
                        className="adm-btn adm-btn--ghost"
                        onClick={() => {
                          setGameWishes(DEFAULT_GAME_WISHES);
                          setBanner(null);
                        }}
                      >
                        Khôi phục mặc định
                      </button>
                      <button
                        type="submit"
                        className="adm-btn adm-btn--primary"
                        disabled={savingGameWishes}
                      >
                        {savingGameWishes ? 'Đang lưu...' : 'Lưu danh sách câu chúc'}
                      </button>
                    </div>
                  </div>
                </form>

                <aside className="adm-panel">
                  <div className="adm-panel__header">
                    <div>
                      <h2>Lưu ý hiển thị</h2>
                    </div>
                  </div>
                  <div className="adm-panel__body adm-tips">
                    <ul>
                      <li>
                        Mỗi màn chơi có 5 tấm thiệp rơi xuống, hệ thống sẽ lấy lần lượt theo thứ tự từ danh sách này.
                      </li>
                      <li>
                        Nên giữ mỗi câu chúc ngắn gọn (dưới {GAME_WISH_MAX_LENGTH} ký tự) để chữ hiển thị sắc nét trên tấm banner bay lên trong canvas game.
                      </li>
                      <li>
                        Bấm <strong>Lưu danh sách câu chúc</strong> để áp dụng ngay lên trang thiệp cưới.
                      </li>
                    </ul>
                  </div>
                </aside>
              </div>
            )}

            {/* ---------- AI SETTINGS SECTION ---------- */}
            {activeNav === 'settings' && (!promptUnlocked ? (
              <div className="adm-panel adm-settings-lock">
                <div className="adm-panel__header">
                  <div>
                    <h2>Cài đặt prompt AI đang khoá</h2>
                    <p className="adm-panel__sub">Nhập passkey để chỉnh tiêu chí kiểm duyệt tự động.</p>
                  </div>
                </div>
                <form className="adm-panel__body adm-settings-lock__form" onSubmit={(event) => {
                  event.preventDefault();
                  if (promptPasskey === 'admin') {
                    setPromptUnlocked(true);
                    setPromptPasskey('');
                    setPromptError('');
                  } else {
                    setPromptError('Passkey không đúng.');
                  }
                }}>
                  <label htmlFor="prompt-passkey">Passkey</label>
                  <input id="prompt-passkey" className="adm-input" type="password" value={promptPasskey} onChange={(event) => setPromptPasskey(event.target.value)} placeholder="Nhập passkey" autoComplete="off" required />
                  {promptError && <div className="adm-alert adm-alert--error" role="alert">{promptError}</div>}
                  <button type="submit" className="adm-btn adm-btn--primary">Mở cài đặt prompt</button>
                </form>
              </div>
            ) : (
              <div className="adm-settings-grid">
                <form className="adm-panel" onSubmit={saveSettings}>
                  <div className="adm-panel__header">
                    <div>
                      <h2>Cấu hình Prompt kiểm duyệt AI</h2>
                      <p className="adm-panel__sub">
                        Tuỳ chỉnh tiêu chí đánh giá tự động cho tên khách mời và nội dung lời chúc
                      </p>
                    </div>
                  </div>
                  <div className="adm-panel__body" style={{ display: 'grid', gap: 18 }}>
                    <div className="adm-field" style={{ marginBottom: 0 }}>
                      <div className="adm-field-head">
                        <label htmlFor="name-prompt">Prompt kiểm duyệt tên</label>
                        <span
                          className={`adm-char-count adm-tabular${
                            settings.namePrompt.length > NAME_PROMPT_MAX ? ' adm-char-count--warn' : ''
                          }`}
                        >
                          {settings.namePrompt.length}/{NAME_PROMPT_MAX}
                        </span>
                      </div>
                      <textarea
                        id="name-prompt"
                        className="adm-textarea"
                        value={settings.namePrompt}
                        onChange={(event) => setSettings({ ...settings, namePrompt: event.target.value })}
                        rows={4}
                        maxLength={NAME_PROMPT_MAX}
                        required
                      />
                    </div>

                    <div className="adm-field" style={{ marginBottom: 0 }}>
                      <div className="adm-field-head">
                        <label htmlFor="message-prompt">Prompt kiểm duyệt nội dung</label>
                        <span
                          className={`adm-char-count adm-tabular${
                            settings.messagePrompt.length > MESSAGE_PROMPT_MAX ? ' adm-char-count--warn' : ''
                          }`}
                        >
                          {settings.messagePrompt.length}/{MESSAGE_PROMPT_MAX}
                        </span>
                      </div>
                      <textarea
                        id="message-prompt"
                        className="adm-textarea"
                        value={settings.messagePrompt}
                        onChange={(event) => setSettings({ ...settings, messagePrompt: event.target.value })}
                        rows={6}
                        maxLength={MESSAGE_PROMPT_MAX}
                        required
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="submit"
                        className="adm-btn adm-btn--primary"
                        disabled={savingSettings}
                      >
                        {savingSettings ? 'Đang lưu...' : 'Lưu cài đặt AI'}
                      </button>
                    </div>
                  </div>
                </form>

                <aside className="adm-panel">
                  <div className="adm-panel__header">
                    <div>
                      <h2>Hướng dẫn cấu hình</h2>
                    </div>
                  </div>
                  <div className="adm-panel__body adm-tips">
                    <ul>
                      <li>
                        <strong>Kiểm duyệt tên:</strong> Giới hạn tối đa {NAME_PROMPT_MAX} ký tự. Nên nêu rõ quy tắc xử lý tên giả, ký tự spam hoặc từ ngữ phản cảm.
                      </li>
                      <li>
                        <strong>Kiểm duyệt nội dung:</strong> Giới hạn tối đa {MESSAGE_PROMPT_MAX} ký tự. Dùng để phát hiện quảng cáo, liên kết lạ hoặc nội dung không phù hợp.
                      </li>
                      <li>
                        Thay đổi có hiệu lực ngay lập tức cho các lời chúc mới gửi từ trang chủ.
                      </li>
                    </ul>
                  </div>
                </aside>
              </div>
            ))}
          </main>
        </div>
      </div>

      {/* ---------- Delete Confirmation Modal ---------- */}
      {wishToDelete && (
        <div
          className="adm-modal-backdrop"
          role="presentation"
          onClick={() => {
            if (!deleting) setWishToDelete(null);
          }}
        >
          <div
            className="adm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-modal-title">Xoá lời chúc vĩnh viễn?</h2>
            <p>
              Thao tác này sẽ xoá lời chúc của <strong>{wishToDelete.name}</strong> khỏi cơ sở dữ liệu và không thể hoàn tác.
            </p>
            <blockquote className="adm-modal__quote">
              {wishToDelete.message}
            </blockquote>
            <div className="adm-modal__actions">
              <button
                type="button"
                className="adm-btn adm-btn--secondary"
                disabled={deleting}
                onClick={() => setWishToDelete(null)}
              >
                Huỷ bỏ
              </button>
              <button
                type="button"
                className="adm-btn adm-btn--danger-solid"
                disabled={deleting}
                onClick={() => void confirmDeleteWish()}
              >
                {deleting ? 'Đang xoá...' : 'Xác nhận xoá'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
