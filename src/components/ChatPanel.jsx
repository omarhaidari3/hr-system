import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from './toastContext';
import { t } from '../i18n';

const MAX_IMAGE_MB = 5;

// One conversation between HR and one employee.
// side = 'HR' when used by management, 'EMPLOYEE' when used by the employee.
// Give it key={employeeId} so it resets when switching conversations.
export default function ChatPanel({ employeeId, side, senderName, header, emptyText = t("No messages yet.") }) {
  const showToast = useToast();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const endRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('chat_messages')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) showToast(error.message, 'error');
        else setMessages(data || []);
      });

    const channel = supabase
      .channel(`chat-${side}-${employeeId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages', filter: `employee_id=eq.${employeeId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages((prev) => (prev.some((m) => m.id === payload.new.id) ? prev : [...prev, payload.new]));
            if (payload.new.sender !== side) {
              showToast(`New message from ${payload.new.sender_name || 'chat'}`, 'info');
            }
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) => prev.map((m) => (m.id === payload.new.id ? payload.new : m)));
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [employeeId, side, showToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const insertMessage = async (fields) => {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert([{ employee_id: employeeId, sender: side, sender_name: senderName, is_deleted: false, is_edited: false, ...fields }])
      .select()
      .single();
    if (error) throw error;
    setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    try {
      await insertMessage({ text, photo_url: null });
    } catch (err) {
      setInput(text);
      showToast(err.message, 'error');
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return showToast(t("Only images can be attached."), 'error');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return showToast(t("Images must be under {v0} MB.", { v0: MAX_IMAGE_MB }), 'error');

    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${side === 'HR' ? 'mgmt' : 'emp'}_${employeeId}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('chat-attachments').upload(path, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('chat-attachments').getPublicUrl(path);
      await insertMessage({ text: null, photo_url: data.publicUrl });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden min-h-0">
      {header && <div className="p-4 border-b border-cream-300 bg-cream-50">{header}</div>}

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <p className="text-center text-xs text-ink-400 py-10">{emptyText}</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender === side;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-xs sm:max-w-md p-3.5 rounded-2xl text-xs space-y-1.5 shadow-sm ${
                    m.is_deleted
                      ? 'bg-cream-100 text-ink-400 italic border border-cream-300'
                      : mine
                        ? 'bg-brand-600 text-white rounded-se-none'
                        : 'bg-cream-100 text-ink-800 rounded-ss-none border border-cream-300'
                  }`}
                >
                  {m.is_deleted ? (
                    <p>{t("This message was deleted.")}</p>
                  ) : (
                    <>
                      {m.text && <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>}
                      {m.photo_url && (
                        <a href={m.photo_url} target="_blank" rel="noreferrer" className="block">
                          <img src={m.photo_url} alt={t("Attachment")} className="rounded-xl max-h-52 w-auto object-cover" />
                        </a>
                      )}
                    </>
                  )}
                </div>
                <span className="text-[9px] text-ink-400 mt-1 px-1">
                  {!mine && m.sender_name ? `${m.sender_name} • ` : ''}
                  {new Date(m.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  {m.is_edited && !m.is_deleted ? t(" • edited") : ''}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 bg-cream-50 border-t border-cream-300 flex items-center gap-2">
        <input type="file" accept="image/*" ref={fileRef} onChange={handleUpload} className="hidden" />
        <button
          type="button"
          title={t("Attach image")}
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="p-2.5 bg-white border border-cream-300 text-ink-600 rounded-xl hover:bg-cream-100 cursor-pointer"
        >
          <ImageIcon className={`w-4 h-4 ${uploading ? 'animate-pulse text-brand-600' : ''}`} />
        </button>
        <input
          type="text"
          aria-label={t("Message")}
          placeholder={uploading ? t("Uploading...") : t("Type a message...")}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-white border border-cream-300 rounded-xl px-4 py-2.5 text-xs text-ink-800 outline-none focus:border-brand-400"
        />
        <button type="submit" title={t("Send")} className="p-2.5 bg-brand-600 hover:bg-brand-700 rounded-xl text-white cursor-pointer">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
