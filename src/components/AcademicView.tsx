import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  BookOpen, GraduationCap, ChevronDown, ChevronRight, ChevronLeft,
  FileText, Image as ImageIcon, Info, Download, Edit2, Trash2, Plus,
  X, ZoomIn, ZoomOut, RotateCcw, Check, Loader2
} from 'lucide-react';
import { Grade, Subject } from '../types';
import { getDirectLink } from '../lib/utils';
import { Document, Page, pdfjs } from 'react-pdf';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

import LoadingScreen from './LoadingScreen';

// Component to render PDF cover thumbnail
function PdfThumbnail({ url }: { url: string }) {
  const thumbnailUrl = getDirectLink(url, 'thumbnail');

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-50 overflow-hidden rounded-lg relative group">
      <img 
        src={thumbnailUrl} 
        alt="Document cover" 
        className="w-full h-full object-cover shadow-md group-hover:scale-105 transition-transform duration-500"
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

export default function AcademicView({ isAdmin = false }: { isAdmin?: boolean }) {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [newFile, setNewFile] = useState({ name: '', url: '', type: 'pdf' as 'pdf' | 'image' });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [targetSubjectId, setTargetSubjectId] = useState<string | null>(null);
  const [editingFileIdx, setEditingFileIdx] = useState<number | null>(null);

  // PDF Viewer State
  const [selectedPdf, setSelectedPdf] = useState<{name: string, url: string, id: string} | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  
  // Download feedback state
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let gradesLoaded = false;
    let subjectsLoaded = false;

    const checkLoading = () => {
      if (gradesLoaded && subjectsLoaded) setLoading(false);
    };

    const unsubGrades = onSnapshot(collection(db, 'grades'), (snap) => {
      const g = snap.docs.map(d => ({ id: d.id, ...d.data() } as Grade));
      setGrades(g);
      if (g.length > 0 && !selectedGrade) setSelectedGrade(g[0].id!);
      gradesLoaded = true;
      checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'grades', auth));
    
    const unsubSubjects = onSnapshot(collection(db, 'subjects'), (snap) => {
      setSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject)));
      subjectsLoaded = true;
      checkLoading();
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'subjects', auth));

    return () => { unsubGrades(); unsubSubjects(); };
  }, []);

  const currentGrade = grades.find(g => g.id === selectedGrade);
  const gradeSubjects = subjects.filter(s => s.gradeId === selectedGrade);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    alert("Las subidas directas han sido deshabilitadas. Por favor, pega un enlace (URL) de Google Drive, OneDrive o YouTube.");
  };

  const addFileToSubject = async (subjectId: string) => {
    if (!newFile.name || !newFile.url) return;
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    
    let updatedFiles = [...(subject.files || [])];
    if (editingFileIdx !== null) {
      updatedFiles[editingFileIdx] = newFile;
    } else {
      updatedFiles.push(newFile);
    }

    try {
      await updateDoc(doc(db, 'subjects', subjectId), { files: updatedFiles });
      setNewFile({ name: '', url: '', type: 'pdf' });
      setTargetSubjectId(null);
      setEditingFileIdx(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `subjects/${subjectId}`, auth);
    }
  };

  const removeFileFromSubject = async (subjectId: string, idx: number) => {
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject || !subject.files) return;
    
    if (confirm('¿Eliminar este archivo de la materia?')) {
      const updatedFiles = subject.files.filter((_, i) => i !== idx);
      try {
        await updateDoc(doc(db, 'subjects', subjectId), { files: updatedFiles });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `subjects/${subjectId}`, auth);
      }
    }
  };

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
          <h2 className="text-3xl font-bold mb-2">Grados y Materias</h2>
          <p className="text-slate-500 max-w-lg">Consulta la oferta académica y descarga materiales por asignatura.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Grades Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Selecciona un Grado</span>
          <div className="space-y-2">
            {grades.map((grade) => (
              <button
                key={grade.id}
                onClick={() => setSelectedGrade(grade.id!)}
                className={`w-full flex items-center justify-between p-4 rounded-xl text-left transition-all ${
                  selectedGrade === grade.id 
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <GraduationCap size={20} className={selectedGrade === grade.id ? 'text-secondary' : 'text-slate-400'} />
                  <span className="font-bold">{grade.level}</span>
                </div>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </div>

        {/* Subjects Grid */}
        <div className="lg:col-span-3">
          {selectedGrade ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {gradeSubjects.map((subject) => (
                  <motion.div 
                    layout
                    key={subject.id}
                    className="sleek-card"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex-1 flex items-center gap-3">
                        <div className="p-2 bg-slate-100 rounded-lg text-primary">
                          <BookOpen size={20} />
                        </div>
                        <h3 className="font-bold text-lg">{subject.name}</h3>
                      </div>
                      {isAdmin && (
                        <button 
                          onClick={() => {
                            if (targetSubjectId === subject.id && editingFileIdx === null) {
                              setTargetSubjectId(null);
                            } else {
                              setTargetSubjectId(subject.id!);
                              setEditingFileIdx(null);
                              setNewFile({ name: '', url: '', type: 'pdf' });
                            }
                          }} 
                          className={`p-2 rounded-lg transition-colors ${targetSubjectId === subject.id && editingFileIdx === null ? 'bg-primary text-white' : 'hover:bg-slate-50 text-slate-400'}`}
                          title="Añadir material"
                        >
                          <Plus size={16} />
                        </button>
                      )}
                    </div>
                    <p className="text-slate-500 text-xs mb-6 leading-relaxed">
                      {subject.description}
                    </p>

                    {isAdmin && targetSubjectId === subject.id && (
                      <div className="bg-slate-50 p-4 rounded-xl mb-4 space-y-3 border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-500 uppercase">{editingFileIdx !== null ? 'Editar Archivo' : 'Añadir Archivo'}</p>
                       <div className="grid grid-cols-2 gap-2">
                          <input className="text-xs p-2 rounded border" placeholder="Nombre visible" value={newFile.name} onChange={e => setNewFile({...newFile, name: e.target.value})} />
                          <select className="text-xs p-2 rounded border" value={newFile.type} onChange={e => setNewFile({...newFile, type: e.target.value as any})}>
                            <option value="pdf">PDF</option>
                            <option value="image">Imagen</option>
                            <option value="video">Video</option>
                          </select>
                          <input className="text-xs p-2 rounded border col-span-2" placeholder="URL (Subir archivo o pegar link)" value={newFile.url} onChange={e => setNewFile({...newFile, url: e.target.value})} />
                          <label className="col-span-2 text-center p-2 border-2 border-dashed rounded cursor-pointer hover:bg-slate-100 text-xs font-bold text-primary transition-colors">
                            {uploadingFile ? 'Subiendo...' : 'Subir Archivo'}
                            <input type="file" className="hidden" accept={newFile.type === 'pdf' ? 'application/pdf' : newFile.type === 'image' ? 'image/*' : 'video/*'} onChange={handleFileUpload} disabled={uploadingFile} />
                          </label>
                        </div>
                        <button onClick={() => addFileToSubject(subject.id!)} className="w-full py-2 bg-primary text-white font-bold text-[10px] rounded uppercase tracking-wider">
                          {editingFileIdx !== null ? 'Guardar Cambios' : 'Añadir a Materia'}
                        </button>
                      </div>
                    )}
                    
                    {subject.files && subject.files.length > 0 && (
                      <div className="grid grid-cols-1 gap-3 mt-auto pt-4 border-t border-slate-50">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Materiales:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {subject.files.map((file, idx) => (
                            <div key={idx} className="relative group flex flex-col">
                              <div 
                                onClick={() => file.type === 'pdf' ? setSelectedPdf({ name: file.name, url: file.url, id: `${subject.id}_${idx}` }) : handleDownloadFile(file.url, file.name, `${subject.id}_${idx}`)}
                                className="flex-grow flex flex-col bg-white border border-slate-100 rounded-2xl overflow-hidden hover:border-secondary hover:shadow-xl transition-all cursor-pointer group"
                              >
                                <div className="aspect-[4/3] bg-slate-50 relative overflow-hidden flex items-center justify-center p-2">
                                  {file.type === 'pdf' ? (
                                    <PdfThumbnail url={file.url} />
                                  ) : file.type === 'image' ? (
                                    <img src={getDirectLink(file.url)} alt={file.name} className="w-full h-full object-cover rounded-lg shadow-md" referrerPolicy="no-referrer" />
                                  ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 rounded-lg">
                                      <FileText size={32} className="text-white/20" />
                                    </div>
                                  )}
                                  
                                  <div className={`absolute inset-0 transition-opacity flex items-center justify-center ${downloadingId === `${subject.id}_${idx}` ? 'bg-green-500/40 opacity-100' : 'bg-black/40 opacity-0 group-hover:opacity-100'}`}>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white border backdrop-blur-md transition-all ${downloadingId === `${subject.id}_${idx}` ? 'bg-green-500 border-green-400 scale-110' : 'bg-white/20 border-white/30'}`}>
                                      {downloadingId === `${subject.id}_${idx}` ? (
                                        <Check size={20} className="animate-in zoom-in" />
                                      ) : (
                                        file.type === 'pdf' ? <FileText size={20} /> : <Download size={20} />
                                      )}
                                    </div>
                                  </div>

                                  <div className="absolute top-2 left-2">
                                    <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest text-white shadow-sm ${file.type === 'pdf' ? 'bg-red-500' : file.type === 'image' ? 'bg-blue-500' : 'bg-slate-700'}`}>
                                      {file.type || 'Archivo'}
                                    </div>
                                  </div>
                                </div>
                                <div className="p-3">
                                  <p className="text-[11px] font-bold text-slate-700 line-clamp-1 group-hover:text-primary transition-colors">{file.name}</p>
                                </div>
                              </div>

                              {isAdmin && (
                                <div className="absolute top-1 right-1 flex gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTargetSubjectId(subject.id!);
                                      setEditingFileIdx(idx);
                                      setNewFile({ name: file.name, url: file.url, type: file.type || 'pdf' });
                                    }}
                                    className="text-slate-400 hover:text-primary transition-colors p-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm border border-slate-100" title="Editar"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); removeFileFromSubject(subject.id!, idx); }} 
                                    className="text-slate-400 hover:text-red-500 transition-colors p-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm border border-slate-100" title="Eliminar"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              {gradeSubjects.length === 0 && (
                <div className="col-span-full py-24 text-center sleek-card">
                  <p className="text-slate-400 italic">Aún no hay materias registradas para este grado.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white/50 rounded-2xl border border-dashed border-slate-200">
              <GraduationCap size={48} className="text-slate-200 mb-4" />
              <p className="text-slate-400 font-medium">Por favor, selecciona un grado a la izquierda para ver su contenido académico.</p>
            </div>
          )}
        </div>
      </div>

      {/* PDF Viewer Modal */}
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
                       <h4 className="text-sm font-bold text-slate-900 line-clamp-1 max-w-[200px] md:max-w-md">{selectedPdf.name}</h4>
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
                      onClick={() => handleDownloadFile(selectedPdf.url, selectedPdf.name, selectedPdf.id)}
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
