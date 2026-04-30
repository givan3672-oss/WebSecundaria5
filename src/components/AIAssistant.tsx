import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, X, Send, Sparkles, Bot, 
  User, Loader2, ChevronDown, RefreshCcw
} from 'lucide-react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { getChatResponse } from '../services/geminiService';
import { SchoolConfig, FAQ } from '../types';

interface Message {
  role: 'user' | 'model';
  text: string;
  id: string;
}

export default function AIAssistant({ config }: { config: SchoolConfig | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('school_ai_messages');
    return saved ? JSON.parse(saved) : [
      { 
        role: 'model', 
        text: '¡Hola! Soy tu asistente escolar. ¿En qué puedo ayudarte hoy?', 
        id: 'welcome' 
      }
    ];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Constants
  const RESET_TIMEOUT = 30 * 60 * 1000; // 30 minutos en milisegundos

  // Persistir mensajes
  useEffect(() => {
    localStorage.setItem('school_ai_messages', JSON.stringify(messages));
  }, [messages]);

  // Manejar tiempo de cierre y reinicio
  useEffect(() => {
    if (isOpen) {
      const lastClosed = localStorage.getItem('school_ai_last_closed');
      if (lastClosed) {
        const timePassed = Date.now() - parseInt(lastClosed);
        if (timePassed > RESET_TIMEOUT) {
          resetChat();
        }
      }
      scrollToBottom();
    } else {
      localStorage.setItem('school_ai_last_closed', Date.now().toString());
    }
  }, [isOpen]);

  useEffect(() => {
    const q = query(collection(db, 'faqs'));
    const unsub = onSnapshot(q, (snap) => {
      setFaqs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as FAQ)));
    });
    return () => unsub();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      text: input,
      id: Date.now().toString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Prepare history for API
      const history = messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.text }]
      }));

      const response = await getChatResponse(input, history, config || undefined, faqs);
      
      const aiMessage: Message = {
        role: 'model',
        text: response || 'No pude procesar tu mensaje. Intenta de nuevo.',
        id: (Date.now() + 1).toString()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const resetChat = () => {
    setMessages([{ 
      role: 'model', 
      text: '¡Hola! Soy tu asistente escolar. ¿En qué puedo ayudarte hoy?', 
      id: 'welcome' 
    }]);
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all z-[60] group border-4 border-white"
        style={{ backgroundColor: config?.sidebarColor || '#1e40af' }}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
            >
              <ChevronDown size={24} />
            </motion.div>
          ) : (
            <motion.div
              key="open"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="relative"
            >
              <MessageSquare size={24} />
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute -top-1 -right-1"
              >
                <Sparkles size={12} className="text-yellow-300 fill-yellow-300" />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Tooltip */}
        {!isOpen && (
          <div className="absolute right-full mr-4 bg-slate-800 text-white text-[10px] uppercase tracking-widest font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl">
            Asistente IA
          </div>
        )}
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-24 right-6 w-[90vw] md:w-[400px] h-[550px] max-h-[70vh] bg-white rounded-3xl shadow-2xl flex flex-col z-[50] overflow-hidden border border-slate-100"
          >
            {/* Header */}
            <div 
              className="p-4 flex items-center justify-between text-white"
              style={{ backgroundColor: config?.sidebarColor || '#1e40af' }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                  <Bot size={22} className="text-white" />
                </div>
                <div>
                  <h4 className="font-bold text-sm leading-tight">Asistente Virtual</h4>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold uppercase opacity-80 font-mono">En línea</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={resetChat}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  title="Reiniciar conversación"
                >
                  <RefreshCcw size={18} />
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50/50">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-auto shadow-sm ${
                      msg.role === 'user' ? 'bg-primary text-white' : 'bg-white text-primary border border-slate-200'
                    }`}
                    style={msg.role === 'user' ? { backgroundColor: config?.sidebarColor || '#1e40af' } : { color: config?.sidebarColor || '#1e40af' }}
                    >
                      {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-primary text-white rounded-tr-none' 
                        : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                    }`}
                    style={msg.role === 'user' ? { backgroundColor: config?.sidebarColor || '#1e40af' } : {}}
                    >
                      {msg.text}
                    </div>
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="flex gap-2 items-center bg-white px-4 py-3 rounded-2xl border border-slate-100 shadow-sm">
                    <Loader2 size={16} className="text-primary animate-spin" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Generando...</span>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-slate-100">
              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                <textarea
                  rows={1}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Escribe tu mensaje..."
                  className="flex-grow p-2 bg-transparent outline-none text-sm resize-none max-h-32 scrollbar-none"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className={`p-2 rounded-xl transition-all ${
                    input.trim() && !isLoading 
                      ? 'bg-primary text-white shadow-lg' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                  style={input.trim() && !isLoading ? { backgroundColor: config?.sidebarColor || '#1e40af' } : {}}
                >
                  <Send size={18} />
                </button>
              </div>
              <p className="text-[9px] text-center text-slate-400 mt-2 font-medium uppercase tracking-[0.1em]">
                Potenciado por IA • Respuestas informativas
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
