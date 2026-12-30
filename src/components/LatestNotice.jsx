import { useState } from 'react';
import { useInbox } from '../lib/inbox.js';
import { typeName } from '../lib/notifTypes.js';

export default function LatestNotice({ onOpen }) {
  const { items, unread } = useInbox();
  const [hidden, setHidden] = useState(false);
  const last = items.find((x) => !x.read);
  if (!last || hidden) return null;
  return (
    <section className="nbx-card unread">
      <small>آخر إشعار · {typeName(last.type)}{unread > 1 && ` · +${unread - 1} أخرى`}</small>
      <h3>{last.title}</h3>
      <p>{last.body}</p>
      <div className="nbx-row">
        <button className="primary" onClick={onOpen}>عرض الكل</button>
        <button className="ghost" onClick={() => setHidden(true)}>إخفاء</button>
      </div>
    </section>
  );
}
