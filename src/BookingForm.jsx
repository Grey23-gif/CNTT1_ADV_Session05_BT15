import {useEffect, useState} from 'react';

const empty = {roomId: '', owner: 'Nam', title: '', date: '2026-12-16', startTime: '09:00', endTime: '10:00'};

export default function BookingForm({initialRoomId}) {
  const [rooms, setRooms] = useState(null);
  const [form, setForm] = useState({...empty, roomId: initialRoomId ? String(initialRoomId) : empty.roomId});
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/rooms').then((response) => {
      if (!response.ok) throw new Error();
      return response.json();
    }).then((data) => {
      const active = data.filter((room) => room.status === 'active');
      setRooms(active);
      setForm((prev) => active.some((room) => String(room.id) === prev.roomId)
        ? prev : {...prev, roomId: String(active[0]?.id ?? '')});
    }).catch(() => setMessage('Không tải được danh sách phòng'));
  }, []);

  if (!rooms) return <p>{message || 'Đang tải danh sách phòng...'}</p>;
  if (!rooms.length) return <p>Không còn phòng đang hoạt động.</p>;

  const field = (name) => ({value: form[name], onChange: (event) => setForm({...form, [name]: event.target.value})});

  const submit = async (event) => {
    event.preventDefault();
    const response = await fetch('/api/bookings', {method: 'POST', body: JSON.stringify(form)});
    const result = await response.json();
    setMessage(response.ok ? 'Đã đặt phòng' : result.error);
  };

  return (
    <form onSubmit={submit}>
      <label>Phòng <select {...field('roomId')}>{rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
      <label>Nội dung <input {...field('title')} /></label>
      <label>Ngày <input type="date" {...field('date')} /></label>
      <label>Từ <input type="time" {...field('startTime')} /></label>
      <label>Đến <input type="time" {...field('endTime')} /></label>
      <button>Đặt phòng</button>
      <p>{message}</p>
    </form>
  );
}
