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
  ExternalLink, FileText, Play, Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Components
import PublicHome from './components/PublicHome';
import StudentLifeView from './components/StudentLifeView';
import AcademicView from './components/AcademicView';
import ProjectsView from './components/ProjectsView';
import NewsView from './components/NewsView';
import ContactView from './components/ContactView';
import AdminDashboard from './components/AdminDashboard';
import LoginView from './components/LoginView';
import { SchoolConfig } from './types';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState('inicio');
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
    { id: 'vida', label: 'Vida Estudiantil', icon: Users },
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
    <div className="min-h-screen bg-page-bg flex text-slate-800">
      {/* Sidebar Navigation */}
      <nav className="hidden lg:flex sidebar-nav">
        <div className="flex items-center gap-3 text-xl font-bold mb-8 border-b border-white/10 pb-4">
          <BookOpen className="text-secondary w-6 h-6" />
          <span>SECUNDARIA #5</span>
        </div>

        <ul className="flex-grow space-y-1">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all ${
                  activeTab === item.id 
                    ? 'bg-white/10 text-white' 
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            </li>
          ))}
          
          {(isAdmin || isManualAdmin) && (
            <li className="pt-4 mt-4 border-t border-white/10">
              <button
                onClick={() => setActiveTab('admin')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'admin' 
                    ? 'bg-secondary text-white' 
                    : 'text-white/70 hover:bg-white/5'
                }`}
              >
                <Settings size={18} />
                Panel Admin
              </button>
            </li>
          )}

          {!isAdmin && !isManualAdmin && (
            <li className="pt-4 mt-4 border-t border-white/10">
              <button
                onClick={() => setActiveTab('login')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'login' 
                    ? 'bg-white/10 text-white' 
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Lock size={18} />
                Acceso Admin
              </button>
            </li>
          )}
        </ul>

        {(user || isManualAdmin) && (
          <div className="mt-auto bg-slate-800/50 p-4 rounded-xl border border-white/10 text-xs text-white">
            <p className="font-bold mb-1">Sesión: {(isAdmin || isManualAdmin) ? 'Administrador' : 'Usuario'}</p>
            <p className="opacity-60 truncate mb-3">{isManualAdmin ? 'Admin*2026' : user?.email}</p>
            <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 font-bold">
              <LogOut size={14} /> Salir
            </button>
          </div>
        )}
      </nav>

      <div className="main-viewport">
        {/* Header */}
        <header className="header-sleek">
          <div className="flex items-center gap-4 lg:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-primary">
              <Menu size={24} />
            </button>
            <h1 className="text-lg font-bold">SECUNDARIA #5</h1>
          </div>
          
          <div className="hidden lg:block">
            <h2 className="text-xl font-bold text-primary">Sistema de Gestión Institucional</h2>
          </div>

          <div className="text-secondary font-medium text-sm hidden md:block">
            {format(currentDate, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })}
          </div>

          {!user && !isManualAdmin && (
            <div className="flex items-center gap-3">
               <button onClick={loginWithGoogle} className="text-slate-500 font-bold text-sm hover:text-primary transition-colors flex items-center gap-2">
                <LogIn size={16} /> Google
              </button>
              <button 
                onClick={() => setActiveTab('login')} 
                className="bg-primary text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-secondary transition-colors flex items-center gap-2 shadow-lg shadow-primary/20"
              >
                <Lock size={16} /> Admin
              </button>
            </div>
          )}
        </header>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, x: -100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              className="lg:hidden fixed inset-0 z-[100] bg-primary p-8 flex flex-col"
            >
              <div className="flex justify-between items-center mb-12">
                <span className="text-xl font-bold text-white uppercase tracking-widest">Portal Escolar</span>
                <button onClick={() => setIsMenuOpen(false)} className="text-white"><X size={32} /></button>
              </div>
              <div className="flex flex-col gap-6">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => { setActiveTab(item.id); setIsMenuOpen(false); }}
                    className={`text-2xl font-bold flex items-center gap-4 ${activeTab === item.id ? 'text-secondary' : 'text-white'}`}
                  >
                    <item.icon size={28} /> {item.label}
                  </button>
                ))}
                {(isAdmin || isManualAdmin) && (
                  <button
                    onClick={() => { setActiveTab('admin'); setIsMenuOpen(false); }}
                    className={`text-2xl font-bold flex items-center gap-4 ${activeTab === 'admin' ? 'text-secondary' : 'text-white'}`}
                  >
                    <Settings size={28} /> Admin
                  </button>
                )}
                {!isAdmin && !isManualAdmin && (
                  <button
                    onClick={() => { setActiveTab('login'); setIsMenuOpen(false); }}
                    className={`text-2xl font-bold flex items-center gap-4 ${activeTab === 'login' ? 'text-secondary' : 'text-white'}`}
                  >
                    <Lock size={28} /> Acceso Admin
                  </button>
                )}
                <hr className="opacity-20" />
                {(user || isManualAdmin) ? (
                   <button onClick={() => { handleLogout(); setIsMenuOpen(false); }} className="text-red-400 font-bold text-2xl flex items-center gap-4">
                    <LogOut size={28} /> Salir
                   </button>
                ) : (
                  <div className="flex flex-col gap-4">
                    <button onClick={() => { loginWithGoogle(); setIsMenuOpen(false); }} className="bg-white text-primary py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3">
                      <LogIn /> Google Login
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-grow p-4 md:p-8 overflow-y-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'inicio' && (
              <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <PublicHome onNavigate={setActiveTab} isAdmin={isAdmin || isManualAdmin} />
              </motion.div>
            )}
            {activeTab === 'vida' && (
              <motion.div key="vida" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <StudentLifeView />
              </motion.div>
            )}
            {activeTab === 'academico' && (
              <motion.div key="academic" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AcademicView />
              </motion.div>
            )}
            {activeTab === 'proyectos' && (
              <motion.div key="projects" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ProjectsView />
              </motion.div>
            )}
            {activeTab === 'noticias' && (
              <motion.div key="news" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <NewsView />
              </motion.div>
            )}
            {activeTab === 'contacto' && (
              <motion.div key="contact" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ContactView />
              </motion.div>
            )}
            {activeTab === 'login' && (
              <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <LoginView onLogin={handleManualLogin} />
              </motion.div>
            )}
            {activeTab === 'admin' && (isAdmin || isManualAdmin) && (
              <motion.div key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminDashboard />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="p-8 text-center text-xs text-slate-400 border-t bg-white">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 max-w-7xl mx-auto">
            <span>&copy; {new Date().getFullYear()} Escuela Secundaria Técnica. Todos los derechos reservados.</span>
            <div className="flex gap-6">
              <button onClick={() => setActiveTab('contacto')} className="hover:text-primary transition-colors">Contáctanos</button>
              <button onClick={() => setActiveTab('login')} className="hover:text-primary transition-colors font-bold flex items-center gap-1">
                <Lock size={12} /> Intranet
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
