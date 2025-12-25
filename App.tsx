import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Cpu,
  MoreVertical,
  X,
  Copy,
  RefreshCcw,
  Check,
  Edit3,
  ChevronLeft
} from 'lucide-react';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useThinking, setUseThinking] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('aura_v2_sessions');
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
      localStorage.setItem('aura_v2_sessions', JSON.stringify(sessions));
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
      title: 'New Neural Chain',
      messages: [],
      createdAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const clearChat = () => {
    if (!activeSessionId) return;
    setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: [] } : s));
  };

  const handleRename = (id: string, newTitle: string) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, title: newTitle } : s));
    setEditingSessionId(null);
  };

  const processStream = async (sessionId: string, userMsg: Message, history: Message[]) => {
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
      if (s.id === sessionId) {
        return { ...s, messages: [...s.messages, initialAssistantMessage] };
      }
      return s;
    }));

    try {
      const stream = geminiService.sendMessageStream([...history, userMsg], useThinking);
      let fullContent = '';
      for await (const chunk of stream) {
        fullContent += chunk;
        setSessions(prev => prev.map(s => {
          if (s.id === sessionId) {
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
        if (s.id === sessionId) {
          return {
            ...s,
            messages: s.messages.map(m => 
              m.id === assistantMessageId 
                ? { ...m, content: "Neural path blocked. Interference detected. Re-sync suggested.", isThinking: false } 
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

  const handleSend = async () => {
    if (!input.trim() || !activeSessionId || isLoading) return;

    const currentInput = input;
    const userMessage: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: currentInput,
      timestamp: Date.now(),
    };

    const targetSession = sessions.find(s => s.id === activeSessionId);
    if (!targetSession) return;

    const history = targetSession.messages;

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
    await processStream(activeSessionId, userMessage, history);
  };

  const handleRegenerate = async () => {
    if (!activeSessionId || isLoading) return;
    const session = sessions.find(s => s.id === activeSessionId);
    if (!session || session.messages.length === 0) return;

    const msgs = [...session.messages];
    let lastUserIndex = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        lastUserIndex = i;
        break;
      }
    }

    if (lastUserIndex === -1) return;

    const userMsg = msgs[lastUserIndex];
    const history = msgs.slice(0, lastUserIndex);

    setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: msgs.slice(0, lastUserIndex + 1) } : s));
    
    await processStream(activeSessionId, userMsg, history);
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="flex h-screen w-full bg-[#050505] text-zinc-100 overflow-hidden relative font-['Space_Grotesk']">
      {/* Background Neural Grid */}
      <div className="absolute inset-0 cyber-grid pointer-events-none z-0" />

      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 300 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="relative z-20 flex flex-col border-r border-zinc-800 bg-[#080808]/90 backdrop-blur-xl overflow-hidden"
      >
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00f2ff] to-[#7000ff] flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Cpu size={22} className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">AURA</h1>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-zinc-800 rounded-lg lg:hidden">
            <X size={20} />
          </button>
        </div>

        <button 
          onClick={createNewSession}
          className="m-6 group flex items-center justify-center gap-2 p-3 rounded-xl border border-zinc-700 hover:border-cyan-500 hover:bg-cyan-500/10 transition-all text-sm font-semibold text-zinc-300 hover:text-cyan-400"
        >
          <Plus size={18} /> New Discussion
        </button>

        <div className="flex-1 overflow-y-auto px-3 space-y-2 pb-20">
          {sessions.map(session => (
            <div 
              key={session.id}
              onClick={() => setActiveSessionId(session.id)}
              className={`group flex items-center gap-3 p-3.5 rounded-xl cursor-pointer transition-all border ${
                activeSessionId === session.id 
                  ? 'bg-zinc-800/60 border-cyan-500/50 text-white shadow-lg shadow-cyan-500/5' 
                  : 'bg-transparent border-transparent text-zinc-400 hover:bg-zinc-900/40 hover:text-zinc-200'
              }`}
            >
              <MessageSquare size={16} className={activeSessionId === session.id ? "text-cyan-400" : ""} />
              {editingSessionId === session.id ? (
                <input 
                  autoFocus
                  className="bg-transparent border-none focus:ring-0 text-sm w-full p-0 text-white"
                  defaultValue={session.title}
                  onBlur={(e) => handleRename(session.id, e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRename(session.id, (e.target as HTMLInputElement).value)}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="flex-1 truncate text-sm font-medium">{session.title}</span>
              )}
              
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={(e) => { e.stopPropagation(); setEditingSessionId(session.id); }}
                  className="p-1.5 hover:bg-zinc-700 rounded-md hover:text-cyan-400"
                >
                  <Edit3 size={14} />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); setSessions(prev => prev.filter(s => s.id !== session.id)); }}
                  className="p-1.5 hover:bg-zinc-700 rounded-md hover:text-red-400"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-zinc-800 bg-[#080808]">
          <div className="flex items-center justify-between px-2 mb-4">
             <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Neural Link</span>
             <div className={`w-2 h-2 rounded-full animate-pulse ${isLoading ? 'bg-amber-500 shadow-[0_0_8px_#f59e0b]' : 'bg-cyan-500 shadow-[0_0_8px_#06b6d4]'}`} />
          </div>
          <button 
            onClick={() => setShowSettings(true)}
            className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-800 text-zinc-400 hover:text-white transition-all text-sm font-medium"
          >
            <Settings size={18} /> Configuration
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative z-10 h-full">
        {/* Header */}
        <header className="h-20 border-b border-zinc-800/50 flex items-center justify-between px-8 bg-[#050505]/60 backdrop-blur-2xl z-20">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2.5 hover:bg-zinc-800 rounded-xl transition-all border border-zinc-800">
              <MoreVertical size={20} />
            </button>
            <div className="flex flex-col">
              <h2 className="text-lg font-bold tracking-tight text-white uppercase tracking-wider flex items-center gap-2">
                {activeSession?.title}
                <Sparkles size={16} className="text-cyan-500" />
              </h2>
              <span className="text-[10px] mono text-zinc-500 font-medium uppercase tracking-widest">Protocol V2 | Active Sync</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <button 
              onClick={clearChat}
              className="px-4 py-2 rounded-xl text-xs font-bold border border-zinc-800 hover:border-red-500/50 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 transition-all flex items-center gap-2"
             >
                <Trash2 size={14} /> Clear Buffer
             </button>
             <div className="w-[1px] h-6 bg-zinc-800 mx-2" />
             <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-[10px] mono text-zinc-400 uppercase tracking-widest">Secure</span>
             </div>
          </div>
        </header>

        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-10">
          {activeSession?.messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto text-center"
            >
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-cyan-500/20 blur-3xl rounded-full" />
                <div className="relative w-24 h-24 rounded-3xl bg-zinc-900 border-2 border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-2xl">
                  <Zap size={48} className="animate-pulse" />
                </div>
              </div>
              <h3 className="text-4xl font-black text-white mb-4 tracking-tighter uppercase italic">Ready for Synthesis</h3>
              <p className="text-zinc-400 text-lg leading-relaxed font-light italic">
                Aura is initialized. Submit any cognitive request for real-time processing. No templates, only pure synthesized intelligence.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-12 w-full">
                {[
                  "Explain Quantum Entanglement like a Hacker",
                  "Architect a distributed auth system",
                  "Write a sci-fi short about digital ghosts",
                  "Deep analysis of market trends"
                ].map((hint) => (
                  <button 
                    key={hint}
                    onClick={() => setInput(hint)}
                    className="p-5 text-sm font-semibold border border-zinc-800 rounded-2xl hover:border-cyan-500/50 hover:bg-cyan-500/5 text-zinc-400 hover:text-cyan-400 text-left transition-all group flex items-center justify-between"
                  >
                    {hint}
                    <ChevronLeft size={16} className="rotate-180 opacity-0 group-hover:opacity-100 transition-all" />
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="max-w-4xl mx-auto w-full space-y-10">
              {activeSession?.messages.map((message) => (
                <motion.div 
                  initial={{ opacity: 0, x: message.role === 'user' ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={message.id} 
                  className={`flex gap-6 ${message.role === 'user' ? 'justify-end' : ''}`}
                >
                  {message.role === 'assistant' && (
                    <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-xl shadow-cyan-500/20">
                      <Cpu size={20} />
                    </div>
                  )}
                  <div className={`max-w-[85%] group relative ${message.role === 'user' ? 'text-right' : ''}`}>
                    <div className={`inline-block px-6 py-4 rounded-3xl leading-relaxed text-[16px] shadow-sm ${
                      message.role === 'user' 
                        ? 'message-gradient-user text-zinc-100 rounded-tr-none' 
                        : 'text-zinc-200 rounded-tl-none border border-zinc-800 bg-zinc-900/40 backdrop-blur-md'
                    }`}>
                      {message.isThinking ? (
                        <div className="flex flex-col gap-4">
                           <div className="flex items-center gap-3 text-cyan-400/60 font-mono text-xs uppercase tracking-widest">
                              <BrainCircuit size={16} className="animate-spin" />
                              <span>Deep Processing...</span>
                           </div>
                           <div className="flex gap-1">
                              {[0, 1, 2].map(i => (
                                <motion.div 
                                  key={i}
                                  animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                                  transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                                  className="w-2 h-2 bg-cyan-500 rounded-full"
                                />
                              ))}
                           </div>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap font-light">
                          {message.content}
                        </div>
                      )}
                    </div>
                    
                    {!message.isThinking && (
                      <div className={`flex items-center gap-4 mt-3 opacity-0 group-hover:opacity-100 transition-all ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <button 
                          onClick={() => handleCopy(message.content, message.id)}
                          className="flex items-center gap-1.5 text-[10px] mono text-zinc-600 hover:text-cyan-400 transition-colors"
                        >
                          {copiedId === message.id ? <Check size={12} /> : <Copy size={12} />} 
                          {copiedId === message.id ? 'DATA_COPIED' : 'COPY_DATA'}
                        </button>
                        {message.role === 'assistant' && (
                          <button 
                            onClick={handleRegenerate}
                            disabled={isLoading}
                            className="flex items-center gap-1.5 text-[10px] mono text-zinc-600 hover:text-purple-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <RefreshCcw size={12} /> REGENERATE
                          </button>
                        )}
                        <span className="text-[10px] mono text-zinc-700">
                          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    )}
                  </div>
                  {message.role === 'user' && (
                    <div className="w-10 h-10 shrink-0 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400">
                      <User size={20} />
                    </div>
                  )}
                </motion.div>
              ))}
              <div ref={messagesEndRef} className="h-20" />
            </div>
          )}
        </div>

        {/* Input Dock */}
        <div className="p-8 bg-gradient-to-t from-[#050505] via-[#050505] to-transparent">
          <div className="max-w-4xl mx-auto">
            <div className="relative group glow-border rounded-[2rem]">
              <div className="relative flex items-center gap-4 p-3 bg-zinc-900/80 border border-zinc-800 backdrop-blur-3xl rounded-[2rem] shadow-2xl focus-within:border-cyan-500/50 transition-all">
                <div className="pl-4">
                   <div className={`w-3 h-3 rounded-full ${isLoading ? 'bg-amber-500 shadow-[0_0_12px_#f59e0b] animate-pulse' : 'bg-cyan-500 shadow-[0_0_12px_#06b6d4]'}`} />
                </div>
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
                  placeholder="Initiate cognitive synchronization..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-md py-4 px-2 resize-none max-h-48 overflow-y-auto placeholder-zinc-700 font-light"
                />
                <button
                  onClick={handleSend}
                  disabled={isLoading || !input.trim()}
                  className={`group relative p-4 rounded-2xl transition-all overflow-hidden ${
                    input.trim() && !isLoading
                      ? 'bg-gradient-to-br from-cyan-500 to-purple-600 text-white shadow-xl shadow-cyan-500/20' 
                      : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                  }`}
                >
                  {isLoading ? (
                    <RefreshCcw size={22} className="animate-spin" />
                  ) : (
                    <Send size={22} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                  )}
                </button>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center gap-8">
               <div className="flex items-center gap-2">
                  <span className="text-[10px] mono text-zinc-600 uppercase tracking-[0.2em]">High Reasoning</span>
                  <button 
                    onClick={() => setUseThinking(!useThinking)}
                    className={`w-9 h-5 rounded-full relative transition-all duration-300 ${useThinking ? 'bg-cyan-500/20 border border-cyan-500/50' : 'bg-zinc-800 border border-zinc-700'}`}
                  >
                    <motion.div 
                      animate={{ x: useThinking ? 20 : 4 }}
                      className={`absolute top-1 w-2.5 h-2.5 rounded-full ${useThinking ? 'bg-cyan-400' : 'bg-zinc-500'}`} 
                    />
                  </button>
               </div>
               <div className="h-4 w-[1px] bg-zinc-800" />
               <p className="text-[10px] mono text-zinc-700 tracking-[0.3em] uppercase tracking-widest">No Pre-Sets • Live Synthesis Enabled</p>
            </div>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4">
                 <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                    <X size={20} />
                 </button>
              </div>
              <h3 className="text-2xl font-bold mb-8 flex items-center gap-3 uppercase tracking-tighter">
                <Settings className="text-cyan-500" /> System Config
              </h3>
              
              <div className="space-y-8">
                <div className="space-y-4">
                  <label className="text-xs mono uppercase text-zinc-500 tracking-widest">Neural Logic</label>
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-800/50 border border-zinc-700">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold">Thinking Mode</span>
                      <span className="text-[10px] text-zinc-500">Allow AI to use deeper reasoning chains</span>
                    </div>
                    <button 
                      onClick={() => setUseThinking(!useThinking)}
                      className={`w-12 h-6 rounded-full relative transition-all ${useThinking ? 'bg-cyan-500' : 'bg-zinc-700'}`}
                    >
                      <motion.div animate={{ x: useThinking ? 28 : 4 }} className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-lg" />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-xs mono uppercase text-zinc-500 tracking-widest">Aesthetic Profile</label>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500 text-cyan-400 text-center cursor-pointer font-bold text-sm">Cyber-Noir</div>
                     <div className="p-4 rounded-2xl bg-zinc-800/50 border border-zinc-700 text-zinc-500 text-center cursor-not-allowed text-sm">Solar-Punk</div>
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-800 flex gap-4">
                   <button 
                    onClick={() => { localStorage.clear(); window.location.reload(); }}
                    className="flex-1 py-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
                   >
                    Factory Reset
                   </button>
                   <button 
                    onClick={() => setShowSettings(false)}
                    className="flex-1 py-4 rounded-2xl bg-zinc-100 text-zinc-900 text-xs font-bold uppercase tracking-widest hover:bg-white transition-all"
                   >
                    Commit Changes
                   </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;