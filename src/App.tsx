import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, query, onSnapshot, doc, getDoc, setDoc, orderBy } from 'firebase/firestore';
import { auth, db, loginWithGoogle, logout } from './firebase';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { 
  Home, Users, BookOpen, GraduationCap, 
  Newspaper, Mail, Map, Calendar, Settings, 
  LogOut, LogIn, ChevronRight, Menu, X, Lock,
  ExternalLink, FileText, Play, Image as ImageIcon, Facebook
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Components
import PublicHome from './components/PublicHome';
import StudentLifeView from './components/StudentLifeView';
import AcademicView from './components/AcademicView';
import ProjectsView from './components/ProjectsView';
import NewsView from './components/NewsView';
import ContactView from './components/ContactView';
import GalleryView from './components/GalleryView';
import AdminDashboard from './components/AdminDashboard';
import LoginView from './components/LoginView';
import AIAssistant from './components/AIAssistant';
import { SchoolConfig } from './types';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState('inicio');

  useEffect(() => {
    const handleUrlChange = () => {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      const validTabs = ['inicio', 'vida', 'galeria', 'academico', 'proyectos', 'noticias', 'contacto', 'admin'];
      if (tab && validTabs.includes(tab)) {
        setActiveTab(tab);
      }
    };

    window.addEventListener('popstate', handleUrlChange);
    handleUrlChange(); // Initial check
    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  const [isAdmin, setIsAdmin] = useState(false);
  const [isManualAdmin, setIsManualAdmin] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [config, setConfig] = useState<SchoolConfig | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'config', 'general'), (doc) => {
      if (doc.exists()) setConfig(doc.data() as SchoolConfig);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (user) {
      // Check if user is admin in our rules/data
      const checkAdmin = async () => {
        if (user.email === 'givan3672@gmail.com') { // Hardcoded bootstrap admin from instructions context
          setIsAdmin(true);
          return;
        }
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
        }
      };
      checkAdmin();
    } else if (!isManualAdmin) {
      setIsAdmin(false);
    }
  }, [user, isManualAdmin]);

  const navItems = [
    { id: 'inicio', label: 'Inicio', icon: Home },
    { id: 'galeria', label: 'Galería', icon: ImageIcon },
    { id: 'academico', label: 'Grados y Materias', icon: BookOpen },
    { id: 'proyectos', label: 'Proyectos', icon: GraduationCap },
    { id: 'noticias', label: 'Noticias', icon: Newspaper },
    { id: 'contacto', label: 'Contacto', icon: Mail },
  ];

  const handleManualLogin = (username: string) => {
    setIsManualAdmin(true);
    setIsAdmin(true);
    setActiveTab('admin');
  };

  const handleLogout = () => {
    if (isManualAdmin) {
      setIsManualAdmin(false);
      setIsAdmin(false);
      setActiveTab('inicio');
    } else {
      logout();
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <motion.div 
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 1.5 }}
        className="text-primary font-bold text-2xl"
      >
        MaSec Portal...
      </motion.div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-slate-800">
      {/* Top Header Navigation */}
      <header className="bg-white sticky top-0 z-50 border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            
            {/* Logo & School Name */}
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: config?.sidebarColor || '#1e40af' }}
              >
                <BookOpen className="text-white w-6 h-6" />
              </div>
              <div className="flex flex-col lg:hidden xl:flex">
                <span className="font-bold text-lg leading-tight" style={{ color: config?.sidebarColor || '#1e40af' }}>
                  {config?.schoolName || 'SECUNDARIA #5'}
                </span>
                <span className="text-[10px] uppercase tracking-widest text-slate-500">
                  {config?.sidebarSubtitle || 'Educación con excelencia'}
                </span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-2 xl:gap-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-2 rounded-md text-sm font-semibold transition-colors ${
                    activeTab === item.id 
                      ? 'text-slate-900 bg-slate-50' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              
              {config?.facebookUrl && (
                <a 
                  href={config.facebookUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-md text-sm font-bold text-[#1877F2] hover:bg-blue-50 transition-colors"
                >
                  Facebook
                </a>
              )}
              {config?.customLinkUrl && config?.customLinkName && (
                <a 
                  href={config.customLinkUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-md text-sm font-bold text-primary hover:bg-slate-50 transition-colors"
                >
                  {config.customLinkName}
                </a>
              )}
            </nav>

            {/* Right Side Actions */}
            <div className="hidden lg:flex items-center gap-6">
              
              <div className="flex items-center gap-4 bg-slate-50/50 px-4 py-2 rounded-2xl border border-slate-100 shadow-sm">
                <div className="flex flex-col items-center justify-center bg-primary text-white w-10 h-10 rounded-xl shadow-md">
                   <span className="text-[10px] font-bold uppercase leading-none">{format(currentDate, 'MMM', { locale: es })}</span>
                   <span className="text-lg font-black leading-none">{format(currentDate, 'd')}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-mono font-bold tracking-tighter text-slate-800 tabular-nums">
                    {format(currentDate, 'HH:mm:ss')}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    {format(currentDate, 'EEEE', { locale: es })}
                  </span>
                </div>
              </div>

              <div className="h-8 w-px bg-gray-200 hidden xl:block"></div>

              {(isAdmin || isManualAdmin) ? (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveTab('admin')}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors border ${
                      activeTab === 'admin' 
                        ? 'border-blue-600 text-blue-600 bg-blue-50' 
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Admin
                  </button>
                  <button onClick={handleLogout} className="text-red-500 hover:text-red-600 font-bold p-2 hidden xl:block rounded-full hover:bg-red-50">
                    <LogOut size={18} />
                  </button>
                </div>
              ) : null}
            </div>

            {/* Mobile Menu Button */}
            <div className="lg:hidden flex items-center gap-4">
              {user || isManualAdmin ? (
                <button onClick={handleLogout} className="text-red-500 p-2">
                  <LogOut size={20} />
                </button>
              ) : null}
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)} 
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
            
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="lg:hidden fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm"
            />
            
            {/* Menu Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed right-0 top-0 bottom-0 z-50 w-[280px] bg-white shadow-2xl flex flex-col"
            >
              <div className="p-6 flex items-center justify-between border-b border-slate-100">
                <span className="font-bold text-primary">Menú</span>
                <button 
                  onClick={() => setIsMenuOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-4 flex flex-col gap-1">
                {navItems.map((item, idx) => (
                  <motion.button
                    key={item.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => { setActiveTab(item.id); setIsMenuOpen(false); }}
                    className={`text-base font-bold flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                      activeTab === item.id 
                        ? 'bg-primary/5 text-primary shadow-sm' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${activeTab === item.id ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <item.icon size={18} /> 
                    </div>
                    {item.label}
                    {activeTab === item.id && <ChevronRight size={16} className="ml-auto opacity-50" />}
                  </motion.button>
                ))}
                
                {config?.facebookUrl && (
                  <motion.a 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: navItems.length * 0.05 }}
                    href={config.facebookUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-base font-bold flex items-center gap-3 p-3.5 rounded-xl text-[#1877F2] hover:bg-blue-50/50"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-50 text-[#1877F2]">
                      <Facebook size={18} /> 
                    </div>
                    Facebook
                    <ExternalLink size={14} className="ml-auto opacity-30" />
                  </motion.a>
                )}
                
                <div className="my-4 border-t border-slate-100" />
                
                {(isAdmin || isManualAdmin) ? (
                  <motion.button
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (navItems.length + 1) * 0.05 }}
                    onClick={() => { setActiveTab('admin'); setIsMenuOpen(false); }}
                    className={`text-base font-bold flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                      activeTab === 'admin' ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${activeTab === 'admin' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Settings size={18} /> 
                    </div>
                    Administración
                  </motion.button>
                ) : (
                  <motion.button
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (navItems.length + 1) * 0.05 }}
                    onClick={() => { setActiveTab('login'); setIsMenuOpen(false); }}
                    className={`text-base font-bold flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                      activeTab === 'login' ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${activeTab === 'login' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Lock size={18} /> 
                    </div>
                    Acceso Admin
                  </motion.button>
                )}
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50/50">
                 <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center justify-center bg-primary text-white w-10 h-10 rounded-xl shadow-sm">
                       <span className="text-[10px] font-bold uppercase leading-none">{format(currentDate, 'MMM', { locale: es })}</span>
                       <span className="text-lg font-black leading-none">{format(currentDate, 'd')}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-mono font-bold text-slate-800">
                        {format(currentDate, 'HH:mm')}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {format(currentDate, 'EEEE', { locale: es })}
                      </span>
                    </div>
                 </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-grow w-full">
        <AnimatePresence mode="wait">
          {activeTab === 'inicio' && (
            <motion.div key="home" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <PublicHome onNavigate={setActiveTab} isAdmin={isAdmin || isManualAdmin} />
            </motion.div>
          )}
          {activeTab === 'galeria' && (
            <motion.div key="galeria" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <GalleryView />
            </motion.div>
          )}
          {activeTab === 'academico' && (
            <motion.div key="academic" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <AcademicView isAdmin={isAdmin || isManualAdmin} />
            </motion.div>
          )}
          {activeTab === 'proyectos' && (
            <motion.div key="projects" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <ProjectsView />
            </motion.div>
          )}
          {activeTab === 'noticias' && (
            <motion.div key="news" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <NewsView />
            </motion.div>
          )}
          {activeTab === 'contacto' && (
            <motion.div key="contact" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <ContactView />
            </motion.div>
          )}
          {activeTab === 'login' && (
            <motion.div key="login" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <LoginView onLogin={handleManualLogin} />
            </motion.div>
          )}
          {activeTab === 'admin' && (isAdmin || isManualAdmin) && (
            <motion.div key="admin" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="p-4 md:p-8 max-w-7xl mx-auto w-full">
              <AdminDashboard />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-8 text-center text-sm text-slate-500 bg-white border-t border-gray-100 mt-auto">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center gap-2">
            <span className="hidden md:inline capitalize">{format(currentDate, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })} | </span>
            <span>&copy; {new Date().getFullYear()} {config?.schoolName || 'Secundaria Martin Rico'}. Todos los derechos reservados.</span>
          </div>
          <div className="flex gap-6">
            <button onClick={() => setActiveTab('contacto')} className="hover:text-slate-900 transition-colors">Contáctanos</button>
            <button onClick={() => setActiveTab('login')} className="hover:text-slate-900 transition-colors font-semibold flex items-center gap-1">
              <Lock size={14} /> Acceso Institucional
            </button>
          </div>
        </div>
      </footer>

      {/* Virtual AI assistant - Floating */}
      <AIAssistant config={config} />
    </div>
  );
}
