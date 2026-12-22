import {DatabaseSync} from 'node:sqlite';
const db = new DatabaseSync(new URL('./server/data.db', import.meta.url), {readOnly:true});
console.table(db.prepare(`
 SELECT r.id, r.name, r.status, r.deactivated_at, count(b.id) AS total,
 count(b.cancelled_at) AS cancelled,
 sum(CASE WHEN b.cancelled_at IS NULL AND datetime(b.date || ' ' || b.start_time) > datetime('now','+7 hours') THEN 1 ELSE 0 END) AS upcoming
 FROM rooms r LEFT JOIN bookings b ON r.id=b.room_id GROUP BY r.id
`).all());
console.table(db.prepare('SELECT count(*) AS total, count(cancelled_at) AS cancelled FROM bookings').all());
db.close();
