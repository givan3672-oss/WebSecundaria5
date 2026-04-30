import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  ArrowRight, Play, Calendar as CalendarIcon,
  MapPin, Clock, FileText, ExternalLink,
  ChevronRight, Award, Zap, Globe as GlobeIcon, Users, Newspaper, Facebook,
  Image as ImageIcon, Home, BookOpen, X, Download, Upload, HelpCircle, AlertTriangle, Info
} from 'lucide-react';
import { SchoolEvent, NewsItem, SchoolConfig, FAQ, AlertBanner } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getDirectLink, getDirectViewLink, getYouTubeEmbedId } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { auth } from '../firebase';

import LoadingScreen from './LoadingScreen';

export default function PublicHome({ onNavigate, isAdmin }: { onNavigate: (tab: string) => void, isAdmin?: boolean }) {
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [config, setConfig] = useState<SchoolConfig | null>(null);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [alerts, setAlerts] = useState<AlertBanner[]>([]);
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [showTour, setShowTour] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qEvents = query(collection(db, 'events'), orderBy('date', 'asc'), limit(3));
    const qNews = query(collection(db, 'news'), orderBy('date', 'desc'), limit(3));
    const qFaqs = query(collection(db, 'faqs'));
    const qAlerts = query(collection(db, 'alerts'));
    
    let loadedCount = 0;
    const totalToLoad = 5;

    const checkLoading = () => {
      loadedCount++;
      if (loadedCount >= totalToLoad) setLoading(false);
    };

    const unsubEvents = onSnapshot(qEvents, (snap) => {
      setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() } as SchoolEvent)));
      if (loading) checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'events', auth));

    const unsubNews = onSnapshot(qNews, (snap) => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() } as NewsItem)));
      if (loading) checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'news', auth));

    const unsubConfig = onSnapshot(doc(db, 'config', 'general'), (doc) => {
      if (doc.exists()) setConfig(doc.data() as SchoolConfig);
      if (loading) checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.GET, 'config/general', auth));

    const unsubFaqs = onSnapshot(qFaqs, (snap) => {
      setFaqs(snap.docs.map(d => ({ id: d.id, ...d.data() } as FAQ)));
      if (loading) checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'faqs', auth));

    const unsubAlerts = onSnapshot(qAlerts, (snap) => {
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() } as AlertBanner)));
      if (loading) checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'alerts', auth));

    return () => { unsubEvents(); unsubNews(); unsubConfig(); unsubFaqs(); unsubAlerts(); };
  }, []);

  // Image upload logic removed.

  if (loading) return <LoadingScreen />;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-16"
    >
      {/* Alert Banners */}
      {alerts.filter(a => a.isActive).length > 0 && (
        <div className="space-y-3">
          {alerts.filter(a => a.isActive).map(alert => (
            <motion.div initial={{y: -10, opacity: 0}} animate={{y: 0, opacity: 1}} key={alert.id} className={`p-4 rounded-2xl flex items-center gap-3 shadow-lg ${alert.type === 'danger' ? 'bg-red-500 text-white' : alert.type === 'warning' ? 'bg-amber-500 text-white' : 'bg-blue-500 text-white'}`}>
               <AlertTriangle size={20} className="shrink-0" />
               <p className="font-bold text-sm tracking-wide">{alert.message}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-primary rounded-br-[6rem] shadow-xl min-h-[600px] flex items-center">
        {/* Background Layer */}
        <div className="absolute inset-0 z-0">
          {config?.heroImageUrl && getYouTubeEmbedId(config.heroImageUrl) ? (
            <div className="absolute inset-0 pointer-events-none scale-105 origin-center">
              <iframe
                className="w-full h-full object-cover"
                src={`https://www.youtube.com/embed/${getYouTubeEmbedId(config.heroImageUrl)}?autoplay=1&mute=1&loop=1&playlist=${getYouTubeEmbedId(config.heroImageUrl)}&controls=0&showinfo=0&rel=0&enablejsapi=1&modestbranding=1`}
                allow="autoplay; encrypted-media"
                title="Hero Background"
              />
            </div>
          ) : config?.heroImageUrl ? (
            <img 
              src={getDirectLink(config.heroImageUrl)} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              alt="Hero background"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-slate-900"></div>
          )}
          {/* Overlay to ensure text readability */}
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"></div>
        </div>

        <div className="relative w-full max-w-7xl mx-auto px-8 py-20 lg:py-32 flex items-center z-10">
          
          {/* Left Column: Text */}
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.8, ease: "easeOut" }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 bg-white/10 text-[#FBBF24] backdrop-blur-sm px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-8 border border-white/10">
              <span className="text-sm">✨</span> {config?.heroBadge || 'CICLO ESCOLAR 2025-2026'}
            </div>
            
            <h1 
              className="text-5xl md:text-7xl font-serif font-black text-white leading-tight mb-8 drop-shadow-lg"
              dangerouslySetInnerHTML={{ __html: config?.heroTitle || 'Formando líderes del mañana' }}
            />
            
            <p className="text-white/95 text-lg md:text-xl mb-10 max-w-lg leading-relaxed font-semibold drop-shadow-md">
              {config?.heroSubtitle || 'Un espacio educativo donde cada estudiante descubre su potencial a través del conocimiento, los valores y la innovación.'}
            </p>
            
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => {
                  const link = config?.heroPrimaryBtnLink || 'vida';
                  if (link.startsWith('http')) {
                    window.open(link, '_blank');
                  } else {
                    onNavigate(link);
                  }
                }}
                className="bg-secondary hover:bg-secondary/90 text-white px-8 py-4 rounded-xl font-bold transition-all flex items-center gap-3 shadow-lg hover:scale-105"
              >
                <Users size={20} /> {config?.heroPrimaryBtnText || 'Vida Estudiantil'}
              </button>
              <button 
                onClick={() => {
                  const link = config?.heroSecondaryBtnLink || 'tour';
                  if (link === 'tour') {
                    setShowTour(true);
                  } else if (link.startsWith('http')) {
                    window.open(link, '_blank');
                  } else {
                    onNavigate(link);
                  }
                }}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-md px-8 py-4 rounded-xl font-bold transition-all flex items-center gap-3 hover:scale-105"
              >
                <Play size={20} /> {(!config?.heroSecondaryBtnText || config.heroSecondaryBtnText.includes('http')) ? 'Bienvenidos' : config.heroSecondaryBtnText}
              </button>
            </div>

          </motion.div>
        </div>
      </section>

      {/* Quick Access Stats / Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto px-4 md:px-8 -mt-10 relative z-20">
        {(config?.quickLinks && config.quickLinks.length > 0 ? config.quickLinks : [
          { title: 'Noticias', subtitle: 'Novedades', icon: 'Newspaper', link: 'noticias', color: 'bg-red-50 text-red-500' },
          { title: 'Eventos', subtitle: 'Agenda escolar', icon: 'Calendar', link: 'noticias', color: 'bg-yellow-50 text-yellow-600' },
          { title: 'Calendario SEP', subtitle: 'Ciclo oficial', icon: 'Calendar', link: 'sep', color: 'bg-blue-50 text-blue-600' },
          { title: 'Reglamento', subtitle: 'Normativa', icon: 'FileText', link: 'rules', color: 'bg-emerald-50 text-emerald-600' },
        ]).map((linkInfo, i) => {
           let IconComponent = Newspaper;
           if (linkInfo.icon === 'Calendar') IconComponent = CalendarIcon;
           if (linkInfo.icon === 'FileText') IconComponent = FileText;
           if (linkInfo.icon === 'Users') IconComponent = Users;
           if (linkInfo.icon === 'Info') IconComponent = Info;
           if (linkInfo.icon === 'Link') IconComponent = ExternalLink;
           if (linkInfo.icon === 'Play') IconComponent = Play;
           
           const [bgBox, iconColor] = linkInfo.color.split(' ');

           return (
             <div key={i} className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-200/50 hover:-translate-y-1 transition-all border border-slate-100 flex flex-col items-start gap-4 cursor-pointer" onClick={() => {
               const target = linkInfo.link.toLowerCase();
               if(target.startsWith('http')) {
                  window.open(getDirectViewLink(linkInfo.link), '_blank');
               } else if (target === 'sep') {
                  if (config?.sepCalendarUrl) window.open(getDirectViewLink(config.sepCalendarUrl), '_blank');
                  else onNavigate('sep');
               } else if (target === 'rules') {
                  if (config?.schoolRulesUrl) window.open(getDirectViewLink(config.schoolRulesUrl), '_blank');
                  else onNavigate('rules');
               } else if (['noticias', 'vida', 'admin', 'login', 'contacto'].includes(target)) {
                  onNavigate(target);
               }
             }}>
                <div className={`p-4 rounded-xl ${bgBox || 'bg-slate-100'}`}>
                   <IconComponent size={24} className={iconColor || 'text-slate-600'} />
                </div>
                <div>
                   <h3 className="font-extrabold text-slate-800 text-lg mb-1">{linkInfo.title}</h3>
                   <p className="text-sm font-medium text-slate-500">{linkInfo.subtitle}</p>
                </div>
             </div>
           );
        })}
      </section>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto px-4 md:px-8 mt-12">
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
              <motion.div 
                key={item.id} 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className={`sleek-card group overflow-hidden cursor-pointer hover:shadow-xl transition-all ${idx === 0 ? 'md:col-span-2' : ''}`}
                onClick={() => {
                  if (item.externalLink && item.externalLink.trim() !== '') {
                    const url = item.externalLink.startsWith('http') ? item.externalLink : `https://${item.externalLink}`;
                    window.open(url, '_blank');
                  } else {
                    onNavigate('noticias');
                  }
                }}
              >

                <div className={`${idx === 0 ? 'h-64' : 'h-40'} w-full overflow-hidden relative`}>
                  {item.mediaUrl && getYouTubeEmbedId(item.mediaUrl) ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${getYouTubeEmbedId(item.mediaUrl)}`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={item.title}
                    />
                  ) : item.mediaUrl ? (
                    <img src={getDirectLink(item.mediaUrl)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-300">
                      <ImageIcon size={32} />
                    </div>
                  )}
                  <div className="absolute top-4 left-4 pointer-events-none">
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
                    <button 
                      className="text-secondary text-xs font-bold flex items-center gap-1 group"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (item.externalLink && item.externalLink.trim() !== '') {
                          const url = item.externalLink.startsWith('http') ? item.externalLink : `https://${item.externalLink}`;
                          window.open(url, '_blank');
                        } else {
                          onNavigate('noticias');
                        }
                      }}
                    >
                      Leer más <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </motion.div>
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

          {/* Nuestra Comunidad (Moved from Hero) */}
          <div className="relative rounded-[2rem] overflow-hidden shadow-2xl aspect-[4/3] border border-slate-100 bg-white group">
            <img 
              src={getDirectLink(config?.heroStudentsImageUrl) || "https://images.unsplash.com/photo-1523050853064-0744040da5b9?auto=format&fit=crop&q=80&w=1000"} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              referrerPolicy="no-referrer"
              alt="Estudiantes"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/10 to-transparent"></div>
            <div className="absolute bottom-0 left-0 w-full p-6">
                <div className="flex items-center gap-2 text-white font-serif font-black text-lg mb-2">
                  <div className="p-1.5 bg-yellow-400 rounded-lg text-slate-900">
                    <BookOpen size={16} />
                  </div>
                  Nuestra comunidad
                </div>
                <p className="text-white/80 text-[10px] leading-relaxed max-w-xs font-medium">
                  Somos una institución comprometida con la excelencia académica, la formación integral y el desarrollo humano de nuestros estudiantes.
                </p>
            </div>
          </div>
        </div>
      </div>

      {/* Normativa & Docs Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 mt-12 mb-12">
        <div className="bg-slate-900 rounded-[3rem] p-8 md:p-16 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 opacity-5">
             <GlobeIcon size={300} />
          </div>
          
          <div className="relative z-10 flex flex-col lg:flex-row gap-12 items-center">
            <div className="flex-grow max-w-2xl">
              <span className="text-secondary font-bold text-xs uppercase tracking-[0.3em] mb-4 block">Recursos Oficiales</span>
              <h2 className="text-4xl font-bold mb-6 font-serif">Documentación Institucional</h2>
              <p className="text-white/60 text-lg leading-relaxed mb-8">
                Accede a los documentos oficiales de la escuela, calendarios autorizados por la SEP y nuestro reglamento interno para mantenerte informado sobre la vida académica.
              </p>
              <div className="flex flex-wrap gap-4">
                <a 
                  href={config?.sepCalendarUrl} 
                  target="_blank" 
                  className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold text-sm hover:bg-slate-100 transition-all flex items-center gap-2"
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
                 { title: 'Inscripciones', desc: 'Requisitos ciclo 2026', link: config?.inscriptionsUrl || '#' },
                 { title: 'Becas', desc: 'Convocatorias y apoyo', link: config?.scholarshipsUrl || '#' },
                 { title: 'Uniforme', desc: 'Guía y vista oficial', link: config?.uniformPdfUrl || config?.uniformImageUrl || '#' },
                 ...(config?.customLinkName && config.customLinkUrl ? [{ title: config.customLinkName, desc: 'Enlace externo', link: config.customLinkUrl }] : [])
               ].map((item, i) => (
                  <a key={i} href={item.link} target={item.link !== '#' ? "_blank" : undefined} className="bg-white/5 border border-white/10 p-5 rounded-2xl hover:bg-white/10 transition-colors flex items-center justify-between group">
                    <div>
                      <p className="font-bold text-sm">{item.title}</p>
                      <p className="text-[10px] text-white/40">{item.desc}</p>
                    </div>
                    <ChevronRight size={16} className="text-white/20 group-hover:text-white group-hover:translate-x-1 transition-all" />
                  </a>
               ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-8 mb-20">
          <div className="bg-white rounded-[3rem] p-8 md:p-16 border border-slate-100 shadow-sm">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-secondary font-bold text-xs uppercase tracking-[0.3em] mb-4 flex justify-center items-center gap-2">
              <HelpCircle size={16}/> Dudas Comunes
            </span>
            <h2 className="text-3xl font-bold text-slate-800">Preguntas Frecuentes</h2>
          </div>
          
          <div className="max-w-3xl mx-auto space-y-4">
            {faqs.map(faq => (
              <div 
                key={faq.id} 
                className="bg-white border text-sm border-slate-200 rounded-2xl overflow-hidden cursor-pointer selection:bg-none hover:border-slate-300 transition-colors"
                onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id!)}
              >
                <div className="p-6 flex items-center justify-between font-bold text-slate-800">
                  {faq.question}
                  <ChevronRight size={18} className={`text-slate-400 transition-transform flex-shrink-0 ml-4 ${expandedFaq === faq.id ? 'rotate-90' : ''}`} />
                </div>
                <AnimatePresence>
                  {expandedFaq === faq.id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }} 
                      animate={{ height: 'auto', opacity: 1 }} 
                      exit={{ height: 0, opacity: 0 }}
                    >
                      <div className="px-6 pb-6 text-slate-500 whitespace-pre-wrap leading-relaxed border-t border-slate-50 pt-4">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
          </div>
        </section>
      )}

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
              {config.virtualTourUrl.includes('youtube.com') || config.virtualTourUrl.includes('youtu.be') ? (
                <iframe 
                  src={config.virtualTourUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                  className="w-full h-full"
                  allowFullScreen
                  title="Virtual Tour"
                />
              ) : config.virtualTourUrl.includes('drive.google.com') ? (
                <iframe 
                   src={config.virtualTourUrl.replace('/view', '/preview').replace('/edit', '/preview')}
                   className="w-full h-full"
                   allowFullScreen
                   title="Virtual Tour"
                />
              ) : (
                <video 
                  src={getDirectLink(config.virtualTourUrl)} 
                  controls 
                  className="w-full h-full" 
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
