import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  Newspaper, Quote, Image as ImageIcon, Video, 
  FileText, Link as LinkIcon,
  Share2, Play, Twitter, Facebook, Copy, Check, X
} from 'lucide-react';
import { NewsItem } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getDirectLink, getYouTubeEmbedId } from '../lib/utils';
import { AnimatePresence } from 'motion/react';

import LoadingScreen from './LoadingScreen';

function ShareDropdown({ item, onClose }: { item: NewsItem, onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = window.location.origin + '?tab=noticias&newsId=' + item.id;
  const shareText = `Mira esta noticia: ${item.title}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const shareTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`, '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-2xl border border-slate-100 z-50 p-2 overflow-hidden"
    >
      <div className="flex justify-between items-center px-3 py-2 mb-1 border-b border-slate-50">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Compartir</span>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
          <X size={14} />
        </button>
      </div>
      <div className="space-y-1">
        <button 
          onClick={copyToClipboard}
          className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
        >
          {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
          {copied ? '¡Copiado!' : 'Copiar enlace'}
        </button>
        <button 
          onClick={shareFacebook}
          className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
        >
          <Facebook size={14} className="text-[#1877F2]" />
          Facebook
        </button>
        <button 
          onClick={shareTwitter}
          className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
        >
          <Twitter size={14} className="text-[#1DA1F2]" />
          Twitter
        </button>
      </div>
    </motion.div>
  );
}

export default function NewsView() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sharingId, setSharingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && news.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const newsId = params.get('newsId');
      if (newsId) {
        const element = document.getElementById(`news-${newsId}`);
        if (element) {
          setTimeout(() => {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 800);
        }
      }
    }
  }, [loading, news]);

  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() } as NewsItem)));
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'news', auth));
    return () => unsub();
  }, []);

  if (loading) return <LoadingScreen />;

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
            id={`news-${item.id}`}
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            className="relative"
          >
            {/* Timeline dot */}
            <div className="absolute -left-[41px] top-0 w-4 h-4 rounded-full border-4 border-white bg-secondary shadow-sm"></div>
            
            <div 
              className="sleek-card cursor-pointer hover:shadow-xl transition-shadow"
              onClick={() => {
                if (item.externalLink && item.externalLink.trim() !== '') {
                  const url = item.externalLink.startsWith('http') ? item.externalLink : `https://${item.externalLink}`;
                  window.open(url, '_blank');
                }
              }}
            >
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
                  {getYouTubeEmbedId(item.mediaUrl) ? (
                    <div className="aspect-video">
                      <iframe
                        src={`https://www.youtube.com/embed/${getYouTubeEmbedId(item.mediaUrl)}`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        title={item.title}
                      />
                    </div>
                  ) : (
                    <img src={getDirectLink(item.mediaUrl)} className="w-full max-h-[400px] object-cover" referrerPolicy="no-referrer" />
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
                <div className="relative ml-auto">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setSharingId(sharingId === item.id ? null : item.id!);
                    }}
                    className={`flex items-center gap-2 transition-colors ${sharingId === item.id ? 'text-primary' : 'text-slate-400 hover:text-primary'}`}
                  >
                    <Share2 size={14} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Compartir</span>
                  </button>
                  <AnimatePresence>
                    {sharingId === item.id && (
                      <ShareDropdown 
                        item={item} 
                        onClose={() => setSharingId(null)} 
                      />
                    )}
                  </AnimatePresence>
                </div>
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
