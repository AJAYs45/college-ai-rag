import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import api from '../api/client';

export default function Chat() {
  const [messages, setMessages] = useState([{ id: 1, role: 'ai', text: "Hello! I am your AI assistant. Ask me about your syllabus, notes, or uploaded documents." }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // नवीन मेसेज आल्यावर ऑटोमॅटिक खाली स्क्रोल करण्यासाठी
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(p => [...p, { id: Date.now(), role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      // तुझ्या FastAPI च्या /chat एंडपॉइंटला रिक्वेस्ट
      const res = await api.post('/chat', {
        query: userMsg,
        session_id: "frontend-session-01",
        department: "Computer Science Engineering", 
        subject: "General",
        document_type: "notice",
        language: "auto"
      });
      
      setMessages(p => [...p, { id: Date.now(), role: 'ai', text: res.data.answer }]);
    } catch (err) {
      setMessages(p => [...p, { id: Date.now(), role: 'ai', text: "Error connecting to backend. Please check if your FastAPI server is running." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] bg-slate-900/50 rounded-3xl border border-white/10 overflow-hidden shadow-2xl backdrop-blur-sm">
      {/* Header */}
      <div className="p-5 border-b border-white/10 bg-white/5 flex items-center gap-3">
        <Sparkles className="text-yellow-400" size={24} />
        <div>
           <h2 className="text-lg font-semibold text-white">RAG Knowledge Base</h2>
           <p className="text-xs text-slate-400">Ask questions based on your college documents</p>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-[80%] gap-3 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-indigo-500 text-white' : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'}`}>
                {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`px-5 py-3 rounded-2xl text-sm leading-relaxed shadow-lg ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white/10 text-slate-200 border border-white/10 rounded-tl-none'}`}>
                {m.text}
              </div>
            </div>
          </motion.div>
        ))}
        
        {/* Typing Indicator */}
        {loading && (
          <div className="flex justify-start gap-3">
             <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/30"><Bot size={16} /></div>
             <div className="px-5 py-4 rounded-2xl bg-white/10 border border-white/10 flex gap-2 rounded-tl-none items-center">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-100"></span>
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-200"></span>
             </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white/5 border-t border-white/10">
        <form onSubmit={handleSend} className="relative flex items-center">
          <input 
            type="text" value={input} onChange={e => setInput(e.target.value)} disabled={loading}
            placeholder="Ask about syllabus, notices, exams..." 
            className="w-full bg-slate-900/80 border border-white/10 text-white rounded-full pl-6 pr-14 py-4 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
          <button type="submit" disabled={!input.trim() || loading} className="absolute right-2 p-3 bg-indigo-600 hover:bg-indigo-500 rounded-full transition-colors disabled:opacity-50 text-white flex items-center justify-center">
            <Send size={18} className={loading ? "animate-pulse" : ""} />
          </button>
        </form>
      </div>
    </div>
  );
}