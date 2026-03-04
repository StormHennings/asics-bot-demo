import React, { useState, useRef, useEffect } from 'react';
import './Chatbot.css';

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, sender: 'bot', text: 'Hi! I\'m the ASICS assistant. How can I help?' }
  ]);
  const [value, setValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesRef = useRef(null);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, open]);

  function toggleOpen() {
    setOpen(v => !v);
  }

  function sendMessage() {
    (async () => {
      const text = value.trim();
      if (!text) return;
      const userMsg = { id: Date.now(), sender: 'user', text };
      setMessages(m => [...m, userMsg]);
      setValue('');
      setIsTyping(true);

      try {
        const payload = {
          model: 'llama3.2:3b',
          stream: false,
          options: { temperature: 0.2, num_predict: 150 },
          messages: [
            { role: 'system', content: '' },
            { role: 'user', content: text }
          ]
        };

        const resp = await fetch('https://ollama.apps.xivaas.com/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!resp.ok) {
          const errBody = await resp.json().catch(() => ({}));
          const botMsg = { id: Date.now() + 1, sender: 'bot', text: `Error: ${errBody?.error || resp.statusText}` };
          setMessages(m => [...m, botMsg]);
          setIsTyping(false);
          return;
        }

        const data = await resp.json();
        const botText = data?.message?.content || 'Sorry, no response from the model.';
        const botMsg = { id: Date.now() + 1, sender: 'bot', text: botText };
        setMessages(m => [...m, botMsg]);
        setIsTyping(false);
      } catch (err) {
        const botMsg = { id: Date.now() + 1, sender: 'bot', text: `Network error: ${err.message || err}` };
        setMessages(m => [...m, botMsg]);
        setIsTyping(false);
      }
    })();
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') sendMessage();
  }

  return (
    <div className="chatbot-root">
      {!open && <button
        className="chatbot-button"
        aria-label={open ? 'Close chat' : 'Open chat'}
        onClick={toggleOpen}
      >
        {open ? '' : '💬'}
      </button>}

      {open && (
        <div className="chatbot-window" role="dialog" aria-label="Chatbot window">
          <div className="chatbot-header">
            <strong>ASICS Assistant</strong>
            <button className="chatbot-close" onClick={toggleOpen}>✕</button>
          </div>
          <div className="chatbot-messages" ref={messagesRef}>
            {messages.map(m => (
              <div key={m.id} className={`chatbot-message ${m.sender}`}>
                {m.text}
              </div>
            ))}
            
          </div>
          <div className="chatbot-input-area">
            <input
              className="chatbot-input"
              placeholder="Type a message..."
              value={value}
              onChange={e => setValue(e.target.value)}
              onKeyDown={onKeyDown}
            />
            <button
              className={`chatbot-send ${isTyping ? 'loading' : ''}`}
              onClick={sendMessage}
              disabled={isTyping}
            >
              <span className="chatbot-send-label">Send</span>
              {isTyping && <span className="chatbot-spinner" aria-hidden="true" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
