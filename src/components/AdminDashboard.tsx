import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, addDoc, deleteDoc, doc, 
  updateDoc, onSnapshot, query, orderBy, setDoc 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { 
  Users, BookOpen, GraduationCap, Newspaper, 
  Mail, Calendar as CalendarIcon, Settings, Plus, Trash2, 
  Edit2, Save, X, Eye, Video, FileText, 
  Image as ImageIcon, Link as LinkIcon, ExternalLink, Globe as GlobeIcon,
  Upload
} from 'lucide-react';
import { 
  StudentLifeItem, Grade, Subject, Project, 
  NewsItem, SchoolEvent, ContactMessage, SchoolConfig 
} from '../types';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('config');
  
  return (
    <div className="flex flex-col lg:flex-row gap-8 min-h-screen">
      {/* Admin Sidebar */}
      <div className="w-full lg:w-64 space-y-2">
        <div className="mb-8 px-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Settings size={20} className="text-secondary" />
            Panel Admin
          </h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Gestión Escolar</p>
        </div>
        
        <div className="space-y-1">
          {[
            { id: 'config', label: 'General', icon: Settings },
            { id: 'vida', label: 'Vida Estudiantil', icon: Users },
            { id: 'academico', label: 'Académico', icon: BookOpen },
            { id: 'proyectos', label: 'Proyectos', icon: GraduationCap },
            { id: 'noticias', label: 'Noticias', icon: Newspaper },
            { id: 'eventos', label: 'Eventos', icon: CalendarIcon },
            { id: 'mensajes', label: 'Mensajes', icon: Mail },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                activeTab === item.id 
                  ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Content */}
      <div className="flex-grow">
        <AnimatePresence mode="wait">
          {activeTab === 'config' && <ConfigManager key="config" />}
          {activeTab === 'vida' && <StudentLifeManager key="vida" />}
          {activeTab === 'academico' && <AcademicManager key="academico" />}
          {activeTab === 'proyectos' && <ProjectManager key="proyectos" />}
          {activeTab === 'noticias' && <NewsManager key="noticias" />}
          {activeTab === 'eventos' && <EventManager key="eventos" />}
          {activeTab === 'mensajes' && <MessagesManager key="mensajes" />}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- SUB-COMPONENTS ---

function ConfigManager() {
  const [config, setConfig] = useState<SchoolConfig>({ virtualTourUrl: '', sepCalendarUrl: '', schoolRulesUrl: '', heroImageUrl: '' });
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingRules, setUploadingRules] = useState(false);
  const [uploadingCalendar, setUploadingCalendar] = useState(false);

  useEffect(() => {
    return onSnapshot(doc(db, 'config', 'general'), (doc) => {
      if (doc.exists()) setConfig(doc.data() as SchoolConfig);
      setLoading(false);
    });
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, path: string, field: keyof SchoolConfig, setLoader: (val: boolean) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoader(true);
    try {
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      const updatedConfig = { ...config, [field]: url };
      setConfig(updatedConfig);
      await setDoc(doc(db, 'config', 'general'), updatedConfig);
      alert('Archivo actualizado correctamente');
    } catch (err) {
      console.error(err);
      alert('Error al subir archivo');
    } finally {
      setLoader(false);
    }
  };

  const saveConfig = async () => {
    await setDoc(doc(db, 'config', 'general'), config);
    alert('Configuración guardada exitosamente');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">
      <div className="sleek-card">
        <div className="mb-6">
           <h3 className="text-xl font-bold">Configuración General</h3>
           <p className="text-slate-500 text-sm">Ajusta los enlaces globales de la institución.</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Imagen de Cabecera (Hero Section)</label>
            <div className="flex flex-col gap-3">
              {config.heroImageUrl && (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-100 bg-slate-50 group">
                  <img src={config.heroImageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                     <ImageIcon className="text-white" size={32} />
                  </div>
                </div>
              )}
              <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 border-2 border-dashed border-slate-200 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all">
                <Upload size={24} className="text-slate-400" />
                <span className="text-xs font-bold text-slate-500">
                  {uploadingImage ? 'Subiendo archivo...' : 'Haz clic para seleccionar imagen'}
                </span>
                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'config/hero_header.jpg', 'heroImageUrl', setUploadingImage)} disabled={uploadingImage} />
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Video de Recorrido Virtual (YouTube)</label>
            <div className="relative">
              <GlobeIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input 
                type="text" 
                value={config.virtualTourUrl} 
                onChange={e => setConfig({...config, virtualTourUrl: e.target.value})}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm"
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Calendario Escolar SEP (URL o subir de PC)</label>
            <div className="flex flex-col gap-2">
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                <input 
                  type="text" 
                  value={config.sepCalendarUrl} 
                  onChange={e => setConfig({...config, sepCalendarUrl: e.target.value})}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm"
                  placeholder="https://..."
                />
              </div>
              <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 border-2 border-dashed border-slate-200 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all">
                <Upload size={20} className="text-slate-400" />
                <span className="text-xs font-bold text-slate-500">
                  {uploadingCalendar ? 'Subiendo Calendario...' : 'Subir Calendario SEP (PDF)'}
                </span>
                <input type="file" className="hidden" accept="application/pdf" onChange={(e) => handleFileUpload(e, 'config/sep_calendar.pdf', 'sepCalendarUrl', setUploadingCalendar)} disabled={uploadingCalendar} />
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Reglamento Escolar (PDF de mi PC)</label>
            <div className="flex flex-col gap-2">
              {config.schoolRulesUrl && (
                <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg text-xs border border-slate-100">
                   <FileText size={14} className="text-red-400" />
                   <span className="truncate flex-grow">Reglamento Actual</span>
                   <a href={config.schoolRulesUrl} target="_blank" rel="noreferrer" className="text-primary font-bold hover:underline">Ver</a>
                </div>
              )}
              <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 border-2 border-dashed border-slate-200 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all">
                <Upload size={20} className="text-slate-400" />
                <span className="text-xs font-bold text-slate-500">
                  {uploadingRules ? 'Subiendo PDF...' : 'Subir nuevo Reglamento (PDF)'}
                </span>
                <input type="file" className="hidden" accept="application/pdf" onChange={(e) => handleFileUpload(e, 'config/school_rules.pdf', 'schoolRulesUrl', setUploadingRules)} disabled={uploadingRules} />
              </label>
            </div>
          </div>

          <button onClick={saveConfig} className="w-full bg-primary text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 mt-4 hover:bg-secondary transition-all shadow-md">
            <Save size={18} /> Guardar Configuración
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function StudentLifeManager() {
  const [items, setItems] = useState<StudentLifeItem[]>([]);
  const [newItem, setNewItem] = useState<Partial<StudentLifeItem>>({ type: 'image' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    return onSnapshot(query(collection(db, 'student_life'), orderBy('createdAt', 'desc')), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as StudentLifeItem)));
    });
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `student_life/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setNewItem({ ...newItem, url });
    } catch (err) {
      console.error(err);
      alert('Error al subir archivo');
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.url) return alert('Debes cargar un archivo o poner un enlace');
    await addDoc(collection(db, 'student_life'), {
      ...newItem,
      createdAt: Date.now()
    });
    setNewItem({ type: 'image' });
    alert('Publicado con éxito');
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta publicación?')) await deleteDoc(doc(db, 'student_life', id));
  };

  return (
    <div className="space-y-8">
      <div className="sleek-card">
        <div className="mb-6">
          <h3 className="text-xl font-bold">Nueva Publicación</h3>
          <p className="text-slate-500 text-sm">Agrega fotos, videos o documentos a la sección Vida Estudiantil.</p>
        </div>
        
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Título</label>
              <input 
                required 
                placeholder="Título de la actividad" 
                value={newItem.title || ''} 
                onChange={e => setNewItem({...newItem, title: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Tipo de Contenido</label>
              <select 
                value={newItem.type} 
                onChange={e => setNewItem({...newItem, type: e.target.value as any})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm appearance-none"
              >
                <option value="image">Imagen (URL)</option>
                <option value="video">Video (URL)</option>
                <option value="pdf">PDF (URL)</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Recurso (URL o Cargar desde PC)</label>
            <div className="flex flex-col md:flex-row gap-2">
              <input 
                placeholder="https://..." 
                value={newItem.url || ''} 
                onChange={e => setNewItem({...newItem, url: e.target.value})}
                className="flex-grow px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
              />
              <label className="cursor-pointer bg-secondary/10 hover:bg-secondary/20 text-primary px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-all border border-secondary/20 min-w-max">
                {uploading ? 'Subiendo...' : (
                  <>
                    <Upload size={18} /> Subir de PC
                  </>
                )}
                <input type="file" className="hidden" accept={newItem.type === 'pdf' ? 'application/pdf' : 'image/*'} onChange={handleFileUpload} disabled={uploading} />
              </label>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Descripción</label>
            <textarea 
              placeholder="Breve descripción de la actividad..." 
              value={newItem.description || ''} 
              onChange={e => setNewItem({...newItem, description: e.target.value})}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm h-24 resize-none"
            />
          </div>
          <button type="submit" className="bg-primary text-white px-8 py-2.5 rounded-lg font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md">
            <Plus size={18} /> Publicar Actividad
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map(item => (
          <div key={item.id} className="sleek-card flex flex-col group overflow-hidden">
            <div className="aspect-video bg-slate-100 rounded-lg mb-4 overflow-hidden relative border border-slate-100">
              {item.type === 'image' && <img src={item.url} className="w-full h-full object-cover group-hover:scale-105 transition-transform" referrerPolicy="no-referrer" />}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                 {item.type === 'video' && <div className="p-3 bg-white/80 rounded-full shadow-lg"><Video className="text-primary" /></div>}
                 {item.type === 'pdf' && <div className="p-3 bg-white/80 rounded-full shadow-lg"><FileText className="text-secondary" /></div>}
              </div>
            </div>
            <h4 className="font-bold text-sm mb-1">{item.title}</h4>
            <p className="text-[11px] text-slate-500 mb-4 line-clamp-2 h-8">{item.description}</p>
            <div className="mt-auto pt-4 border-t border-slate-50 flex justify-between items-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-secondary bg-secondary/10 px-2 py-0.5 rounded italic">
                {item.type}
              </span>
              <button onClick={() => handleDelete(item.id!)} className="text-slate-300 hover:text-red-500 transition-colors p-1">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AcademicManager() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newGrade, setNewGrade] = useState({ level: '', description: '' });
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  
  const [newSubject, setNewSubject] = useState<Partial<Subject>>({ gradeId: '' });
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  const [newFile, setNewFile] = useState({ name: '', url: '', type: 'pdf' as 'pdf' | 'image' });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [targetSubjectId, setTargetSubjectId] = useState<string | null>(null);

  useEffect(() => {
    const unsubG = onSnapshot(collection(db, 'grades'), (snap) => {
      setGrades(snap.docs.map(d => ({ id: d.id, ...d.data() } as Grade)));
    });
    const unsubS = onSnapshot(collection(db, 'subjects'), (snap) => {
      setSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject)));
    });
    return () => { unsubG(); unsubS(); };
  }, []);

  const addGrade = async () => {
    if (!newGrade.level) return;
    try {
      if (editingGrade) {
        await updateDoc(doc(db, 'grades', editingGrade.id!), { ...newGrade });
        alert('Grado actualizado');
        setEditingGrade(null);
      } else {
        await addDoc(collection(db, 'grades'), newGrade);
        alert('Grado creado');
      }
      setNewGrade({ level: '', description: '' });
    } catch (e) { console.error(e); alert('Error al guardar grado'); }
  };

  const addSubject = async () => {
    if (!newSubject.name || !newSubject.gradeId) return;
    try {
      if (editingSubject) {
        await updateDoc(doc(db, 'subjects', editingSubject.id!), { ...newSubject });
        alert('Materia actualizada');
        setEditingSubject(null);
      } else {
        await addDoc(collection(db, 'subjects'), {
          ...newSubject,
          files: []
        });
        alert('Materia creada');
      }
      setNewSubject({ gradeId: newSubject.gradeId });
    } catch (e) { console.error(e); alert('Error al guardar materia'); }
  };

  const deleteGrade = async (id: string) => {
    if (confirm('¿Eliminar grado y todas sus materias asociadas?')) {
      await deleteDoc(doc(db, 'grades', id));
      subjects.filter(s => s.gradeId === id).forEach(async s => {
        await deleteDoc(doc(db, 'subjects', s.id!));
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const storageRef = ref(storage, `academico/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setNewFile({ ...newFile, url, name: file.name });
    } catch (err) { alert('Error al subir'); } finally { setUploadingFile(false); }
  };

  const addFileToSubject = async (subjectId: string) => {
    if (!newFile.name || !newFile.url) return;
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    
    const updatedFiles = [...(subject.files || []), newFile];
    await updateDoc(doc(db, 'subjects', subjectId), { files: updatedFiles });
    setNewFile({ name: '', url: '', type: 'pdf' });
    setTargetSubjectId(null);
  };

  const removeFileFromSubject = async (subjectId: string, idx: number) => {
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    const updatedFiles = subject.files.filter((_, i) => i !== idx);
    await updateDoc(doc(db, 'subjects', subjectId), { files: updatedFiles });
  };

  return (
    <div className="space-y-12">
      {/* Grade Management */}
      <div className="sleek-card">
        <h3 className="text-xl font-bold mb-6">Gestión de Grados</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <input className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" placeholder="Nivel (ej. 1er Grado)" value={newGrade.level} onChange={e => setNewGrade({...newGrade, level: e.target.value})} />
          <input className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" placeholder="Descripción breve" value={newGrade.description} onChange={e => setNewGrade({...newGrade, description: e.target.value})} />
          <div className="flex gap-2">
            <button onClick={addGrade} className="flex-grow bg-primary text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-secondary transition-all">
              {editingGrade ? <Save size={18} /> : <Plus size={18} />} {editingGrade ? 'Actualizar' : 'Agregar'}
            </button>
            {editingGrade && (
              <button onClick={() => { setEditingGrade(null); setNewGrade({level:'', description:''}) }} className="bg-slate-200 text-slate-600 px-3 rounded-lg"><X size={18} /></button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {grades.map(g => (
            <div key={g.id} className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl border border-slate-200 group">
              <span className="font-bold text-sm text-slate-700">{g.level}</span>
              <div className="flex gap-2">
                <button onClick={() => { setEditingGrade(g); setNewGrade({level: g.level, description: g.description}) }} className="text-slate-300 hover:text-primary transition-colors">
                  <Edit2 size={14} />
                </button>
                <button 
                  onClick={() => deleteGrade(g.id!)} 
                  className="text-slate-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subject Management */}
      <div className="sleek-card">
        <h3 className="text-xl font-bold mb-6">Gestión de Materias</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <select className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm appearance-none" value={newSubject.gradeId} onChange={e => setNewSubject({...newSubject, gradeId: e.target.value})}>
            <option value="">Seleccionar Grado</option>
            {grades.map(g => <option key={g.id} value={g.id}>{g.level}</option>)}
          </select>
          <input className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" placeholder="Nombre de materia" value={newSubject.name || ''} onChange={e => setNewSubject({...newSubject, name: e.target.value})} />
          <input className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm md:col-span-1" placeholder="Descripción" value={newSubject.description || ''} onChange={e => setNewSubject({...newSubject, description: e.target.value})} />
          <div className="flex gap-2">
            <button onClick={addSubject} className="flex-grow bg-primary text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-secondary transition-all">
              {editingSubject ? <Save size={18} /> : <BookOpen size={18} />} {editingSubject ? 'Actualizar' : 'Crear'}
            </button>
            {editingSubject && (
              <button onClick={() => { setEditingSubject(null); setNewSubject({gradeId:''}) }} className="bg-slate-200 text-slate-600 px-3 rounded-lg"><X size={18} /></button>
            )}
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map(s => (
            <div key={s.id} className="bg-white p-6 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{grades.find(g => g.id === s.gradeId)?.level}</span>
                  <h5 className="font-bold text-slate-800">{s.name}</h5>
                </div>
                <div className="flex items-center gap-1">
                   <button onClick={() => { setEditingSubject(s); setNewSubject({name: s.name, gradeId: s.gradeId, description: s.description}) }} className="p-2 text-slate-300 hover:text-primary transition-colors">
                      <Edit2 size={16} />
                   </button>
                   <button 
                    onClick={() => setTargetSubjectId(targetSubjectId === s.id ? null : s.id!)} 
                    className={`p-2 rounded-lg transition-colors ${targetSubjectId === s.id ? 'bg-primary text-white' : 'hover:bg-slate-50 text-slate-400'}`}
                   >
                    <Plus size={16} />
                   </button>
                   <button onClick={async () => { if(confirm('¿Eliminar materia?')) await deleteDoc(doc(db, 'subjects', s.id!)) }} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
                   </button>
                </div>
              </div>

              {targetSubjectId === s.id && (
                <div className="bg-slate-50 p-4 rounded-xl mb-4 space-y-3 border border-slate-100">
                   <p className="text-[10px] font-bold text-slate-500 uppercase">Añadir Archivo</p>
                   <div className="grid grid-cols-2 gap-2">
                     <input className="text-xs p-2 rounded border" placeholder="Nombre visible" value={newFile.name} onChange={e => setNewFile({...newFile, name: e.target.value})} />
                     <select className="text-xs p-2 rounded border" value={newFile.type} onChange={e => setNewFile({...newFile, type: e.target.value as any})}>
                       <option value="pdf">PDF</option>
                       <option value="image">Imagen</option>
                     </select>
                   </div>
                   <div className="flex flex-col gap-2">
                     <input className="text-xs p-2 w-full rounded border font-mono" placeholder="URL o carga abajo..." value={newFile.url} onChange={e => setNewFile({...newFile, url: e.target.value})} />
                     <label className="cursor-pointer bg-secondary/10 hover:bg-secondary/20 text-primary py-2 rounded text-center text-[10px] font-bold border border-secondary/20">
                        {uploadingFile ? 'Subiendo...' : 'Subir de mi PC'}
                        <input type="file" className="hidden" accept={newFile.type === 'pdf' ? 'application/pdf' : 'image/*'} onChange={handleFileUpload} disabled={uploadingFile} />
                     </label>
                   </div>
                   <button onClick={() => addFileToSubject(s.id!)} className="w-full py-2 bg-primary text-white font-bold text-[10px] rounded uppercase tracking-wider">OK - Añadir a Materia</button>
                </div>
              )}

              <div className="space-y-2">
                {s.files?.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-[11px] group/file">
                    <div className="flex items-center gap-2 truncate text-slate-600">
                      {file.type === 'pdf' ? <FileText size={12} className="text-red-400" /> : <ImageIcon size={12} className="text-blue-400" />}
                      <span className="truncate">{file.name}</span>
                    </div>
                    <button onClick={() => removeFileFromSubject(s.id!, idx)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Basic realization for other managers, expanded similarly
function ProjectManager() {
  const [items, setItems] = useState<Project[]>([]);
  const [newItem, setNewItem] = useState<Partial<Project>>({ category: 'General' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    return onSnapshot(query(collection(db, 'projects'), orderBy('date', 'desc')), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as Project)));
    });
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `proyectos/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setNewItem({ ...newItem, fileUrl: url });
    } catch (err) {
      console.error(err);
      alert('Error al subir PDF');
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.fileUrl) return alert('Debes cargar un PDF o poner un enlace');
    await addDoc(collection(db, 'projects'), { ...newItem, date: Date.now() });
    setNewItem({ category: 'General' });
    alert('Proyecto agregado');
  };

  return (
    <div className="space-y-8">
      <div className="sleek-card">
        <div className="mb-6">
          <h3 className="text-xl font-bold">Gestión de Proyectos</h3>
          <p className="text-slate-500 text-sm">Organiza los proyectos escolares por categorías.</p>
        </div>

        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Título</label>
              <input required placeholder="Título del proyecto" value={newItem.title || ''} onChange={e => setNewItem({...newItem, title: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Categoría</label>
              <input placeholder="ej. Ciencia, Arte" value={newItem.category || ''} onChange={e => setNewItem({...newItem, category: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Archivo PDF (URL o Cargar desde PC)</label>
            <div className="flex flex-col md:flex-row gap-2">
              <input 
                placeholder="https://..." 
                value={newItem.fileUrl || ''} 
                onChange={e => setNewItem({...newItem, fileUrl: e.target.value})} 
                className="flex-grow px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" 
              />
              <label className="cursor-pointer bg-secondary/10 hover:bg-secondary/20 text-primary px-4 py-2 rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all border border-secondary/20 min-w-max">
                {uploading ? 'Subiendo...' : (
                  <>
                    <Upload size={16} /> Subir PDF
                  </>
                )}
                <input type="file" className="hidden" accept="application/pdf" onChange={handleFileUpload} disabled={uploading} />
              </label>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Descripción</label>
            <textarea required placeholder="Detalles del proyecto..." value={newItem.description || ''} onChange={e => setNewItem({...newItem, description: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm h-32 resize-none" />
          </div>
          <button type="submit" className="bg-primary text-white px-8 py-2.5 rounded-lg font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md">
            <GraduationCap size={18} /> Agregar Proyecto
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(i => (
          <div key={i.id} className="bg-white p-4 rounded-xl border border-slate-100 flex justify-between items-center group shadow-sm">
            <div>
              <span className="text-[9px] font-bold text-secondary uppercase tracking-widest bg-secondary/10 px-2 py-0.5 rounded italic mb-1 inline-block">{i.category}</span>
              <h5 className="font-bold text-slate-800">{i.title}</h5>
            </div>
            <button onClick={() => deleteDoc(doc(db, 'projects', i.id!))} className="text-slate-300 hover:text-red-500 transition-colors">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function NewsManager() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [newItem, setNewItem] = useState<Partial<NewsItem>>({ type: 'photo' });

  useEffect(() => {
    return onSnapshot(query(collection(db, 'news'), orderBy('date', 'desc')), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as NewsItem)));
    });
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'news'), { ...newItem, date: Date.now() });
    setNewItem({ type: 'photo' });
  };

  return (
    <div className="space-y-8">
      <div className="sleek-card">
        <h3 className="text-xl font-bold mb-6">Gestión de Noticias</h3>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Título</label>
              <input required placeholder="Título de la noticia" value={newItem.title || ''} onChange={e => setNewItem({...newItem, title: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Tipo</label>
              <select value={newItem.type} onChange={e => setNewItem({...newItem, type: e.target.value as any})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm appearance-none">
                <option value="photo">Foto</option>
                <option value="video">Video</option>
                <option value="pdf">PDF</option>
                <option value="link">Enlace Externo</option>
                <option value="thought">Pensamiento</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Contenido</label>
            <textarea required placeholder="Cuerpo de la noticia..." value={newItem.content || ''} onChange={e => setNewItem({...newItem, content: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm h-32 resize-none" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">URL Multimedia</label>
              <input placeholder="https://..." value={newItem.mediaUrl || ''} onChange={e => setNewItem({...newItem, mediaUrl: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Link Externo</label>
              <input placeholder="https://..." value={newItem.externalLink || ''} onChange={e => setNewItem({...newItem, externalLink: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
          </div>
          <button type="submit" className="bg-primary text-white px-8 py-2.5 rounded-lg font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md">
            <Newspaper size={18} /> Publicar Noticia
          </button>
        </form>
      </div>

      <div className="space-y-2">
        {items.map(i => (
          <div key={i.id} className="bg-white p-4 rounded-xl border border-slate-100 flex justify-between items-center group shadow-sm">
            <div className="flex items-center gap-4">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 w-20 text-center py-1 rounded-md">{i.type}</span>
              <h5 className="font-bold text-slate-800 truncate max-w-xs">{i.title}</h5>
            </div>
            <button onClick={() => deleteDoc(doc(db, 'news', i.id!))} className="text-slate-300 hover:text-red-500 transition-colors">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function EventManager() {
  const [items, setItems] = useState<SchoolEvent[]>([]);
  const [newItem, setNewItem] = useState<Partial<SchoolEvent>>({ date: '', time: '' });

  useEffect(() => {
    return onSnapshot(query(collection(db, 'events'), orderBy('date', 'asc')), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as SchoolEvent)));
    });
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'events'), newItem);
    setNewItem({ date: '', time: '' });
  };

  return (
    <div className="space-y-8">
      <div className="sleek-card">
        <h3 className="text-xl font-bold mb-6">Agenda de Eventos</h3>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Nombre del Evento</label>
              <input required placeholder="ej. Junta de Padres" value={newItem.title || ''} onChange={e => setNewItem({...newItem, title: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Fecha</label>
              <input required type="date" value={newItem.date || ''} onChange={e => setNewItem({...newItem, date: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Hora</label>
              <input required type="time" value={newItem.time || ''} onChange={e => setNewItem({...newItem, time: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Descripción</label>
              <input placeholder="Corta descripción..." value={newItem.description || ''} onChange={e => setNewItem({...newItem, description: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
            </div>
          </div>
          <button type="submit" className="bg-primary text-white px-8 py-2.5 rounded-lg font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md">
            <CalendarIcon size={18} /> Crear Evento
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(e => (
          <div key={e.id} className="bg-white p-4 rounded-xl border border-slate-100 flex justify-between items-center shadow-sm">
            <div>
              <h5 className="font-bold text-slate-800">{e.title}</h5>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-[10px] text-slate-400 flex items-center gap-1"><CalendarIcon size={10} /> {e.date}</span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">⌚ {e.time}</span>
              </div>
            </div>
            <button onClick={() => deleteDoc(doc(db, 'events', e.id!))} className="text-slate-300 hover:text-red-500 transition-colors">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function MessagesManager() {
  const [msgs, setMsgs] = useState<ContactMessage[]>([]);
  useEffect(() => {
    return onSnapshot(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc')), (snap) => {
      setMsgs(snap.docs.map(d => ({ id: d.id, ...d.data() } as ContactMessage)));
    });
  }, []);
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold">Bandeja de Entrada</h3>
        <span className="text-xs font-bold text-secondary bg-secondary/10 px-3 py-1 rounded-full">{msgs.length} Mensajes</span>
      </div>

      <div className="space-y-4">
        {msgs.map(m => (
          <div key={m.id} className="sleek-card group relative">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">{m.subject}</p>
                <h4 className="font-bold text-slate-800">{m.name}</h4>
                <p className="text-[11px] text-slate-400">{m.email}</p>
              </div>
              <button 
                onClick={() => { if(confirm('¿Eliminar mensaje?')) deleteDoc(doc(db, 'contact_messages', m.id!)) }} 
                className="text-slate-300 hover:text-red-500 transition-colors p-1"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-sm text-slate-600 leading-relaxed italic">"{m.message}"</p>
            </div>
            <div className="mt-4 flex justify-end">
              <a href={`mailto:${m.email}`} className="text-[10px] font-bold text-primary hover:text-secondary uppercase tracking-widest flex items-center gap-1 transition-colors">
                <Mail size={12} /> Responder vía Email
              </a>
            </div>
          </div>
        ))}
        {msgs.length === 0 && (
          <div className="bg-slate-50 border border-slate-100 rounded-3xl py-20 text-center">
             <Mail className="mx-auto text-slate-200 mb-4" size={48} />
             <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Sin mensajes nuevos</p>
          </div>
        )}
      </div>
    </div>
  );
}
