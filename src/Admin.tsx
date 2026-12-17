import { useEffect, useState, type FormEvent } from 'react';

type Wish = { id: string; name: string; message: string; status: string; aiStatus: string; aiReason: string; createdAt: string };
type Settings = { namePrompt: string; messagePrompt: string };

export default function Admin() {
  const [password, setPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [message, setMessage] = useState('');
  const [settings, setSettings] = useState<Settings>({ namePrompt: '', messagePrompt: '' });

  async function load() {
    const response = await fetch('/api/admin/wishes');
    if (response.ok) { const data = await response.json(); setLoggedIn(true); setWishes(data.wishes); if (data.settings) setSettings(data.settings); }
  }
  useEffect(() => { void load(); }, []);

  async function login(event: FormEvent) {
    event.preventDefault(); setMessage('');
    const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message || 'Đăng nhập thất bại.'); return; }
    setPassword(''); setLoggedIn(true); await load();
  }
  async function moderate(id: string, status: 'approved' | 'rejected') {
    await fetch('/api/admin/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
    await load();
  }
  async function removeWish(id: string) {
    if (!window.confirm('Xoá lời chúc này khỏi sổ? Thao tác không thể hoàn tác.')) return;
    await fetch('/api/admin/wishes', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    await load();
  }
  async function saveSettings(event: FormEvent) {
    event.preventDefault(); setMessage('');
    const response = await fetch('/api/admin/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save-settings', ...settings }) });
    const data = await response.json(); setMessage(response.ok ? 'Đã lưu cài đặt AI.' : (data.message || 'Không lưu được cài đặt.'));
  }

  if (!loggedIn) return <main className="admin-page"><form className="admin-login" onSubmit={login}><p className="section-mark">K&D / ADMIN</p><h1>Kiểm duyệt lời chúc</h1><label htmlFor="admin-password">Mật khẩu</label><input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoFocus /><button type="submit">Đăng nhập</button>{message && <p role="alert">{message}</p>}</form></main>;
  return <main className="admin-page"><div className="admin-header"><div><p className="section-mark">K&D / ADMIN</p><h1>Kiểm duyệt lời chúc</h1></div><button type="button" onClick={() => { document.cookie = 'khoa_duy_admin=; Max-Age=0; Path=/'; setLoggedIn(false); }}>Đăng xuất</button></div><form className="admin-settings" onSubmit={saveSettings}><h2>Cài đặt prompt AI</h2><label htmlFor="name-prompt">Prompt kiểm duyệt tên</label><textarea id="name-prompt" value={settings.namePrompt} onChange={(event) => setSettings({ ...settings, namePrompt: event.target.value })} rows={3} required /><label htmlFor="message-prompt">Prompt kiểm duyệt nội dung</label><textarea id="message-prompt" value={settings.messagePrompt} onChange={(event) => setSettings({ ...settings, messagePrompt: event.target.value })} rows={4} required /><button type="submit">Lưu prompt</button>{message && <p role="status">{message}</p>}</form><div className="admin-list">{wishes.length === 0 ? <p>Chưa có lời chúc.</p> : wishes.map((wish) => <article className="admin-card" key={wish.id}><div><strong>{wish.name}</strong><small>{new Date(wish.createdAt).toLocaleString('vi-VN')}</small></div><p>{wish.message}</p><small>AI: {wish.aiStatus} — {wish.aiReason || 'Không có ghi chú'}</small><div className="admin-actions"><button type="button" onClick={() => moderate(wish.id, 'approved')}>Duyệt</button><button type="button" onClick={() => moderate(wish.id, 'rejected')}>Từ chối</button><button type="button" className="admin-delete" onClick={() => removeWish(wish.id)}>Xoá</button></div></article>)}</div></main>;
}
