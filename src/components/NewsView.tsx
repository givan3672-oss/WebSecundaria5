import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  Newspaper, Quote, Image as ImageIcon, Video, 
  FileText, Link as LinkIcon,
  Share2, Play
} from 'lucide-react';
import { NewsItem } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function NewsView() {
  const [news, setNews] = useState<NewsItem[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() } as NewsItem)));
    });
    return () => unsub();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-12"
    >
      <div className="text-center">
        <h2 className="text-3xl font-bold mb-2">Noticias e Institucional</h2>
        <p className="text-slate-500">Mantente al día con los comunicados y eventos de nuestra comunidad.</p>
      </div>

      <div className="relative border-l-2 border-slate-200 ml-4 pl-8 space-y-12">
        {news.map((item, index) => (
          <motion.div 
            key={item.id}
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            className="relative"
          >
            {/* Timeline dot */}
            <div className="absolute -left-[41px] top-0 w-4 h-4 rounded-full border-4 border-white bg-secondary shadow-sm"></div>
            
            <div className="sleek-card">
              <div className="flex justify-between items-start mb-4">
                 <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-slate-100 rounded text-slate-500">
                    {item.type}
                 </span>
                 <time className="text-[10px] font-bold text-slate-400 uppercase">
                    {format(item.date, "d 'de' MMMM, yyyy", { locale: es })}
                 </time>
              </div>

              <h3 className="text-xl font-bold mb-3">{item.title}</h3>
              
              {item.mediaUrl && (
                <div className="mb-6 rounded-xl overflow-hidden border">
                  {item.type === 'video' ? (
                     <div className="aspect-video relative group cursor-pointer" onClick={() => window.open(item.mediaUrl, '_blank')}>
                        {item.mediaUrl.includes('v=') && (
                          <img src={`https://img.youtube.com/vi/${item.mediaUrl.split('v=')[1]}/hqdefault.jpg`} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                           <div className="w-12 h-12 bg-white text-primary rounded-full shadow-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Play size={24} className="ml-1" />
                           </div>
                        </div>
                     </div>
                  ) : (
                    <img src={item.mediaUrl} className="w-full max-h-[400px] object-cover" referrerPolicy="no-referrer" />
                  )}
                </div>
              )}

              <p className="text-slate-600 text-sm leading-relaxed mb-6 whitespace-pre-wrap">
                {item.content}
              </p>

              <div className="pt-6 border-t border-slate-50 flex flex-wrap gap-4">
                {item.externalLink && (
                  <a 
                    href={item.externalLink} 
                    target="_blank" 
                    className="flex items-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors"
                  >
                    <LinkIcon size={14} /> Leer más en fuente
                  </a>
                )}
                {item.type === 'pdf' && (
                  <button className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors">
                    <FileText size={14} /> Ver Documento PDF
                  </button>
                )}
                <button className="flex items-center gap-2 ml-auto text-slate-400 hover:text-primary transition-colors">
                  <Share2 size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Compartir</span>
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {news.length === 0 && (
          <div className="text-center py-24 bg-white rounded-2xl border-2 border-dashed">
            <Newspaper className="mx-auto w-12 h-12 text-gray-200 mb-4" />
            <p className="text-gray-400">No hay noticias publicadas en este momento.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
