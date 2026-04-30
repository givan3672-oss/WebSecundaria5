import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  Users, Image as ImageIcon, Video, FileText, 
  Calendar, Search, Filter, Play, ChevronRight, Download, X,
  ZoomIn, ZoomOut, RotateCcw, ChevronLeft, Check, Loader2
} from 'lucide-react';
import { StudentLifeItem, GalleryImage } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getDirectLink } from '../lib/utils';
import { Document, Page, pdfjs } from 'react-pdf';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

import LoadingScreen from './LoadingScreen';

// Component to render PDF cover thumbnail
function PdfThumbnail({ url }: { url: string }) {
  const thumbnailUrl = getDirectLink(url, 'thumbnail');

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-50 overflow-hidden relative group">
      <img 
        src={thumbnailUrl} 
        alt="PDF cover" 
        className="w-full h-full object-cover shadow-2xl group-hover:scale-105 transition-transform duration-500"
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={(e) => {
          // Fallback if LH3 fails
          (e.target as HTMLImageElement).parentElement?.classList.add('bg-slate-200');
          (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0xNCAydkg2YTIgMiAwIDAgMC0yIDJ2MTZhMiAyIDAgMCAwIDIgMmgxMmEyIDIgMCAwIDAgMi0yVjhoLTR6Ii8+PHBvbHlsaW5lIHBvaW50cz0iMTQgMiAxNCA4IDIwIDgiLz48L3N2Zz4=';
        }}
      />
      <div className="absolute inset-0 bg-black/5" />
    </div>
  );
}

export default function StudentLifeView() {
  const [items, setItems] = useState<StudentLifeItem[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'pdf'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<StudentLifeItem | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<StudentLifeItem | null>(null);

  // PDF Viewer State
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  
  // Download feedback state
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let itemsLoaded = false;
    let galleryLoaded = false;

    const checkLoading = () => {
      if (itemsLoaded && galleryLoaded) setLoading(false);
    };

    const q = query(collection(db, 'student_life'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as StudentLifeItem)));
      itemsLoaded = true;
      checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'student_life', auth));

    const gq = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'));
    const gunsub = onSnapshot(gq, (snap) => {
      setGallery(snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryImage)));
      galleryLoaded = true;
      checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'gallery', auth));

    return () => {
      unsub();
      gunsub();
    };
  }, []);

  const filteredItems = items.filter(item => {
    const matchesFilter = filter === 'all' || item.type === filter;
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                         item.description.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleDownloadFile = async (url: string, filename: string, id: string) => {
    setDownloadingId(id);
    window.open(url, '_blank');
    
    // Reset feedback after 2 seconds
    setTimeout(() => {
      setDownloadingId(null);
    }, 2000);
  };

  const onPdfLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1);
    setScale(1.0);
  };

  if (loading) return <LoadingScreen />;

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

      {gallery.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between border-l-4 border-secondary pl-4 py-1">
             <div>
               <h3 className="text-xl font-bold">Galería de Momentos</h3>
               <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Nuestra esencia en imágenes</p>
             </div>
             <button 
               onClick={() => {
                 const params = new URLSearchParams(window.location.search);
                 params.set('tab', 'galeria');
                 window.history.pushState({}, '', `${window.location.pathname}?${params.toString()}`);
                 window.dispatchEvent(new Event('popstate'));
               }}
               className="text-primary text-xs font-bold flex items-center gap-1 hover:gap-2 transition-all"
             >
               Ver Galería Completa <ChevronRight size={14} />
             </button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {gallery.slice(0, 5).map((img) => (
              <motion.div 
                key={img.id}
                whileHover={{ scale: 1.02 }}
                className="relative aspect-square rounded-2xl overflow-hidden shadow-sm group cursor-pointer"
              >
                <img 
                  src={getDirectLink(img.url)} 
                  alt={img.caption} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                {img.caption && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-4">
                    <p className="text-white text-[11px] leading-tight font-medium translate-y-2 group-hover:translate-y-0 transition-transform">
                      {img.caption}
                    </p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </section>
      )}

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
              onClick={() => {
                if (item.type === 'video') {
                  setSelectedVideo(item);
                } else if (item.type === 'pdf') {
                  setSelectedPdf(item);
                }
              }}
            >
              <div className={`relative aspect-video rounded-lg overflow-hidden mb-4 bg-slate-100 cursor-pointer`}>
                {item.type === 'image' && (
                  <img src={getDirectLink(item.url)} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                )}
                {item.type === 'video' && (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <Play size={40} className="text-white opacity-50" />
                    {item.url.includes('v=') && (
                      <img src={`https://img.youtube.com/vi/${item.url.split('v=')[1]}/hqdefault.jpg`} className="absolute inset-0 w-full h-full object-cover opacity-60" referrerPolicy="no-referrer" />
                    )}
                  </div>
                )}
                {item.type === 'pdf' && (
                  <PdfThumbnail url={item.url} />
                )}
                <div className="absolute top-2 right-2">
                  <span className={`bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-[10px] font-bold uppercase shadow-sm ${item.type === 'pdf' ? 'text-red-600' : 'text-primary'}`}>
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
                    onClick={(e) => { e.stopPropagation(); handleDownloadFile(item.url, item.title, item.id); }}
                    className={`text-xs font-bold flex items-center gap-1 transition-all ${
                      downloadingId === item.id ? 'text-green-500' : 'text-primary hover:gap-2'
                    }`}
                    disabled={downloadingId === item.id}
                  >
                    {downloadingId === item.id ? (
                      <>Descargado <Check size={14} className="animate-in zoom-in" /></>
                    ) : (
                      <>
                        Descargar {item.type === 'video' ? 'Video' : item.type === 'pdf' ? 'Archivo' : 'Imagen'}
                        <Download size={14} />
                      </>
                    )}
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

      <AnimatePresence>
        {selectedVideo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedVideo(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-4xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/5"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedVideo(null)}
                className="absolute top-4 right-4 z-50 text-white/50 hover:text-white transition-colors p-2 bg-white/10 rounded-full backdrop-blur hover:bg-white/20"
              >
                <X size={24} />
              </button>
              
              {selectedVideo.url.includes('v=') || selectedVideo.url.includes('youtu.be') ? (
                <iframe 
                  src={`https://www.youtube.com/embed/${selectedVideo.url.split('v=')[1]?.split('&')[0] || selectedVideo.url.split('/').pop()}`}
                  className="w-full h-full"
                  allowFullScreen
                  autoFocus
                ></iframe>
              ) : (
                <video 
                  src={getDirectLink(selectedVideo.url)} 
                  controls 
                  className="w-full h-full"
                  autoPlay
                />
              )}

              <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
                <h4 className="text-white font-bold text-lg">{selectedVideo.title}</h4>
                <p className="text-white/70 text-xs mt-1">{selectedVideo.description}</p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {selectedPdf && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
            onClick={() => setSelectedPdf(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-6xl h-[90vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 md:p-6 bg-white border-b border-slate-100 flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center">
                       <FileText size={20} />
                    </div>
                    <div>
                       <h4 className="text-sm font-bold text-slate-900 line-clamp-1 max-w-[200px] md:max-w-md">{selectedPdf.title}</h4>
                       <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black">Página {pageNumber} de {numPages || '...'}</p>
                    </div>
                 </div>

                 {/* Pagination Controls */}
                 <div className="hidden md:flex items-center gap-4 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                    <button 
                      disabled={pageNumber <= 1}
                      onClick={() => setPageNumber(prev => Math.max(prev - 1, 1))}
                      className="p-2 text-slate-400 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white rounded-lg transition-all"
                    >
                       <ChevronLeft size={20} />
                    </button>
                    <span className="text-[11px] font-bold text-slate-600 px-2 min-w-[60px] text-center">
                       {pageNumber} / {numPages}
                    </span>
                    <button 
                      disabled={pageNumber >= numPages}
                      onClick={() => setPageNumber(prev => Math.min(prev + 1, numPages))}
                      className="p-2 text-slate-400 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white rounded-lg transition-all"
                    >
                       <ChevronRight size={20} />
                    </button>
                 </div>

                 {/* Zoom & Action Controls */}
                 <div className="flex items-center gap-2">
                    <div className="hidden md:flex items-center gap-1 mr-2 px-2 border-r border-slate-100">
                       <button onClick={() => setScale(prev => Math.max(prev - 0.2, 0.5))} className="p-2 text-slate-400 hover:text-primary transition-colors"><ZoomOut size={18} /></button>
                       <button onClick={() => setScale(1.0)} className="p-2 text-slate-400 hover:text-primary transition-colors"><RotateCcw size={18} /></button>
                       <button onClick={() => setScale(prev => Math.min(prev + 0.2, 3.0))} className="p-2 text-slate-400 hover:text-primary transition-colors"><ZoomIn size={18} /></button>
                    </div>
                    <button 
                      onClick={() => handleDownloadFile(selectedPdf.url, selectedPdf.title, selectedPdf.id)}
                      className={`p-2 transition-all flex items-center gap-2 ${
                        downloadingId === selectedPdf.id ? 'text-green-500' : 'text-slate-400 hover:text-primary'
                      }`}
                      title="Descargar PDF"
                      disabled={downloadingId === selectedPdf.id}
                    >
                      {downloadingId === selectedPdf.id ? (
                        <>
                          <Check size={20} className="animate-in zoom-in" />
                          <span className="text-[10px] font-bold uppercase hidden md:inline animate-in fade-in slide-in-from-right-1">Descargado</span>
                        </>
                      ) : (
                        <Download size={20} />
                      )}
                    </button>
                    <button 
                      onClick={() => setSelectedPdf(null)}
                      className="w-10 h-10 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-xl flex items-center justify-center transition-all"
                    >
                      <X size={20} />
                    </button>
                 </div>
              </div>

              {/* Main PDF Content */}
              <div className="flex-grow bg-slate-100 relative overflow-auto flex justify-center p-4 md:p-8 scroll-smooth">
                <Document
                  file={getDirectLink(selectedPdf.url, 'pdf')}
                  onLoadSuccess={onPdfLoadSuccess}
                  loading={
                    <div className="flex flex-col items-center justify-center p-20 text-slate-400">
                       <FileText size={48} className="animate-bounce mb-4 opacity-20" />
                       <span className="text-xs font-bold uppercase tracking-widest animate-pulse">Cargando Documento...</span>
                    </div>
                  }
                >
                  <Page 
                    pageNumber={pageNumber} 
                    scale={scale} 
                    className="shadow-2xl rounded-sm"
                    loading={<div className="w-[600px] h-[800px] bg-white animate-pulse" />}
                  />
                </Document>
              </div>

              {/* Mobile Pagination (sticky bottom) */}
              <div className="md:hidden p-4 bg-white border-t border-slate-100 flex items-center justify-between">
                <button 
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber(prev => Math.max(prev - 1, 1))}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-900 rounded-xl text-xs font-bold disabled:opacity-30"
                >
                  <ChevronLeft size={16} /> Anterior
                </button>
                <button 
                  disabled={pageNumber >= numPages}
                  onClick={() => setPageNumber(prev => Math.min(prev + 1, numPages))}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-900 rounded-xl text-xs font-bold disabled:opacity-30"
                >
                  Siguiente <ChevronRight size={16} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
