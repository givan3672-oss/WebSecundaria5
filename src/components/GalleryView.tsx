import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  ImageIcon, Search, Video, FileText, 
  X, ChevronLeft, ChevronRight, Play,
  Download, ArrowLeft, Maximize2,
  SortDesc, SortAsc, ZoomIn, ZoomOut, RotateCcw,
  Check, Loader2
} from 'lucide-react';
import { GalleryImage, StudentLifeItem } from '../types';
import { getDirectLink, getYouTubeEmbedId, getVimeoEmbedId } from '../lib/utils';
import LoadingScreen from './LoadingScreen';
import { Document, Page, pdfjs } from 'react-pdf';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

type MixedMedia = {
  id: string;
  url: string;
  type: 'image' | 'video' | 'pdf';
  title?: string;
  description?: string;
  createdAt: number;
};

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

export default function GalleryView() {
  const [media, setMedia] = useState<MixedMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'all' | 'image' | 'video' | 'pdf'>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedPdf, setSelectedPdf] = useState<MixedMedia | null>(null);
  
  // PDF Viewer State
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  
  // Download feedback state
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  
  // Viewer state
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    let galleryLoaded = false;
    let studentLifeLoaded = false;
    let localMedia: MixedMedia[] = [];

    const handleLoaded = (data: MixedMedia[], source: string) => {
      localMedia = [...localMedia.filter(m => !m.id.startsWith(source)), ...data];
      
      if (source === 'gallery') galleryLoaded = true;
      if (source === 'student_life') studentLifeLoaded = true;
      
      if (galleryLoaded && studentLifeLoaded) {
        setMedia([...localMedia]);
        setLoading(false);
      }
    };

    const unsubGallery = onSnapshot(query(collection(db, 'gallery'), orderBy('createdAt', 'desc')), (snap) => {
      const data: MixedMedia[] = snap.docs.map(d => ({
        id: `gallery_${d.id}`,
        url: d.data().url,
        type: d.data().type || 'image',
        title: d.data().title || d.data().caption,
        description: d.data().description || '',
        createdAt: d.data().createdAt || 0
      }));
      handleLoaded(data, 'gallery');
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'gallery', auth));

    const unsubStudentLife = onSnapshot(query(collection(db, 'student_life'), orderBy('createdAt', 'desc')), (snap) => {
      const data: MixedMedia[] = snap.docs.map(d => ({
        id: `life_${d.id}`,
        url: d.data().url,
        type: d.data().type,
        title: d.data().title,
        description: d.data().description,
        createdAt: d.data().createdAt || 0
      }));
      handleLoaded(data, 'student_life');
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'student_life', auth));

    return () => {
      unsubGallery();
      unsubStudentLife();
    };
  }, []);

  const filteredAndSortedMedia = [...media].filter(m => {
    const matchesCategory = activeCategory === 'all' || m.type === activeCategory;
    const matchesSearch = (m.title?.toLowerCase().includes(search.toLowerCase()) || 
                          m.description?.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  }).sort((a, b) => {
    return sortOrder === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt;
  });

  const viewerMedia = filteredAndSortedMedia.filter(m => m.type !== 'pdf');
  const currentViewerItem = viewerIndex !== null ? viewerMedia[viewerIndex] : null;

  const navigateViewer = (direction: number) => {
    if (viewerIndex === null) return;
    const newIndex = (viewerIndex + direction + viewerMedia.length) % viewerMedia.length;
    setViewerIndex(newIndex);
  };

  const handleDownload = async (url: string, filename: string, id: string) => {
    setDownloadingId(id);
    window.open(url, '_blank');
    
    // Maintain the "success" state for 2 seconds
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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
             <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center text-secondary">
                <ImageIcon size={24} />
             </div>
             <h2 className="text-3xl font-bold">Galería Escolar</h2>
          </div>
          <p className="text-slate-500 max-w-lg">
            Momentos, videos y documentos que narran la historia de nuestra comunidad.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all w-64 shadow-sm"
            />
          </div>

          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            {[
              { id: 'all', label: 'Todo', icon: () => <div className="grid grid-cols-2 gap-0.5"><div className="w-1.5 h-1.5 bg-current rounded-full"/><div className="w-1.5 h-1.5 bg-current rounded-full"/><div className="w-1.5 h-1.5 bg-current rounded-full"/><div className="w-1.5 h-1.5 bg-current rounded-full"/></div> },
              { id: 'image', label: 'Fotos', icon: ImageIcon },
              { id: 'video', label: 'Videos', icon: Video },
              { id: 'pdf', label: 'PDFs', icon: FileText },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeCategory === cat.id 
                    ? 'bg-primary text-white shadow-md' 
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {typeof cat.icon === 'function' ? cat.icon() : <cat.icon size={14} />}
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <button 
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="p-2.5 bg-white rounded-xl border border-slate-200 text-slate-500 hover:text-primary hover:bg-slate-50 transition-all shadow-sm tooltip"
            title={sortOrder === 'desc' ? 'Más recientes primero' : 'Más antiguos primero'}
          >
            {sortOrder === 'desc' ? <SortDesc size={20} /> : <SortAsc size={20} />}
          </button>
        </div>
      </div>

      {activeCategory !== 'all' && (
        <button 
          onClick={() => setActiveCategory('all')}
          className="flex items-center gap-2 text-primary font-bold text-sm hover:gap-3 transition-all"
        >
          <ArrowLeft size={16} /> Volver al Inicio
        </button>
      )}

      {/* Media Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredAndSortedMedia.map((item) => {
            const isViewerable = item.type !== 'pdf';
            const vIndex = isViewerable ? viewerMedia.findIndex(m => m.id === item.id) : -1;

            return (
              <motion.div 
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -5 }}
                onClick={() => {
                  if (item.type === 'pdf') {
                    setSelectedPdf(item);
                  } else if (vIndex !== -1) {
                    setViewerIndex(vIndex);
                  }
                }}
                className={`group relative aspect-square rounded-[2rem] overflow-hidden shadow-sm hover:shadow-xl transition-all border border-slate-100 bg-white cursor-pointer`}
              >
                {item.type === 'image' && (
                  <img 
                    src={getDirectLink(item.url)} 
                    alt={item.title} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    referrerPolicy="no-referrer"
                  />
                )}
                {item.type === 'video' && (
                  <div className="w-full h-full bg-slate-900 flex items-center justify-center relative">
                    {getYouTubeEmbedId(item.url) ? (
                      <img 
                        src={`https://img.youtube.com/vi/${getYouTubeEmbedId(item.url)}/hqdefault.jpg`} 
                        className="absolute inset-0 w-full h-full object-cover opacity-60" 
                        referrerPolicy="no-referrer"
                      />
                    ) : getVimeoEmbedId(item.url) ? (
                      <div className="absolute inset-0 w-full h-full bg-slate-800 flex items-center justify-center">
                         <div className="animate-pulse text-white/20"><Video size={48} /></div>
                      </div>
                    ) : item.url.includes('v=') && (
                      <img 
                        src={`https://img.youtube.com/vi/${item.url.split('v=')[1]}/hqdefault.jpg`} 
                        className="absolute inset-0 w-full h-full object-cover opacity-60" 
                      />
                    )}
                    <div className="relative z-10 w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/30 group-hover:scale-110 transition-transform">
                      <Play size={24} fill="currentColor" className="ml-1" />
                    </div>
                  </div>
                )}
                {item.type === 'pdf' && (
                  <div className="w-full h-full relative group">
                    <PdfThumbnail url={item.url} />
                    <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-red-600/90 to-transparent flex flex-col items-center justify-end h-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-[10px] font-bold text-white uppercase tracking-wider line-clamp-2 text-center mb-3">{item.title || 'Documento PDF'}</p>
                      <div className="flex gap-2">
                        <div className="p-2 bg-white text-red-600 rounded-full shadow-lg">
                           <Maximize2 size={16} />
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDownload(item.url, item.title || 'documento', item.id); }}
                          className={`p-2 rounded-full transition-all shadow-lg ${
                            downloadingId === item.id 
                              ? 'bg-green-500 text-white' 
                              : 'bg-red-500 text-white hover:bg-red-600'
                          }`}
                          disabled={downloadingId === item.id}
                        >
                          {downloadingId === item.id ? <Check size={16} className="animate-in zoom-in" /> : <Download size={16} />}
                        </button>
                      </div>
                    </div>
                    {/* Fallback Label if not hovered */}
                    <div className="absolute top-4 right-4 z-10 opacity-100 group-hover:opacity-0 transition-opacity">
                       <div className="w-8 h-8 bg-red-500 text-white rounded-lg flex items-center justify-center shadow-lg border border-white/20">
                          <FileText size={16} />
                       </div>
                    </div>
                  </div>
                )}

                {/* Overlays for selectable items */}
                {item.type !== 'pdf' && (
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-6">
                    <div className="flex justify-between items-start mb-2">
                       <div className="p-1.5 bg-white/20 backdrop-blur-md rounded-full text-white border border-white/20">
                          <Maximize2 size={12} />
                       </div>
                       <button 
                         onClick={(e) => { e.stopPropagation(); handleDownload(item.url, item.title || 'media', item.id); }}
                         className={`p-1.5 backdrop-blur-md rounded-full text-white border transition-all ${
                           downloadingId === item.id 
                            ? 'bg-green-500 border-green-400' 
                            : 'bg-white/20 border-white/20 hover:bg-white/40'
                         }`}
                         title="Descargar"
                         disabled={downloadingId === item.id}
                       >
                         {downloadingId === item.id ? <Check size={12} className="animate-in zoom-in" /> : <Download size={12} />}
                       </button>
                    </div>
                    <p className="text-white text-xs font-bold leading-tight translate-y-4 group-hover:translate-y-0 transition-transform">
                      {item.title || (item.type === 'video' ? 'Ver Video' : 'Ver Imagen')}
                    </p>
                    {item.description && (
                      <p className="text-white/70 text-[9px] mt-1 translate-y-4 group-hover:translate-y-0 transition-transform line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                )}
                
                {/* Type Badge */}
                <div className="absolute top-4 left-4 z-20">
                   <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider text-primary shadow-sm border border-slate-100">
                      {item.type}
                   </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {filteredAndSortedMedia.length === 0 && (
        <div className="py-32 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-100">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-50 rounded-full text-slate-300 mb-6">
            <ImageIcon size={40} />
          </div>
          <p className="text-slate-400 text-lg italic">
            {search ? 'No encontramos lo que buscas.' : 'Aún no hay contenido para mostrar.'}
          </p>
        </div>
      )}

      {/* Full-screen Media Viewer */}
      <AnimatePresence>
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
                       <h4 className="text-sm font-bold text-slate-900 line-clamp-1 max-w-[200px] md:max-w-md">{selectedPdf.title || 'Visualizando Documento'}</h4>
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
                      onClick={() => handleDownload(selectedPdf.url, selectedPdf.title || 'documento', selectedPdf.id)}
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

        {viewerIndex !== null && currentViewerItem && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-4 md:p-8"
          >
            {/* Header / Close */}
            <div className="absolute top-0 inset-x-0 p-6 flex justify-between items-center z-50">
               <div className="flex flex-col">
                  <h4 className="text-white font-bold text-xl">{currentViewerItem.title || 'Media Viewer'}</h4>
                  <p className="text-white/50 text-[10px] uppercase tracking-widest font-bold">
                    Item {viewerIndex + 1} de {viewerMedia.length}
                  </p>
               </div>
               <button 
                 onClick={() => setViewerIndex(null)}
                 className="w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-2xl flex items-center justify-center transition-all border border-white/10 group"
               >
                 <X size={24} className="group-rotate-90 transition-transform" />
               </button>
            </div>

            {/* Navigation Arrows */}
            <div className="absolute inset-y-0 left-0 p-4 flex items-center z-40">
              <button 
                onClick={(e) => { e.stopPropagation(); navigateViewer(-1); }}
                className="w-14 h-14 bg-white/5 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-all border border-white/5 disabled:opacity-20"
                disabled={viewerMedia.length <= 1}
              >
                <ChevronLeft size={32} />
              </button>
            </div>
            <div className="absolute inset-y-0 right-0 p-4 flex items-center z-40">
              <button 
                onClick={(e) => { e.stopPropagation(); navigateViewer(1); }}
                className="w-14 h-14 bg-white/5 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-all border border-white/5 disabled:opacity-20"
                disabled={viewerMedia.length <= 1}
              >
                <ChevronRight size={32} />
              </button>
            </div>

            {/* Main Content Area */}
            <motion.div 
              key={currentViewerItem.id}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl aspect-video md:aspect-auto md:h-[70vh] flex items-center justify-center"
            >
              {currentViewerItem.type === 'image' ? (
                <img 
                  src={getDirectLink(currentViewerItem.url)} 
                  alt={currentViewerItem.title} 
                  className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/5">
                  {getYouTubeEmbedId(currentViewerItem.url) ? (
                    <iframe 
                      src={`https://www.youtube.com/embed/${getYouTubeEmbedId(currentViewerItem.url)}?autoplay=1`}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  ) : getVimeoEmbedId(currentViewerItem.url) ? (
                    <iframe 
                      src={`https://player.vimeo.com/video/${getVimeoEmbedId(currentViewerItem.url)}?autoplay=1`}
                      className="w-full h-full"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  ) : currentViewerItem.url.includes('youtube.com') || currentViewerItem.url.includes('youtu.be') ? (
                    <iframe 
                      src={`https://www.youtube.com/embed/${currentViewerItem.url.split('v=')[1]?.split('&')[0] || currentViewerItem.url.split('/').pop()}`}
                      className="w-full h-full"
                      allowFullScreen
                    ></iframe>
                  ) : (
                    <video 
                      src={currentViewerItem.url} 
                      controls 
                      className="w-full h-full"
                      autoPlay
                    />
                  )}
                </div>
              )}
            </motion.div>

            {/* Bottom Info / Description */}
            <div className="absolute bottom-0 inset-x-0 p-8 text-center max-w-3xl mx-auto">
               <motion.div 
                 key={currentViewerItem.id + '_info'}
                 initial={{ y: 20, opacity: 0 }}
                 animate={{ y: 0, opacity: 1 }}
                 className="space-y-3"
               >
                 {currentViewerItem.description && (
                   <div className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10">
                      <p className="text-white/80 text-sm leading-relaxed italic font-serif">
                        "{currentViewerItem.description}"
                      </p>
                   </div>
                 )}
                 <div className="flex items-center justify-center gap-6">
                    <button 
                      onClick={() => handleDownload(currentViewerItem.url, currentViewerItem.title || 'media', currentViewerItem.id)}
                      className={`flex items-center gap-2 transition-all text-xs font-bold uppercase tracking-widest ${
                        downloadingId === currentViewerItem.id ? 'text-green-500' : 'text-white/50 hover:text-white'
                      }`}
                      disabled={downloadingId === currentViewerItem.id}
                    >
                      {downloadingId === currentViewerItem.id ? (
                        <>
                          <Check size={14} className="animate-in zoom-in" /> Descargado
                        </>
                      ) : (
                        <>
                          <Download size={14} /> Descargar Original
                        </>
                      )}
                    </button>
                 </div>
               </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
