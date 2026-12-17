import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  BookOpen, Clock3, LogOut, Plus, Users, Trophy, Video, Copy,
  DoorOpen, ShieldCheck, Sparkles, X, Maximize2, Minimize2, Expand
} from 'lucide-react';
import './styles.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && anon ? createClient(url, anon) : null;
const JITSI_DOMAIN = 'meet.jit.si';

function formatTime(value) {
  const seconds = Math.max(0, Math.floor(value || 0));
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return h + ':' + m + ':' + s;
}

function makeCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function App() {
  const [authMode, setAuthMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [roomName, setRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [activeRoom, setActiveRoom] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myStats, setMyStats] = useState({ total_seconds: 0, sessions_count: 0 });
  const [activeStudy, setActiveStudy] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const callNode = useRef(null);
  const callFrameRef = useRef(null);
  const [callExpanded, setCallExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const jitsiApi = useRef(null);
  const activeStudyRef = useRef(null);

  const loadDashboard = useCallback(async (user) => {
    if (!supabase || !user) return;
    const [p, r, board, stats] = await Promise.all([
      supabase.from('profiles').select('id, display_name').eq('id', user.id).maybeSingle(),
      supabase.from('rooms').select('id, name, invite_code, jitsi_room, created_by, created_at').eq('is_active', true).order('created_at', { ascending: false }).limit(30),
      supabase.rpc('get_leaderboard', { limit_count: 10 }),
      supabase.rpc('get_my_study_stats')
    ]);
    if (p.data) setProfile(p.data);
    if (r.data) setRooms(r.data);
    if (board.data) setLeaderboard(board.data);
    if (stats.data && stats.data[0]) setMyStats(stats.data[0]);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) loadDashboard(data.session.user);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next?.user) {
        window.setTimeout(() => loadDashboard(next.user), 0);
      } else {
        setProfile(null);
        setRooms([]);
        setLeaderboard([]);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [loadDashboard]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await callFrameRef.current?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch {
      setError('Trình duyệt không cho phép mở toàn màn hình. Hãy thử lại.');
    }
  };

  useEffect(() => {
    if (!activeStudy?.started_at) return;
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - new Date(activeStudy.started_at).getTime()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeStudy]);

  // Backgrounding the browser tab must not be treated as leaving the call.
  useEffect(() => {
    const keepCallAlive = () => {
      if (document.visibilityState === 'visible' && jitsiApi.current) {
        try { jitsiApi.current.executeCommand('displayName', profile?.display_name || 'StudyHub member'); } catch {}
      }
    };
    document.addEventListener('visibilitychange', keepCallAlive);
    return () => document.removeEventListener('visibilitychange', keepCallAlive);
  }, [profile]);

  useEffect(() => {
    if (!supabase || !activeStudy?.id) return;
    const heartbeat = window.setInterval(() => {
      supabase.from('study_sessions').update({ last_seen_at: new Date().toISOString() }).eq('id', activeStudy.id);
    }, 25000);
    return () => window.clearInterval(heartbeat);
  }, [activeStudy]);

  useEffect(() => {
    activeStudyRef.current = activeStudy;
  }, [activeStudy]);

  const submitAuth = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!supabase) return setError('Chưa cấu hình Supabase. Hãy thêm URL và anon key vào biến môi trường.');
    if (password.length < 8) return setError('Mật khẩu cần có ít nhất 8 ký tự.');
    setBusy(true);
    try {
      if (authMode === 'signup') {
        if (!displayName.trim()) throw new Error('Hãy nhập tên hiển thị.');
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } }
        });
        if (authError) throw authError;
        if (data.session) setNotice('Tạo tài khoản thành công! Đang đăng nhập...');
        else setNotice('Tài khoản đã tạo. Hãy mở Gmail xác nhận email rồi đăng nhập nhé.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (e) {
      setError(e.message || 'Không thể xác thực tài khoản.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (jitsiApi.current) jitsiApi.current.executeCommand('hangup');
    if (supabase) await supabase.auth.signOut();
    setActiveRoom(null);
    setActiveStudy(null);
  };

  const createRoom = async (event) => {
    event.preventDefault();
    if (!supabase || !session?.user) return;
    if (!roomName.trim()) return setError('Hãy nhập tên phòng học.');
    setBusy(true);
    setError('');
    try {
      const idPart = crypto.randomUUID().replaceAll('-', '').slice(0, 16);
      const { data, error: roomError } = await supabase.from('rooms').insert({
        name: roomName.trim(),
        invite_code: makeCode(),
        jitsi_room: 'studyhub-' + idPart,
        created_by: session.user.id
      }).select('id, name, invite_code, created_by, jitsi_room').single();
      if (roomError) throw roomError;
      setRoomName('');
      await loadDashboard(session.user);
      setNotice('Đã tạo phòng học. Gửi mã mời cho các thành viên nhé!');
      enterRoom(data);
    } catch (e) {
      setError(e.message || 'Không tạo được phòng.');
    } finally {
      setBusy(false);
    }
  };

  const joinByCode = async (event) => {
    event.preventDefault();
    if (!supabase || !joinCode.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { data, error: roomError } = await supabase.from('rooms')
        .select('id, name, invite_code, created_by, jitsi_room')
        .eq('invite_code', joinCode.trim().toUpperCase())
        .eq('is_active', true).single();
      if (roomError) throw new Error('Không tìm thấy phòng với mã này.');
      enterRoom(data);
      setJoinCode('');
    } catch (e) {
      setError(e.message || 'Không thể tham gia phòng.');
    } finally {
      setBusy(false);
    }
  };

  const enterRoom = (room) => {
    setActiveRoom(room);
    setNotice('');
    setError('');
  };

  const startStudy = useCallback(async () => {
    if (!supabase || !activeRoom || !session?.user || activeStudyRef.current) return;
    const { data, error: insertError } = await supabase.from('study_sessions')
      .insert({ user_id: session.user.id, room_id: activeRoom.id, started_at: new Date().toISOString(), last_seen_at: new Date().toISOString() })
      .select('id, started_at').single();
    if (insertError) {
      setError('Cuộc gọi đã kết nối nhưng không lưu được giờ học: ' + insertError.message);
      return;
    }
    setActiveStudy(data);
    activeStudyRef.current = data;
  }, [activeRoom, session]);

  const stopStudy = useCallback(async () => {
    const current = activeStudyRef.current;
    if (!current || !supabase) return;
    const endedAt = new Date().toISOString();
    await supabase.from('study_sessions').update({ ended_at: endedAt, last_seen_at: endedAt }).eq('id', current.id);
    setActiveStudy(null);
    activeStudyRef.current = null;
    if (session?.user) loadDashboard(session.user);
  }, [session, loadDashboard]);

  useEffect(() => {
    if (!activeRoom || !session?.user || !callNode.current) return;
    let cancelled = false;
    const startJitsi = () => {
      if (cancelled || !window.JitsiMeetExternalAPI || !callNode.current) return;
      if (jitsiApi.current) jitsiApi.current.dispose();
      const api = new window.JitsiMeetExternalAPI(JITSI_DOMAIN, {
        roomName: activeRoom.jitsi_room,
        parentNode: callNode.current,
        width: '100%',
        height: '100%',
        userInfo: { displayName: profile?.display_name || 'StudyHub member' },
        configOverwrite: { prejoinPageEnabled: false, enableLobby: false, lobby: { enabled: false }, startWithAudioMuted: false, startWithVideoMuted: false },
        interfaceConfigOverwrite: { SHOW_JITSI_WATERMARK: false, SHOW_BRAND_WATERMARK: false, TOOLBAR_BUTTONS: ['microphone', 'camera', 'desktop', 'chat', 'raisehand', 'tileview', 'hangup'] }
      });
      jitsiApi.current = api;
      api.addEventListener('videoConferenceJoined', startStudy);
      api.addEventListener('videoConferenceLeft', stopStudy);
      api.addEventListener('readyToClose', stopStudy);
    };
    if (window.JitsiMeetExternalAPI) startJitsi();
    else {
      const script = document.createElement('script');
      script.src = 'https://' + JITSI_DOMAIN + '/external_api.js';
      script.async = true;
      script.onload = startJitsi;
      script.onerror = () => setError('Không tải được hệ thống cuộc gọi. Hãy kiểm tra kết nối mạng.');
      document.body.appendChild(script);
    }
    return () => {
      cancelled = true;
      // Dispose the embedded call only when the room/session lifecycle changes.
      // Do not end the study session merely because the page becomes backgrounded.
      if (jitsiApi.current) {
        jitsiApi.current.dispose();
        jitsiApi.current = null;
      }
    };
  }, [activeRoom, session, startStudy, stopStudy]);

  const leaveRoom = () => {
    if (jitsiApi.current) {
      jitsiApi.current.executeCommand('hangup');
      jitsiApi.current.dispose();
      jitsiApi.current = null;
    }
    stopStudy();
    setActiveRoom(null);
    setElapsed(0);
  };

  const copyCode = async (code) => {
    await navigator.clipboard.writeText(code);
    setNotice('Đã sao chép mã mời: ' + code);
  };

  if (!supabase) {
    return <main className="setup-screen"><div className="setup-card"><div className="brand-mark"><BookOpen /></div><p className="eyebrow">STUDYHUB SETUP</p><h1>Chào mừng đến với StudyHub</h1><p>Để website hoạt động, hãy tạo project Supabase, chạy tệp <b>supabase/schema.sql</b> và cấu hình hai biến môi trường.</p><div className="setup-code">VITE_SUPABASE_URL<br/>VITE_SUPABASE_ANON_KEY</div><p className="muted">Không dùng service_role key trong website.</p></div></main>;
  }

  if (!session) {
    return <main className="auth-screen">
      <section className="auth-aside"><div className="brand"><span className="brand-mark"><BookOpen /></span> StudyHub</div><div><p className="eyebrow">LEARN TOGETHER</p><h1>Mỗi giờ học<br/><span>đều đáng giá.</span></h1><p>Tìm bạn đồng hành, tập trung cùng nhau và xây dựng thói quen học tập mỗi ngày.</p></div><div className="aside-foot">Tập trung hôm nay · Tiến bộ ngày mai</div></section>
      <section className="auth-main"><form className="auth-card" onSubmit={submitAuth}>
        <div className="mobile-brand"><span className="brand-mark"><BookOpen /></span> StudyHub</div>
        <p className="eyebrow">{authMode === 'signup' ? 'BẮT ĐẦU HÀNH TRÌNH' : 'CHÀO MỪNG TRỞ LẠI'}</p>
        <h2>{authMode === 'signup' ? 'Tạo tài khoản' : 'Đăng nhập'}</h2>
        <p className="muted">Dùng Gmail để lưu thời gian học trên mọi thiết bị.</p>
        {authMode === 'signup' && <label>Tên hiển thị<input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Tên bạn muốn mọi người nhìn thấy" maxLength={32} required /></label>}
        <label>Gmail / Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@gmail.com" required /></label>
        <label>Mật khẩu<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Ít nhất 8 ký tự" minLength={8} required /></label>
        {error && <div className="alert error">{error}</div>}
        {notice && <div className="alert success">{notice}</div>}
        <button className="primary full" disabled={busy}>{busy ? 'Đang xử lý...' : authMode === 'signup' ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
        <p className="switch-auth">{authMode === 'signup' ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <button type="button" className="text-button" onClick={() => { setAuthMode(authMode === 'signup' ? 'login' : 'signup'); setError(''); setNotice(''); }}>{authMode === 'signup' ? 'Đăng nhập' : 'Đăng ký'}</button></p>
        <p className="privacy"><ShieldCheck size={14}/> Email của bạn không xuất hiện công khai trên bảng xếp hạng.</p>
      </form></section>
    </main>;
  }

  return <main className="app-shell">
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark"><BookOpen /></span> StudyHub</a><nav><a href="#rooms">Phòng học</a><a href="#ranking">Bảng xếp hạng</a></nav><div className="user-menu"><span className="avatar">{(profile?.display_name || 'S').slice(0,1).toUpperCase()}</span><span>{profile?.display_name || 'Thành viên'}</span><button className="icon-button" title="Đăng xuất" onClick={signOut}><LogOut size={17}/></button></div></header>
    <section className="welcome"><div><p className="eyebrow">KHÔNG GIAN HỌC TẬP CỦA BẠN</p><h1>Học tập trung. <span>Tiến bộ từng ngày.</span></h1><p>Vào phòng, kết nối cùng mọi người và để StudyHub ghi nhận thời gian học.</p></div><div className="welcome-icon"><Sparkles size={34}/></div></section>
    {error && <div className="alert error global-alert"><X size={16}/>{error}<button onClick={() => setError('')}><X size={15}/></button></div>}
    {notice && <div className="alert success global-alert">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
    {activeRoom ? <section className="call-layout">
      <div className="call-heading"><div><p className="eyebrow">PHÒNG ĐANG THAM GIA</p><h2>{activeRoom.name}</h2><p className="muted">Mã phòng: <b>{activeRoom.invite_code}</b></p></div><button className="secondary" onClick={leaveRoom}><DoorOpen size={17}/> Rời phòng</button></div>
      <div ref={callFrameRef} className={'call-frame' + (callExpanded ? ' call-frame-expanded' : '')}><div className="call-topline"><span><span className="live-dot"></span> Phòng gọi StudyHub</span><div className="call-actions"><span className="call-timer"><Clock3 size={16}/>{formatTime(elapsed)}</span><button className="call-view-button" type="button" onClick={() => setCallExpanded(v => !v)} title={callExpanded ? 'Thu nhỏ khung gọi' : 'Phóng to khung gọi'}>{callExpanded ? <Minimize2 size={16}/> : <Expand size={16}/>}<span>{callExpanded ? 'Thu nhỏ' : 'Phóng to'}</span></button><button className="call-view-button" type="button" onClick={toggleFullscreen} title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}>{isFullscreen ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}<span>{isFullscreen ? 'Thoát' : 'Toàn màn hình'}</span></button></div></div><div className="jitsi-container" ref={callNode}></div></div>
      <div className="timer-note"><Clock3 size={18}/><span>{activeStudy ? 'Đang ghi nhận thời gian học của bạn.' : 'Thời gian sẽ bắt đầu tự động khi bạn kết nối vào cuộc gọi.'}</span></div>
    </section> : <>
      <section className="stats-grid">
        <article className="stat-card"><span className="stat-icon purple"><Clock3/></span><p>Tổng thời gian học</p><strong>{formatTime(myStats.total_seconds)}</strong><small>Tích lũy từ các buổi học</small></article>
        <article className="stat-card"><span className="stat-icon blue"><BookOpen/></span><p>Số buổi học</p><strong>{myStats.sessions_count || 0}</strong><small>Những lần bạn đã tham gia</small></article>
        <article className="stat-card"><span className="stat-icon orange"><Trophy/></span><p>Chuỗi giờ học</p><strong>{Math.floor((myStats.total_seconds || 0) / 3600)}</strong><small>Mỗi 60 phút = 1 chuỗi giờ</small></article>
      </section>
      <section className="content-grid" id="rooms">
        <div className="panel"><div className="panel-heading"><div><p className="eyebrow">BẮT ĐẦU NGAY</p><h2>Phòng học</h2></div><span className="panel-icon"><Users/></span></div>
          <form className="inline-form" onSubmit={createRoom}><input value={roomName} onChange={e => setRoomName(e.target.value)} placeholder="Tên phòng học mới..." maxLength={48}/><button className="primary" disabled={busy}><Plus size={17}/> Tạo phòng</button></form>
          <form className="inline-form join-form" onSubmit={joinByCode}><input value={joinCode} onChange={e => setJoinCode(e.target.value)} placeholder="Nhập mã mời phòng..." maxLength={12}/><button className="secondary" disabled={busy}><DoorOpen size={17}/> Tham gia</button></form>
          <div className="room-list"><h3>Phòng đang mở <span>{rooms.length}</span></h3>{rooms.length === 0 ? <div className="empty-state"><Video size={26}/><p>Chưa có phòng học nào. Tạo phòng đầu tiên nhé!</p></div> : rooms.map(room => <article className="room-item" key={room.id}><div className="room-symbol"><Video size={19}/></div><div className="room-info"><b>{room.name}</b><small>Mã: {room.invite_code}</small></div><button className="icon-button" title="Sao chép mã" onClick={() => copyCode(room.invite_code)}><Copy size={16}/></button><button className="primary small" onClick={() => enterRoom(room)}>Vào phòng</button></article>)}</div>
        </div>
        <div className="panel ranking-panel" id="ranking"><div className="panel-heading"><div><p className="eyebrow">CÙNG NHAU CỐ GẮNG</p><h2>Bảng xếp hạng</h2></div><span className="panel-icon trophy"><Trophy/></span></div><div className="ranking-list">{leaderboard.length === 0 ? <div className="empty-state"><Trophy size={25}/><p>Chưa có dữ liệu xếp hạng.</p></div> : leaderboard.map((item, index) => <div className="rank-item" key={item.user_id}><span className={'rank-number rank-' + (index + 1)}>{index + 1}</span><span className="rank-avatar">{(item.display_name || '?').slice(0,1).toUpperCase()}</span><span className="rank-name">{item.display_name || 'Thành viên'}</span><b>{formatTime(item.total_seconds)}</b></div>)}</div><p className="ranking-foot">Xếp hạng theo tổng thời gian học đã ghi nhận.</p></div>
      </section>
    </>}
    <footer className="footer"><span>© 2026 StudyHub</span><span>Học cùng nhau · Tiến bộ cùng nhau</span></footer>
  </main>;
}
