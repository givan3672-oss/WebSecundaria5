import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  Users, Image as ImageIcon, Video, FileText, 
  Calendar, Search, Filter, Play, ChevronRight
} from 'lucide-react';
import { StudentLifeItem } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function StudentLifeView() {
  const [items, setItems] = useState<StudentLifeItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'pdf'>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'student_life'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as StudentLifeItem)));
    });
    return () => unsub();
  }, []);

  const filteredItems = items.filter(item => {
    const matchesFilter = filter === 'all' || item.type === filter;
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                         item.description.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold mb-2">Vida Estudiantil</h2>
          <p className="text-slate-500 max-w-lg">Explora las actividades, eventos y logros de nuestra comunidad escolar.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Buscar actividad..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all w-64"
            />
          </div>
          <div className="flex bg-white p-1 rounded-lg border border-slate-200">
            {[
              { id: 'all', label: 'Todos', icon: Filter },
              { id: 'image', label: 'Fotos', icon: ImageIcon },
              { id: 'video', label: 'Videos', icon: Video },
              { id: 'pdf', label: 'PDFs', icon: FileText },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id as any)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  filter === f.id ? 'bg-primary text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <f.icon size={14} />
                <span className="hidden sm:inline">{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => (
            <motion.div 
              key={item.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="sleek-card group overflow-hidden"
            >
              <div className="relative aspect-video rounded-lg overflow-hidden mb-4 bg-slate-100">
                {item.type === 'image' && (
                  <img src={item.url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                )}
                {item.type === 'video' && (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <Play size={40} className="text-white opacity-50" />
                    {item.url.includes('v=') && (
                      <img src={`https://img.youtube.com/vi/${item.url.split('v=')[1]}/hqdefault.jpg`} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                    )}
                  </div>
                )}
                {item.type === 'pdf' && (
                  <div className="w-full h-full flex items-center justify-center bg-red-50">
                    <FileText size={48} className="text-red-400" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <span className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-[10px] font-bold text-primary uppercase shadow-sm">
                    {item.type}
                  </span>
                </div>
              </div>

              <div className="flex-grow flex flex-col">
                <span className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">
                  {format(item.createdAt, 'dd MMMM, yyyy', { locale: es })}
                </span>
                <h3 className="text-lg font-bold mb-2 group-hover:text-secondary transition-colors line-clamp-1">{item.title}</h3>
                <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed mb-4">
                  {item.description}
                </p>
                
                <div className="mt-auto pt-4 border-t border-slate-50 flex justify-between items-center">
                  <button 
                    className="text-primary text-xs font-bold flex items-center gap-1 hover:gap-2 transition-all"
                    onClick={() => window.open(item.url, '_blank')}
                  >
                    {item.type === 'video' ? 'Ver Video' : item.type === 'pdf' ? 'Descargar Archivo' : 'Ver Imagen'}
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filteredItems.length === 0 && (
          <div className="col-span-full py-24 text-center">
            <p className="text-slate-400 italic">No se encontraron resultados para tu búsqueda.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
