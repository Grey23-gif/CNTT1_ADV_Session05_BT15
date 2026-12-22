import {useEffect, useRef, useState} from 'react';
import formatDate from './formatDate.js';

function RoomDialog({room, history, onClose, onUpdated}) {
  const dialog = useRef(null);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dialog.current.showModal();
    if (!history) return;
    const controller = new AbortController();
    fetch(`/api/rooms/${room.id}/history`, {signal: controller.signal})
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setRows)
      .catch(() => {
        if (!controller.signal.aborted) setError('Không tải được lịch sử đặt phòng');
      });
    return () => controller.abort();
  }, [history, room.id]);

  async function deactivate() {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/rooms/${room.id}/deactivate`, {method: 'PATCH'});
      const result = await response.json();
      if (!response.ok) {
        setError(result.error);
        return;
      }
      onUpdated(result);
      dialog.current.close();
    } catch {
      setError('Không thể ngừng sử dụng phòng. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="room-dialog" aria-labelledby="room-title"
      onClose={onClose} onCancel={(event) => saving && event.preventDefault()}>
      <h2 id="room-title">{history ? `Lịch sử đặt phòng · ${room.name}` : `Ngừng sử dụng ${room.name}?`}</h2>
      {!history && <p>Phòng sẽ không nhận lịch mới. Toàn bộ lịch sử đặt phòng, kể cả lịch đã hủy, vẫn được giữ lại.</p>}
      {history && !rows && !error && <p>Đang tải lịch sử...</p>}
      {rows?.length === 0 && <p>Phòng chưa có lịch đặt.</p>}
      {rows?.map((item) => (
        <article key={item.id} className="room-history">
          <strong>{item.title}</strong> · {item.owner}
          {item.cancelledAt && <strong className="error-text"> · Đã hủy</strong>}
          <div>{formatDate(item.date)} · {item.startTime} – {item.endTime}</div>
        </article>
      ))}
      {error && <p role="alert" className="error-text">{error}</p>}
      <div className="room-actions">
        <button className="btn-secondary" disabled={saving} onClick={() => dialog.current.close()}>
          {history ? 'Đóng' : 'Quay lại'}
        </button>
        {!history && <button className="btn-primary" disabled={saving} onClick={deactivate}>
          {saving ? 'Đang lưu...' : 'Ngừng sử dụng'}
        </button>}
      </div>
    </dialog>
  );
}

export default function Rooms({onBookRoom}) {
  const [rooms, setRooms] = useState([]);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/rooms')
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách phòng');
        return response.json();
      })
      .then((data) => {
        if (active) {
          setRooms(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p className="status-text">Đang tải danh sách phòng...</p>;
  }

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  if (rooms.length === 0) {
    return (
      <div className="empty-state">
        <p>Chưa có phòng họp nào.</p>
      </div>
    );
  }

  return (
    <section aria-label="Danh sách phòng họp">
      <p className="rooms-subtitle">Chọn phòng họp phù hợp và đặt lịch nhanh chóng</p>
      <div className="room-grid">
        {rooms.map((room) => (
          <article key={room.id} className="room-card">
            <div className="room-card-info">
              <h2 className="room-name">{room.name}</h2>
              <p className={room.status === 'active' ? 'status-text' : 'error-text'}>
                {room.status === 'active' ? 'Đang hoạt động' : 'Đã ngừng sử dụng'}
              </p>
              <p className="room-capacity">Sức chứa: {room.capacity} người</p>
            </div>
            <div className="room-actions">
              {room.status === 'active' && <>
                <button className="btn-primary room-book-btn" onClick={() => onBookRoom(room.id)}>Đặt phòng này</button>
                <button className="btn-secondary" onClick={() => setModal({room, history: false})}>Ngừng sử dụng</button>
              </>}
              <button className="btn-secondary" onClick={() => setModal({room, history: true})}>Lịch sử</button>
            </div>
          </article>
        ))}
      </div>
      {modal && <RoomDialog {...modal} onClose={() => setModal(null)}
        onUpdated={(updated) => setRooms((prev) => prev.map((r) => r.id === updated.id ? updated : r))} />}
    </section>
  );
}
