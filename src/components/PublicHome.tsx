import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { 
  ArrowRight, Play, Calendar as CalendarIcon,
  MapPin, Clock, FileText, ExternalLink,
  ChevronRight, Award, Zap, Globe as GlobeIcon, Users, Newspaper,
  Image as ImageIcon, Home, BookOpen, X, Download, Upload
} from 'lucide-react';
import { SchoolEvent, NewsItem, SchoolConfig } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function PublicHome({ onNavigate, isAdmin }: { onNavigate: (tab: string) => void, isAdmin?: boolean }) {
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [config, setConfig] = useState<SchoolConfig | null>(null);
  const [showTour, setShowTour] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const qEvents = query(collection(db, 'events'), orderBy('date', 'asc'), limit(3));
    const qNews = query(collection(db, 'news'), orderBy('date', 'desc'), limit(3));
    
    const unsubEvents = onSnapshot(qEvents, (snap) => {
      setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() } as SchoolEvent)));
    });
    const unsubNews = onSnapshot(qNews, (snap) => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() } as NewsItem)));
    });
    const unsubConfig = onSnapshot(doc(db, 'config', 'general'), (doc) => {
      if (doc.exists()) setConfig(doc.data() as SchoolConfig);
    });

    return () => { unsubEvents(); unsubNews(); unsubConfig(); };
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const storageRef = ref(storage, 'config/hero_header.jpg');
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      
      await updateDoc(doc(db, 'config', 'general'), {
        heroImageUrl: downloadURL
      });
      alert('Imagen de cabecera actualizada correctamente');
    } catch (err) {
      console.error(err);
      alert('Error al subir la imagen');
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-16"
    >
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center overflow-hidden rounded-[3rem] shadow-2xl">
        <div className="absolute inset-0 z-0 text-white">
          {(config?.heroImageUrl && config.heroImageUrl.trim() !== "") ? (
            <img 
              src={config.heroImageUrl} 
              className="w-full h-full object-cover scale-105"
              referrerPolicy="no-referrer"
              alt="School Hero"
            />
          ) : (
            <img 
              src="https://picsum.photos/seed/school-hero/1920/1080" 
              className="w-full h-full object-cover scale-105"
              referrerPolicy="no-referrer"
              alt="School Hero Fallback"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/50 to-transparent"></div>
        </div>

        {isAdmin && (
          <div className="absolute top-8 right-8 z-20">
            <label className="cursor-pointer bg-white/20 hover:bg-white/30 backdrop-blur-md text-white px-4 py-2 rounded-xl border border-white/30 flex items-center gap-2 text-xs font-bold transition-all">
              {uploading ? 'Subiendo...' : (
                <>
                  <Upload size={16} /> Cambiar Fondo Hero
                </>
              )}
              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
            </label>
          </div>
        )}

        <div className="relative z-10 w-full max-w-7xl mx-auto px-8 md:px-16 grid grid-cols-1 lg:grid-cols-2 items-center gap-12">
          <motion.div
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <span className="inline-block bg-secondary/20 text-secondary backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6 border border-secondary/20">
              Formando el Futuro hoy
            </span>
            <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight mb-8">
              Escuela Secundaria <span className="text-secondary italic">Técnica #5</span>
            </h1>
            <p className="text-white/80 text-lg mb-10 max-w-lg leading-relaxed font-medium">
              Excelencia académica con un enfoque humanista y tecnológico. Comprometidos con el desarrollo integral de nuestros estudiantes.
            </p>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => onNavigate('vida')}
                className="bg-secondary hover:bg-white hover:text-primary text-white px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-3 shadow-xl"
              >
                Explorar Vida Estudiantil <ArrowRight size={20} />
              </button>
              <button 
                onClick={() => setShowTour(true)}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white border border-white/20 px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-3"
              >
                Recorrido Virtual <Play size={20} className="fill-white" />
              </button>
            </div>
          </motion.div>
        </div>
        
        {/* Floating Accent */}
        <div className="absolute bottom-10 right-10 hidden lg:flex flex-col items-end gap-2 text-white/40">
           <span className="text-xs font-mono font-bold tracking-[0.5em] uppercase">Masec Portal</span>
           <div className="w-12 h-[1px] bg-white/20"></div>
           <span className="text-[10px] font-mono">EST. 1984</span>
        </div>
      </section>

      {/* Quick Access Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Aulas Modernas', value: '18', icon: Home, color: 'text-blue-500' },
          { label: 'Alumnos Activos', value: '450', icon: Users, color: 'text-emerald-500' },
          { label: 'Docentes Líderes', value: '32', icon: BookOpen, color: 'text-orange-500' },
          { label: 'Años de Historia', value: '42', icon: Award, color: 'text-purple-500' },
        ].map((stat, i) => (
          <div key={i} className="sleek-card flex-row justify-between items-center p-8 bg-white hover:shadow-2xl transition-all border-slate-100 group">
            <div className="text-left">
              <span className={`text-4xl font-bold font-mono block mb-2 group-hover:scale-110 transition-transform origin-left ${stat.color}`}>{stat.value}</span>
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">{stat.label}</span>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl group-hover:bg-primary group-hover:text-white transition-colors">
              <stat.icon size={24} />
            </div>
          </div>
        ))}
      </section>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* News Column */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
              <Newspaper className="text-secondary" />
              Noticias Recientes
            </h3>
            <button onClick={() => onNavigate('noticias')} className="text-secondary text-xs font-bold uppercase tracking-widest hover:underline flex items-center gap-1 group">
              Ver gaceta <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {news.map((item, idx) => (
              <div 
                key={item.id} 
                className={`sleek-card group overflow-hidden ${idx === 0 ? 'md:col-span-2' : ''}`}
              >
                <div className={`${idx === 0 ? 'h-64' : 'h-40'} w-full overflow-hidden relative`}>
                  {item.mediaUrl ? (
                    <img src={item.mediaUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-300">
                      <ImageIcon size={32} />
                    </div>
                  )}
                  <div className="absolute top-4 left-4">
                    <span className="bg-white/90 backdrop-blur shadow-sm text-primary text-[10px] font-bold uppercase px-3 py-1 rounded-full">
                      {item.type}
                    </span>
                  </div>
                </div>
                <div className="p-6">
                  <h4 className="font-bold text-lg mb-2 text-slate-800 line-clamp-2">{item.title}</h4>
                  <p className="text-sm text-slate-500 line-clamp-3 leading-relaxed mb-4">{item.content}</p>
                  <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <CalendarIcon size={12} /> {format(item.date, 'd MMM yyyy', { locale: es })}
                    </span>
                    <button className="text-secondary text-xs font-bold flex items-center gap-1 group">
                      Leer más <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-8">
          {/* Upcoming Events */}
          <div className="sleek-card p-6">
            <h3 className="text-lg font-bold mb-6 text-slate-800 border-b border-slate-50 pb-4">Agenda Escolar</h3>
            <div className="space-y-4">
              {events.map((event) => (
                <div key={event.id} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                  <div className="bg-slate-50 text-slate-800 flex flex-col items-center justify-center min-w-[55px] h-[55px] rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-bold text-primary uppercase">{format(new Date(event.date + 'T00:00:00'), 'MMM')}</span>
                    <span className="text-xl font-bold leading-none">{format(new Date(event.date + 'T00:00:00'), 'dd')}</span>
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800 line-clamp-1">{event.title}</p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1 font-mono uppercase">
                      <Clock size={10} /> {event.time}
                    </p>
                  </div>
                </div>
              ))}
              {events.length === 0 && <p className="text-center py-8 text-slate-400 italic text-xs">Sin eventos programados</p>}
            </div>
          </div>

          {/* Virtual Tour Promo */}
          <div 
             className="relative aspect-[4/5] rounded-[2rem] overflow-hidden bg-slate-900 group shadow-2xl cursor-pointer"
             onClick={() => setShowTour(true)}
           >
              <img 
                src="https://picsum.photos/seed/school-tour/600/800"
                className="w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-700" 
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                 <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                   <Play size={32} className="text-white fill-white ml-1" />
                 </div>
                 <h4 className="text-2xl font-bold text-white mb-2">Recorrido Virtual</h4>
                 <p className="text-white/60 text-sm mb-6">Conoce nuestras instalaciones desde la comodidad de tu hogar.</p>
                 <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-secondary">Iniciar Tour</span>
              </div>
          </div>
        </div>
      </div>

      {/* Normativa & Docs Section */}
      <section className="bg-slate-900 rounded-[3rem] p-8 md:p-16 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-5">
           <GlobeIcon size={300} />
        </div>
        
        <div className="relative z-10 flex flex-col lg:flex-row gap-12 items-center">
          <div className="flex-grow max-w-2xl">
            <span className="text-secondary font-bold text-xs uppercase tracking-[0.3em] mb-4 block">Recursos Oficiales</span>
            <h2 className="text-4xl font-bold mb-6">Documentación Institucional</h2>
            <p className="text-white/60 text-lg leading-relaxed mb-8">
              Accede a los documentos oficiales de la escuela, calendarios autorizados por la SEP y nuestro reglamento interno para mantenerte informado sobre la vida académica.
            </p>
            <div className="flex flex-wrap gap-4">
              <a 
                href={config?.sepCalendarUrl} 
                target="_blank" 
                className="bg-white text-primary px-6 py-3 rounded-xl font-bold text-sm hover:bg-secondary hover:text-white transition-all flex items-center gap-2"
              >
                <CalendarIcon size={18} /> Calendario SEP 25-26
              </a>
              <a 
                href={config?.schoolRulesUrl} 
                target="_blank" 
                className="bg-white/10 hover:bg-white/20 px-6 py-3 rounded-xl font-bold text-sm border border-white/10 transition-all flex items-center gap-2"
              >
                <FileText size={18} /> Reglamento Interno
              </a>
            </div>
          </div>
          
          <div className="w-full lg:w-96 grid grid-cols-1 gap-4">
             {[
               { title: 'Inscripciones', desc: 'Requisitos ciclo 2026', link: '#' },
               { title: 'Becas', desc: 'Convocatorias estatales', link: '#' },
               { title: 'Uniforme', desc: 'Guía oficial de vestimenta', link: '#' },
             ].map((item, i) => (
                <a key={i} href={item.link} className="bg-white/5 border border-white/10 p-5 rounded-2xl hover:bg-white/10 transition-colors flex items-center justify-between group">
                  <div>
                    <p className="font-bold text-sm">{item.title}</p>
                    <p className="text-[10px] text-white/40">{item.desc}</p>
                  </div>
                  <ChevronRight size={16} className="text-white/20 group-hover:text-secondary group-hover:translate-x-1 transition-all" />
                </a>
             ))}
          </div>
        </div>
      </section>

      {/* Videos Section / Modal Overlay */}
      <AnimatePresence>
        {showTour && config?.virtualTourUrl && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4"
            onClick={() => setShowTour(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-6xl aspect-video bg-black rounded-[2rem] overflow-hidden shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setShowTour(false)}
                className="absolute top-8 right-8 z-50 text-white/50 hover:text-white transition-colors p-3 bg-white/10 rounded-full backdrop-blur hover:bg-white/20"
              >
                <X size={28} />
              </button>
              <iframe 
                src={config.virtualTourUrl.replace('watch?v=', 'embed/')}
                className="w-full h-full"
                allowFullScreen
                title="Virtual Tour"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
