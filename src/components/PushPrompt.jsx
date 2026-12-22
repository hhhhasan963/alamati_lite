import Sheet from './Sheet.jsx';

// شرح سبب الإشعارات قبل طلب إذن النظام
export default function PushPrompt({ open, onEnable, onLater }) {
  return (
    <Sheet open={open} onClose={onLater} title="تفعيل إشعارات العلامات؟">
      <p className="sheet-msg">نخبرك فور نزول علامة جديدة أو تعديل علامة، حتى لو كان التطبيق مغلقاً. يمكنك إيقافها أو إخفاء العلامة من نص الإشعار في أي وقت من الإعدادات.</p>
      <div className="sheet-actions">
        <button className="primary" onClick={onEnable}>تفعيل الإشعارات</button>
        <button className="ghost" onClick={onLater}>ليس الآن</button>
      </div>
    </Sheet>
  );
}
