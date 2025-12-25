import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Message, ChatSession } from './types';
import { geminiService } from './services/geminiService';
import { 
  Send, 
  Plus, 
  MessageSquare, 
  BrainCircuit, 
  Trash2, 
  Settings, 
  User, 
  Sparkles,
  Zap,
  Cpu
} from 'lucide-react';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useThinking, setUseThinking] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('aura_sessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) setActiveSessionId(parsed[0].id);
      } catch (e) {
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('aura_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [activeSessionId, sessions, scrollToBottom]);

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Math.random().toString(36).substring(7),
      title: 'New Discussion',
      messages: [],
      createdAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const activeSession = sessions.find(s => s.id === activeSessionId);

  const handleSend = async () => {
    if (!input.trim() || !activeSessionId || isLoading) return;

    const currentInput = input;
    const userMessage: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: currentInput,
      timestamp: Date.now(),
    };

    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          messages: [...s.messages, userMessage],
          title: s.messages.length === 0 ? currentInput.slice(0, 30) : s.title
        };
      }
      return s;
    }));

    setInput('');
    setIsLoading(true);

    const assistantMessageId = Math.random().toString(36).substring(7);
    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isThinking: true,
    };

    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        return { ...s, messages: [...s.messages, initialAssistantMessage] };
      }
      return s;
    }));

    try {
      const targetSession = sessions.find(s => s.id === activeSessionId);
      const history = targetSession ? targetSession.messages : [];
      const stream = geminiService.sendMessageStream([...history, userMessage], useThinking);
      
      let fullContent = '';
      for await (const chunk of stream) {
        fullContent += chunk;
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: s.messages.map(m => 
                m.id === assistantMessageId 
                  ? { ...m, content: fullContent, isThinking: false } 
                  : m
              )
            };
          }
          return s;
        }));
      }
    } catch (error) {
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => 
              m.id === assistantMessageId 
                ? { ...m, content: "Neural path blocked. Re-initializing connection...", isThinking: false } 
                : m
            )
          };
        }
        return s;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = sessions.filter(s => s.id !== id);
    setSessions(filtered);
    if (activeSessionId === id) {
      if (filtered.length > 0) setActiveSessionId(filtered[0].id);
      else createNewSession();
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#09090b] text-zinc-100 overflow-hidden">
      <aside className="w-72 hidden md:flex flex-col border-r border-zinc-800 bg-[#0c0c0e]">
        <div className="p-4 border-b border-zinc-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Cpu size={18} className="text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">AURA AI</h1>
        </div>

        <button 
          onClick={createNewSession}
          className="m-4 flex items-center justify-center gap-2 p-2.5 rounded-xl border border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/50 transition-all text-sm font-medium"
        >
          <Plus size={16} /> New Discussion
        </button>

        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {sessions.map(session => (
            <div 
              key={session.id}
              onClick={() => setActiveSessionId(session.id)}
              className={`group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                activeSessionId === session.id 
                  ? 'bg-zinc-800/80 text-white' 
                  : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'
              }`}
            >
              <MessageSquare size={16} className="shrink-0" />
              <span className="flex-1 truncate text-sm">{session.title}</span>
              <button 
                onClick={(e) => deleteSession(session.id, e)}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-zinc-800 text-xs text-zinc-500 space-y-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2"><BrainCircuit size={14} /> Reasoning</span>
            <button 
              onClick={() => setUseThinking(!useThinking)}
              className={`w-10 h-5 rounded-full relative transition-colors ${useThinking ? 'bg-indigo-600' : 'bg-zinc-700'}`}
            >
              <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${useThinking ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative h-full">
        <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-[#09090b]/80 backdrop-blur-md z-10 sticky top-0">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider">
              {activeSession?.title || 'Initialization'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-indigo-400 uppercase tracking-widest">
                <Sparkles size={10} /> Active
             </div>
             <Settings size={18} className="text-zinc-500 hover:text-zinc-300 cursor-pointer" />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-8 scroll-smooth">
          {activeSession?.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 flex items-center justify-center animate-pulse">
                <Zap size={32} className="text-indigo-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-2 uppercase tracking-widest">Aura Cognitive Engine</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  Deep analysis enabled. I am ready to process your request without templates.
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto w-full space-y-8 py-8">
              {activeSession?.messages.map((message) => (
                <div key={message.id} className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : ''}`}>
                  {message.role === 'assistant' && (
                    <div className="w-8 h-8 shrink-0 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
                      <Cpu size={16} />
                    </div>
                  )}
                  <div className={`max-w-[85%] group relative ${message.role === 'user' ? 'text-right' : ''}`}>
                    <div className={`inline-block px-4 py-3 rounded-2xl leading-relaxed text-[15px] ${
                      message.role === 'user' 
                        ? 'bg-zinc-800 text-zinc-100 rounded-tr-none' 
                        : 'text-zinc-300 rounded-tl-none border border-zinc-800/50 bg-zinc-900/30'
                    }`}>
                      {message.isThinking ? (
                        <div className="flex items-center gap-2 text-zinc-500 text-sm thinking-animation">
                          <BrainCircuit size={14} className="animate-spin" />
                          <span>Analyzing neural data...</span>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">
                          {message.content}
                        </div>
                      )}
                    </div>
                    <div className={`mt-2 text-[10px] text-zinc-600 font-mono uppercase tracking-tighter ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                      {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - SYNC-NODE-01
                    </div>
                  </div>
                  {message.role === 'user' && (
                    <div className="w-8 h-8 shrink-0 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400">
                      <User size={16} />
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="p-4 border-t border-zinc-800 bg-[#09090b]">
          <div className="max-w-3xl mx-auto relative group">
            <div className="relative flex items-end gap-2 p-2 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl focus-within:border-zinc-600 transition-all">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Synchronize with Aura..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 px-3 resize-none max-h-48 overflow-y-auto placeholder-zinc-600"
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className={`p-2.5 rounded-xl transition-all ${
                  input.trim() && !isLoading
                    ? 'bg-indigo-600 text-white hover:bg-indigo-500' 
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;