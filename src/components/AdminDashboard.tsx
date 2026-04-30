import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, addDoc, deleteDoc, doc, 
  updateDoc, onSnapshot, query, orderBy, setDoc 
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  Users, BookOpen, GraduationCap, Newspaper, 
  Mail, Calendar as CalendarIcon, Settings, Plus, Trash2, 
  Edit2, Save, X, Eye, Video, FileText, Play, Facebook,
  Image as ImageIcon, Link as LinkIcon, ExternalLink, Globe as GlobeIcon,
  AlertTriangle, HelpCircle, LogIn
} from 'lucide-react';
import { 
  StudentLifeItem, Grade, Subject, Project, 
  NewsItem, SchoolEvent, ContactMessage, SchoolConfig,
  FAQ, AlertBanner, GalleryImage
} from '../types';
import { getDirectLink, getYouTubeEmbedId, getVimeoEmbedId } from '../lib/utils';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('config');
  
  return (
    <div className="flex flex-col lg:flex-row gap-8 min-h-screen">
      {/* Admin Sidebar */}
      <div className="w-full lg:w-64 space-y-2">
        {!auth.currentUser && (
          <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-700 text-xs flex flex-col gap-2 shadow-sm">
            <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
              <LogIn size={14} /> Modo Local (Mock)
            </div>
            <p>Has iniciado sesión con credenciales manuales. Los cambios <b>NO se guardarán</b> en la base de datos real.</p>
            <p className="font-bold underline">Usa el botón "Acceso con Google" en el Login para persistir cambios.</p>
          </div>
        )}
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
            { id: 'avisos', label: 'Avisos y FAQ', icon: AlertTriangle },
            { id: 'vida', label: 'Vida Estudiantil', icon: Users },
            { id: 'galeria', label: 'Galería', icon: ImageIcon },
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
          {activeTab === 'avisos' && <ExtrasManager key="avisos" />}
          {activeTab === 'vida' && <StudentLifeManager key="vida" />}
          {activeTab === 'galeria' && <GalleryManager key="galeria" />}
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
  const [config, setConfig] = useState<SchoolConfig>({ 
    virtualTourUrl: '', 
    sepCalendarUrl: '', 
    schoolRulesUrl: '', 
    heroImageUrl: '',
    heroStudentsImageUrl: '',
    inscriptionsUrl: '',
    scholarshipsUrl: '',
    uniformPdfUrl: '',
    uniformImageUrl: '',
    customLinkName: '',
    customLinkUrl: '',
    heroTitle: 'Formando líderes del mañana',
    heroSubtitle: 'Educación secundaria de excelencia con enfoque en valores, innovación y desarrollo académico integral.',
    heroBadge: 'Inscripciones Abiertas 2025-2026',
    quickLinks: [
      { title: 'Noticias', subtitle: 'Novedades', icon: 'Newspaper', link: 'noticias', color: 'bg-red-50 text-red-500' },
      { title: 'Eventos', subtitle: 'Agenda escolar', icon: 'Calendar', link: 'noticias', color: 'bg-yellow-50 text-yellow-600' },
      { title: 'Calendario', subtitle: 'Ciclo oficial', icon: 'Calendar', link: 'sep', color: 'bg-blue-50 text-blue-600' },
      { title: 'Reglamento', subtitle: 'Normativa', icon: 'FileText', link: 'rules', color: 'bg-emerald-50 text-emerald-600' },
    ]
  });
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingStudents, setUploadingStudents] = useState(false);
  const [uploadingRules, setUploadingRules] = useState(false);
  const [uploadingCalendar, setUploadingCalendar] = useState(false);
  const [uploadingTourVideo, setUploadingTourVideo] = useState(false);
  const [uploadingInscriptions, setUploadingInscriptions] = useState(false);
  const [uploadingUniformPdf, setUploadingUniformPdf] = useState(false);
  const [uploadingUniformImage, setUploadingUniformImage] = useState(false);

  useEffect(() => {
    return onSnapshot(doc(db, 'config', 'general'), (doc) => {
      if (doc.exists()) setConfig(doc.data() as SchoolConfig);
      setLoading(false);
    });
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, path: string, field: keyof SchoolConfig, setLoader: (val: boolean) => void) => {
    alert("Las subidas directas han sido deshabilitadas. Por favor, pega un enlace (URL) de Google Drive, OneDrive o YouTube.");
  };

  const saveConfig = async () => {
    try {
      await setDoc(doc(db, 'config', 'general'), config);
      alert('Configuración guardada exitosamente');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/general', auth);
      alert('Error: No se pudo guardar la configuración. Verifique que haya iniciado sesión con Google como Administrador.');
    }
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
                  {getYouTubeEmbedId(config.heroImageUrl) ? (
                    <iframe
                      className="w-full h-full object-cover"
                      src={`https://www.youtube.com/embed/${getYouTubeEmbedId(config.heroImageUrl)}?autoplay=0&mute=1&controls=0&modestbranding=1`}
                      title="YouTube Preview"
                    />
                  ) : (
                    <img src={getDirectLink(config.heroImageUrl)} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all pointer-events-none">
                     {getYouTubeEmbedId(config.heroImageUrl) ? <Video className="text-white" size={32} /> : <ImageIcon className="text-white" size={32} />}
                  </div>
                </div>
              )}
              <input 
                type="text" 
                value={config.heroImageUrl || ''} 
                onChange={e => setConfig({...config, heroImageUrl: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="URL de la imagen..."
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Imagen de Alumnos (Lado Derecho Hero)</label>
            <div className="flex flex-col gap-3">
              {config.heroStudentsImageUrl && (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-100 bg-slate-50 group">
                  <img src={getDirectLink(config.heroStudentsImageUrl)} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              )}
              <input 
                type="text" 
                value={config.heroStudentsImageUrl || ''} 
                onChange={e => setConfig({...config, heroStudentsImageUrl: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="URL de la imagen..."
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
              <input 
                type="text" 
                value={config.schoolRulesUrl || ''} 
                onChange={e => setConfig({...config, schoolRulesUrl: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="URL del documento PDF..."
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Inscripciones (Requisitos PDF o URL)</label>
            <div className="flex flex-col gap-2">
              <input 
                type="text" 
                value={config.inscriptionsUrl || ''} 
                onChange={e => setConfig({...config, inscriptionsUrl: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="https://..."
              />

            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Becas (Link a convocatorias)</label>
            <input 
              type="text" 
              value={config.scholarshipsUrl || ''} 
              onChange={e => setConfig({...config, scholarshipsUrl: e.target.value})}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
              placeholder="https://..."
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Uniforme (PDF de guía)</label>
            <div className="flex flex-col gap-2">
              <input 
                type="text" 
                value={config.uniformPdfUrl || ''} 
                onChange={e => setConfig({...config, uniformPdfUrl: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="URL del PDF..."
              />

            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Uniforme (Imagen de muestra)</label>
            <div className="flex flex-col gap-2">
              {config.uniformImageUrl && (
                <img src={config.uniformImageUrl} className="w-20 h-20 object-cover rounded-lg" />
              )}
              <input 
                type="text" 
                value={config.uniformImageUrl || ''} 
                onChange={e => setConfig({...config, uniformImageUrl: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="URL de la imagen del uniforme..."
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-50 flex flex-col gap-4">
             <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace Personalizado (Nombre)</label>
                <input 
                  type="text" 
                  value={config.customLinkName || ''} 
                  onChange={e => setConfig({...config, customLinkName: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm font-bold"
                  placeholder="Ej. 'Plataforma PADRES' o 'Lista de Útiles'"
                />
             </div>
             <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace Personalizado (URL)</label>
                <div className="relative">
                  <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    type="text" 
                    value={config.customLinkUrl || ''} 
                    onChange={e => setConfig({...config, customLinkUrl: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                    placeholder="https://..."
                  />
                </div>
             </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Nombre de la Institución (Menú Lateral)</label>
            <input 
              type="text" 
              value={config.schoolName || ''} 
              onChange={e => setConfig({...config, schoolName: e.target.value})}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
              placeholder="SECUNDARIA #5"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Subtítulo de la Institución</label>
            <input 
              type="text" 
              value={config.sidebarSubtitle || ''} 
              onChange={e => setConfig({...config, sidebarSubtitle: e.target.value})}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
              placeholder="Sistema de Gestión Institucional"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Color Menú Lateral</label>
              <input 
                type="color" 
                value={config.sidebarColor || '#1e3a8a'} 
                onChange={e => setConfig({...config, sidebarColor: e.target.value})}
                className="w-full h-12 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer p-1"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Ancho Menú (px)</label>
              <input 
                type="number" 
                value={config.sidebarWidth || 256} 
                onChange={e => setConfig({...config, sidebarWidth: parseInt(e.target.value)})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm"
                placeholder="256"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 mt-6">
            <h4 className="font-bold text-slate-800 mb-4">Estadísticas Inicio (Página Principal)</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Aulas Modernas</label>
                <input 
                  type="text" 
                  value={config.statsClassrooms || ''} 
                  onChange={e => setConfig({...config, statsClassrooms: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="18"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Alumnos Activos</label>
                <input 
                  type="text" 
                  value={config.statsStudents || ''} 
                  onChange={e => setConfig({...config, statsStudents: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="450"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Docentes Líderes</label>
                <input 
                  type="text" 
                  value={config.statsTeachers || ''} 
                  onChange={e => setConfig({...config, statsTeachers: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="32"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Años de Historia</label>
                <input 
                  type="text" 
                  value={config.statsYears || ''} 
                  onChange={e => setConfig({...config, statsYears: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="42"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 mt-6">
            <h4 className="font-bold text-slate-800 mb-4">Página de Contacto</h4>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Correo Electrónico</label>
                <input 
                  type="email" 
                  value={config.contactEmail || ''} 
                  onChange={e => setConfig({...config, contactEmail: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="contacto@secundaria.edu.mx"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Teléfono</label>
                <input 
                  type="text" 
                  value={config.contactPhone || ''} 
                  onChange={e => setConfig({...config, contactPhone: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="+52 (55) 5555-5555"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Dirección Física</label>
                <input 
                  type="text" 
                  value={config.contactAddress || ''} 
                  onChange={e => setConfig({...config, contactAddress: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="Av. Institución 123, Ciudad de México"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Clave de la Escuela (CCT)</label>
                  <input 
                    type="text" 
                    value={config.schoolCCT || ''} 
                    onChange={e => setConfig({...config, schoolCCT: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                    placeholder="Ej. 18DPR0000X"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Información Institucional Adicional</label>
                  <input 
                    type="text" 
                    value={config.institutionInfo || ''} 
                    onChange={e => setConfig({...config, institutionInfo: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                    placeholder="Turno, Zona Escolar, etc."
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace o iFrame de Google Maps</label>
                <input 
                  type="text" 
                  value={config.contactMapUrl || ''} 
                  onChange={e => setConfig({...config, contactMapUrl: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                  placeholder="URL de imagen estática o URL del iframe de Maps"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 mt-6">
            <h4 className="font-bold text-slate-800 mb-4">Textos del Encabezado (Hero)</h4>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Badge Superior (ej. Inscripciones Abiertas)</label>
                <input 
                  type="text" 
                  value={config.heroBadge || ''} 
                  onChange={e => setConfig({...config, heroBadge: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Título Principal (HTML soportado)</label>
                <input 
                  type="text" 
                  value={config.heroTitle || ''} 
                  onChange={e => setConfig({...config, heroTitle: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm"
                />
                <p className="text-[10px] text-slate-400 px-2 mt-1">Usa <code className="bg-slate-100 px-1 rounded">&lt;span className="text-secondary"&gt;Líderes&lt;/span&gt;</code> para destacar texto.</p>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Subtítulo</label>
                <textarea 
                  value={config.heroSubtitle || ''} 
                  onChange={e => setConfig({...config, heroSubtitle: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg outline-none text-sm resize-none"
                  rows={2}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-8 mt-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-secondary/10 rounded-lg text-secondary">
                <Play size={20} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-sm">Botón de Recorrido Virtual</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Configuración del acceso al tour virtual</p>
              </div>
            </div>
            
            <div className="bg-slate-50 p-6 rounded-[2rem] border border-secondary/10 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Texto del Botón</label>
                  <input 
                    type="text" 
                    value={config.heroSecondaryBtnText || ''} 
                    onChange={e => setConfig({...config, heroSecondaryBtnText: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm font-bold"
                    placeholder="Recorrido Virtual"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Comportamiento del Botón</label>
                  <select 
                    value={config.heroSecondaryBtnLink === 'tour' ? 'tour' : 'link'} 
                    onChange={e => {
                      if (e.target.value === 'tour') {
                        setConfig({...config, heroSecondaryBtnLink: 'tour'});
                      } else {
                        setConfig({...config, heroSecondaryBtnLink: ''});
                      }
                    }}
                    className="w-full px-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm font-bold appearance-none"
                  >
                    <option value="tour">Abrir Ventana con Video (Tour)</option>
                    <option value="link">Abrir Enlace Externo / Interno</option>
                  </select>
                </div>
              </div>

              {config.heroSecondaryBtnLink === 'tour' ? (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace del Video de YouTube (Para la Ventana)</label>
                  <div className="relative">
                    <Video className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input 
                      type="text" 
                      value={config.virtualTourUrl || ''} 
                      onChange={e => setConfig({...config, virtualTourUrl: e.target.value})}
                      className="w-full pl-12 pr-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm font-mono"
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 px-2 mt-1">Este video se reproducirá en un cuadro emergente al hacer clic.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace de Destino</label>
                  <div className="relative">
                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input 
                      type="text" 
                      value={config.heroSecondaryBtnLink || ''} 
                      onChange={e => setConfig({...config, heroSecondaryBtnLink: e.target.value})}
                      className="w-full pl-12 pr-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 transition-all text-sm font-mono"
                      placeholder="https://... o un nombre de sección (noticias, vida, etc)"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-8 mt-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Users size={20} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-sm">Botón de Vida Estudiantil</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Configuración del primer botón del Hero</p>
              </div>
            </div>
            
            <div className="bg-slate-50 p-6 rounded-[2rem] border border-primary/10 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Texto del Botón</label>
                <input 
                  type="text" 
                  value={config.heroPrimaryBtnText || ''} 
                  onChange={e => setConfig({...config, heroPrimaryBtnText: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-bold"
                  placeholder="Vida Estudiantil"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace (URL o Sección)</label>
                <input 
                  type="text" 
                  value={config.heroPrimaryBtnLink || ''} 
                  onChange={e => setConfig({...config, heroPrimaryBtnLink: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-mono"
                  placeholder="vida"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Texto Botón Facebook (Hero)</label>
                <input 
                  type="text" 
                  value={config.heroFacebookBtnText || ''} 
                  onChange={e => setConfig({...config, heroFacebookBtnText: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-[#1877F2]/20 transition-all text-sm font-bold"
                  placeholder="Facebook"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace de Facebook</label>
                <div className="relative">
                  <Facebook className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input 
                    type="text" 
                    value={config.facebookUrl || ''} 
                    onChange={e => setConfig({...config, facebookUrl: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-[#1877F2]/20 transition-all text-sm"
                    placeholder="https://facebook.com/nuestra-escuela"
                  />
                </div>
              </div>
            </div>
          </div>


          <div className="border-t border-slate-100 pt-4 mt-6">
            <h4 className="font-bold text-slate-800 mb-4">Botones de Acceso Rápido (Tarjetas)</h4>
            <div className="space-y-6">
              {(config.quickLinks || []).map((link, idx) => (
                <div key={idx} className="bg-slate-50 p-4 rounded-xl space-y-3">
                  <h5 className="font-bold text-sm text-slate-600">Botón {idx + 1}</h5>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Título</label>
                      <input 
                        type="text" 
                        value={link.title} 
                        onChange={e => {
                           const newLinks = [...(config.quickLinks || [])];
                           newLinks[idx] = { ...link, title: e.target.value };
                           setConfig({...config, quickLinks: newLinks});
                        }}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Subtítulo</label>
                      <input 
                        type="text" 
                        value={link.subtitle} 
                        onChange={e => {
                           const newLinks = [...(config.quickLinks || [])];
                           newLinks[idx] = { ...link, subtitle: e.target.value };
                           setConfig({...config, quickLinks: newLinks});
                        }}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Icono</label>
                      <select 
                        value={link.icon} 
                        onChange={e => {
                           const newLinks = [...(config.quickLinks || [])];
                           newLinks[idx] = { ...link, icon: e.target.value };
                           setConfig({...config, quickLinks: newLinks});
                        }}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none text-xs"
                      >
                         <option value="Newspaper">Noticias</option>
                         <option value="Calendar">Calendario</option>
                         <option value="FileText">Documento / Reglamento</option>
                         <option value="Users">Usuarios / Alumnos</option>
                         <option value="Info">Información</option>
                         <option value="Link">Enlace Genérico</option>
                         <option value="Play">Video / Multimedia</option>
                         <option value="CheckCircle">Check</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace (URL o Interno)</label>
                      <input 
                        type="text" 
                        value={link.link} 
                        onChange={e => {
                           const newLinks = [...(config.quickLinks || [])];
                           newLinks[idx] = { ...link, link: e.target.value };
                           setConfig({...config, quickLinks: newLinks});
                        }}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none text-xs"
                        placeholder="https://... o interno (noticias, vida, sep, rules)"
                      />
                    </div>
                  </div>
                </div>
              ))}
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
    alert("Las subidas directas han sido deshabilitadas. Por favor, pega un enlace (URL) de Google Drive, OneDrive o YouTube.");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.url) return alert('Debes cargar un archivo o poner un enlace');
    try {
      await addDoc(collection(db, 'student_life'), {
        ...newItem,
        createdAt: Date.now()
      });
      setNewItem({ type: 'image' });
      alert('Publicado con éxito');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'student_life', auth);
      alert('Error: No se pudo guardar. Verifique su sesión con Google.');
    }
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
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace del Recurso (YouTube, Drive, etc)</label>
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-grow">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                <input 
                  placeholder="Pegar enlace aquí (ej: https://www.youtube.com/watch?v=...)" 
                  value={newItem.url || ''} 
                  onChange={e => setNewItem({...newItem, url: e.target.value})}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
                />
              </div>
              <div className="hidden md:flex items-center text-[10px] text-slate-400 italic max-w-xs leading-tight">
                Usa enlaces públicos de Drive o YouTube para que todos puedan verlos.
              </div>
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
              {item.type === 'image' && <img src={getDirectLink(item.url)} className="w-full h-full object-cover group-hover:scale-105 transition-transform" referrerPolicy="no-referrer" />}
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
  const [editingFileIdx, setEditingFileIdx] = useState<number | null>(null);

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
    } catch (e) { 
      console.error(e); 
      handleFirestoreError(e, OperationType.WRITE, 'subjects', auth);
      alert('Error al guardar materia. Asegúrate de haber iniciado sesión con Google.'); 
    }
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

    await updateDoc(doc(db, 'subjects', subjectId), { files: updatedFiles });
    setNewFile({ name: '', url: '', type: 'pdf' });
    setTargetSubjectId(null);
    setEditingFileIdx(null);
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
                    onClick={() => {
                      if (targetSubjectId === s.id && editingFileIdx === null) {
                        setTargetSubjectId(null);
                      } else {
                        setTargetSubjectId(s.id!);
                        setEditingFileIdx(null);
                        setNewFile({ name: '', url: '', type: 'pdf' });
                      }
                    }} 
                    className={`p-2 rounded-lg transition-colors ${targetSubjectId === s.id && editingFileIdx === null ? 'bg-primary text-white' : 'hover:bg-slate-50 text-slate-400'}`}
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
                   <p className="text-[10px] font-bold text-slate-500 uppercase">{editingFileIdx !== null ? 'Editar Archivo' : 'Añadir Archivo'}</p>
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
                   <button onClick={() => addFileToSubject(s.id!)} className="w-full py-2 bg-primary text-white font-bold text-[10px] rounded uppercase tracking-wider">{editingFileIdx !== null ? 'Guardar Cambios' : 'Añadir a Materia'}</button>
                </div>
              )}

              <div className="space-y-2">
                {s.files?.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-[11px] group/file hover:bg-slate-100 transition-colors">
                    <div className="flex items-center gap-2 truncate text-slate-600">
                      {file.type === 'pdf' ? <FileText size={12} className="text-red-400" /> : <ImageIcon size={12} className="text-blue-400" />}
                      <span className="truncate" title={file.url}>{file.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => {
                          setTargetSubjectId(s.id!);
                          setEditingFileIdx(idx);
                          setNewFile({ name: file.name, url: file.url, type: file.type || 'pdf' });
                        }} 
                        className="text-slate-300 hover:text-primary transition-colors p-1"
                        title="Modificar PDF o enlace"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button onClick={() => removeFileFromSubject(s.id!, idx)} className="text-slate-300 hover:text-red-500 transition-colors p-1" title="Eliminar">
                        <Trash2 size={12} />
                      </button>
                    </div>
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
  const [categories, setCategories] = useState<{id: string, name: string}[]>([]);
  const [newItem, setNewItem] = useState<Partial<Project>>({ category: 'General' });
  const [newCat, setNewCat] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const unsubProjects = onSnapshot(query(collection(db, 'projects'), orderBy('date', 'desc')), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as Project)));
    });
    const unsubCats = onSnapshot(collection(db, 'project_categories'), (snap) => {
      const cats = snap.docs.map(d => ({ id: d.id, name: d.data().name })).sort((a, b) => a.name.localeCompare(b.name));
      setCategories(cats);
    });
    return () => { unsubProjects(); unsubCats(); };
  }, []);

  const addCategory = async () => {
    if (!newCat.trim()) return;
    try {
      await addDoc(collection(db, 'project_categories'), { name: newCat.trim() });
      setNewCat('');
    } catch (err) { handleFirestoreError(err, OperationType.WRITE, 'project_categories', auth); }
  };

  const deleteCategory = async (id: string, name: string) => {
    if (confirm(`¿Eliminar categoría "${name}"?`)) {
      try {
        await deleteDoc(doc(db, 'project_categories', id));
      } catch (err) { handleFirestoreError(err, OperationType.DELETE, 'project_categories', auth); }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    alert("Las subidas directas han sido deshabilitadas. Por favor, pega un enlace (URL) de Google Drive, OneDrive o YouTube.");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.fileUrl) return alert('Debes cargar un PDF o poner un enlace');
    try {
      await addDoc(collection(db, 'projects'), { ...newItem, date: Date.now() });
      setNewItem({ category: 'General' });
      alert('Proyecto agregado');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'projects', auth);
      alert('Error al guardar proyecto. Verifique su sesión con Google.');
    }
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
              <select 
                required
                value={newItem.category || ''} 
                onChange={e => setNewItem({...newItem, category: e.target.value})} 
                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm appearance-none"
              >
                <option value="">Seleccionar Categoría</option>
                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                {categories.length === 0 && <option value="General">General</option>}
              </select>
            </div>
          </div>
          <div className="space-y-1 p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2 block mb-2">Gestionar Categorías</label>
            <div className="flex gap-2 mb-3">
              <input 
                placeholder="Nueva categoría..." 
                value={newCat} 
                onChange={e => setNewCat(e.target.value)}
                className="flex-grow px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
              />
              <button 
                type="button"
                onClick={addCategory}
                className="px-3 py-1.5 bg-secondary text-white rounded-lg text-xs font-bold hover:bg-primary transition-all"
              >
                Añadir
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(c => (
                <div key={c.id} className="flex items-center gap-2 bg-white border border-slate-100 px-2 py-1 rounded-md text-[10px] font-bold text-slate-600">
                  {c.name}
                  <button type="button" onClick={() => deleteCategory(c.id, c.name)} className="text-slate-300 hover:text-red-500 transition-colors">
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Enlace del Proyecto (PDF)</label>
            <div className="relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input 
                required 
                placeholder="https://..." 
                value={newItem.fileUrl || ''} 
                onChange={e => setNewItem({...newItem, fileUrl: e.target.value})} 
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm shadow-inner" 
              />
            </div>
            <p className="text-[10px] text-slate-400 px-2 mt-1 italic">Usa enlaces públicos de Google Drive.</p>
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
              <div className="flex flex-col gap-2">
                {newItem.mediaUrl && (
                  <div className="w-full h-32 rounded-lg overflow-hidden border border-slate-100 bg-slate-50">
                    {newItem.type === 'video' && getYouTubeEmbedId(newItem.mediaUrl) ? (
                      <img src={`https://img.youtube.com/vi/${getYouTubeEmbedId(newItem.mediaUrl)}/hqdefault.jpg`} className="w-full h-full object-cover" />
                    ) : (
                      <img src={getDirectLink(newItem.mediaUrl)} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    )}
                  </div>
                )}
                <input placeholder="https://..." value={newItem.mediaUrl || ''} onChange={e => setNewItem({...newItem, mediaUrl: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm" />
              </div>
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
              <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-50">
                {i.mediaUrl ? (
                  <img src={getDirectLink(i.mediaUrl)} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <ImageIcon size={16} />
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-[7px] font-black text-slate-400 uppercase tracking-[0.2em]">{i.type}</span>
                <h5 className="font-bold text-slate-800 truncate max-w-xs">{i.title}</h5>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {i.externalLink && (
                <a href={i.externalLink} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-300 hover:text-primary transition-colors">
                  <ExternalLink size={16} />
                </a>
              )}
              <button onClick={() => deleteDoc(doc(db, 'news', i.id!))} className="text-slate-300 hover:text-red-500 transition-colors p-2">
                <Trash2 size={16} />
              </button>
            </div>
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

function ExtrasManager() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [alerts, setAlerts] = useState<AlertBanner[]>([]);
  
  const [newFaq, setNewFaq] = useState<Partial<FAQ>>({ question: '', answer: '' });
  const [newAlert, setNewAlert] = useState<Partial<AlertBanner>>({ message: '', type: 'info', isActive: true });

  useEffect(() => {
    const unsubFaqs = onSnapshot(collection(db, 'faqs'), (snap) => {
      setFaqs(snap.docs.map(d => ({ id: d.id, ...d.data() } as FAQ)));
    });
    const unsubAlerts = onSnapshot(collection(db, 'alerts'), (snap) => {
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() } as AlertBanner)));
    });
    return () => { unsubFaqs(); unsubAlerts(); };
  }, []);

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaq.question || !newFaq.answer) return;
    await addDoc(collection(db, 'faqs'), newFaq);
    setNewFaq({ question: '', answer: '' });
  };

  const addAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlert.message) return;
    await addDoc(collection(db, 'alerts'), newAlert);
    setNewAlert({ message: '', type: 'info', isActive: true });
  };

  const deleteFaq = async (id: string) => {
    if (confirm('¿Eliminar FAQ?')) await deleteDoc(doc(db, 'faqs', id));
  };

  const deleteAlert = async (id: string) => {
    if (confirm('¿Eliminar Aviso?')) await deleteDoc(doc(db, 'alerts', id));
  };

  const toggleAlertActive = async (id: string, currentStatus: boolean) => {
    await updateDoc(doc(db, 'alerts', id), { isActive: !currentStatus });
  };

  return (
    <div className="space-y-12">
      {/* Alert Manager */}
      <div className="sleek-card border-l-4 border-l-amber-500">
        <div className="mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2"><AlertTriangle size={20} className="text-amber-500"/> Avisos Importantes (Banner)</h3>
          <p className="text-slate-500 text-sm">Gestiona notificaciones urgentes que aparecen en la parte superior del inicio.</p>
        </div>

        <form onSubmit={addAlert} className="space-y-4 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <select 
              value={newAlert.type} 
              onChange={e => setNewAlert({...newAlert, type: e.target.value as any})}
              className="px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm md:w-32 focus:ring-2 focus:ring-primary"
            >
              <option value="info">Info</option>
              <option value="warning">Alerta</option>
              <option value="danger">Peligro</option>
            </select>
            <input 
              required 
              placeholder="Mensaje del aviso (ej. Suspensión de clases mañana)" 
              value={newAlert.message || ''} 
              onChange={e => setNewAlert({...newAlert, message: e.target.value})}
              className="flex-grow px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
            />
            <button type="submit" className="bg-amber-500 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-amber-600 transition-all flex items-center gap-2">
              <Plus size={18} /> Agregar 
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {alerts.map(a => (
            <div key={a.id} className={`p-4 rounded-xl border flex items-center justify-between ${a.isActive ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
              <div className="flex items-center gap-3">
                <div onClick={() => toggleAlertActive(a.id!, a.isActive)} className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${a.isActive ? 'bg-amber-500' : 'bg-slate-300'}`}>
                  <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${a.isActive ? 'translate-x-4' : ''}`}></div>
                </div>
                <span className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded ${a.type === 'danger' ? 'bg-red-100 text-red-600' : a.type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>{a.type}</span>
                <span className="text-sm font-medium">{a.message}</span>
              </div>
              <button onClick={() => deleteAlert(a.id!)} className="text-slate-400 hover:text-red-500 transition-colors p-2"><Trash2 size={16}/></button>
            </div>
          ))}
          {alerts.length === 0 && <p className="text-center text-slate-400 text-sm italic">No hay avisos configurados.</p>}
        </div>
      </div>

      {/* FAQ Manager */}
      <div className="sleek-card">
        <div className="mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2"><HelpCircle size={20} className="text-blue-500"/> Preguntas Frecuentes (FAQ)</h3>
          <p className="text-slate-500 text-sm">Añade respuestas a las dudas más comunes de padres y alumnos.</p>
        </div>

        <form onSubmit={addFaq} className="space-y-4 mb-8">
          <input 
            required 
            placeholder="Pregunta (ej. ¿Cuáles son los requisitos de inscripción?)" 
            value={newFaq.question || ''} 
            onChange={e => setNewFaq({...newFaq, question: e.target.value})}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
          />
          <textarea 
            required
            placeholder="Respuesta detallada..." 
            value={newFaq.answer || ''} 
            onChange={e => setNewFaq({...newFaq, answer: e.target.value})}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-sm h-24 resize-none"
          />
          <button type="submit" className="bg-primary text-white px-6 py-2.5 rounded-lg font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md">
             Agregar FAQ
          </button>
        </form>

        <div className="space-y-4">
          {faqs.map(faq => (
            <div key={faq.id} className="bg-white border text-sm border-slate-200 p-4 rounded-xl relative group">
              <h4 className="font-bold text-slate-800 pr-8">{faq.question}</h4>
              <p className="text-slate-500 mt-2 whitespace-pre-wrap">{faq.answer}</p>
              <button onClick={() => deleteFaq(faq.id!)} className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <Trash2 size={16}/>
              </button>
            </div>
          ))}
          {faqs.length === 0 && <p className="text-center text-slate-400 text-sm italic">Aún no hay preguntas frecuentes.</p>}
        </div>
      </div>
    </div>
  );
}

function GalleryManager() {
  const [items, setItems] = useState<GalleryImage[]>([]);
  const [bulkInput, setBulkInput] = useState('');
  const [newItem, setNewItem] = useState<{url: string, type: 'image' | 'video', title: string, description: string}>({
    url: '',
    type: 'image',
    title: '',
    description: ''
  });
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [loading, setLoading] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    return onSnapshot(query(collection(db, 'gallery'), orderBy('createdAt', 'desc')), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryImage)));
    });
  }, []);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.url) return;
    
    setLoading(true);
    try {
      await addDoc(collection(db, 'gallery'), {
        ...newItem,
        caption: newItem.title, // Backward compatibility
        createdAt: Date.now()
      });
      setNewItem({ url: '', type: 'image', title: '', description: '' });
      alert('Añadido con éxito');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'gallery', auth);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkInput.trim()) return;
    
    setLoading(true);
    const lines = bulkInput.trim().split('\n');
    let addedCount = 0;

    for (const line of lines) {
      if (!line.trim()) continue;
      
      let url = line.trim();
      let title = '';
      
      if (line.includes('|')) {
        const parts = line.split('|');
        url = parts[0].trim();
        title = parts[1].trim();
      }

      if (url) {
        try {
          await addDoc(collection(db, 'gallery'), {
            url,
            caption: title,
            title,
            type: (getYouTubeEmbedId(url) || getVimeoEmbedId(url)) ? 'video' : 'image',
            createdAt: Date.now()
          });
          addedCount++;
        } catch (err) {
          console.error('Error adding item:', url, err);
          handleFirestoreError(err, OperationType.WRITE, 'gallery', auth);
        }
      }
    }

    setBulkInput('');
    setLoading(false);
    alert(`${addedCount} elementos añadidos con éxito.`);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteDoc(doc(db, 'gallery', deleteId));
      setDeleteId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'gallery', auth);
    }
  };

  const updateField = async (id: string, field: string, value: string) => {
    await updateDoc(doc(db, 'gallery', id), { [field]: value });
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="sleek-card">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">Gestión de Galería</h3>
            <p className="text-slate-500 text-sm">Organiza fotos y videos escolares.</p>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
             <button 
               onClick={() => setMode('single')}
               className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'single' ? 'bg-white shadow-sm text-primary' : 'text-slate-500'}`}
             >
               Individual
             </button>
             <button 
               onClick={() => setMode('bulk')}
               className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'bulk' ? 'bg-white shadow-sm text-primary' : 'text-slate-500'}`}
             >
               Masivo
             </button>
          </div>
        </div>

        {mode === 'single' ? (
          <form onSubmit={handleAddSingle} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Tipo</label>
                <select 
                  value={newItem.type}
                  onChange={e => setNewItem({...newItem, type: e.target.value as any})}
                  className="w-full px-4 py-2.5 bg-slate-100 border border-transparent rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
                >
                  <option value="image">Imagen</option>
                  <option value="video">Video (YouTube/Vimeo)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Título</label>
                <input 
                  type="text"
                  placeholder="Título del contenido"
                  value={newItem.title}
                  onChange={e => setNewItem({...newItem, title: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-100 border border-transparent rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">URL del Recurso</label>
              <input 
                type="text"
                required
                placeholder={newItem.type === 'image' ? "URL de Google Drive o Link directo..." : "Link de YouTube o Vimeo..."}
                value={newItem.url}
                onChange={e => setNewItem({...newItem, url: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-100 border border-transparent rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Descripción (Opcional)</label>
              <textarea 
                placeholder="Breve explicación del momento..."
                value={newItem.description}
                onChange={e => setNewItem({...newItem, description: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-100 border border-transparent rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 text-sm h-20"
              />
            </div>
            <button 
              type="submit"
              disabled={loading || !newItem.url}
              className="bg-primary text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md disabled:opacity-50"
            >
              {loading ? 'Añadiendo...' : <><Plus size={18} /> Añadir Elemento</>}
            </button>
          </form>
        ) : (
          <form onSubmit={handleBulkAdd} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Carga Masiva (URL | Título)</label>
              <textarea 
                placeholder="URL | Título uno por línea..." 
                value={bulkInput}
                onChange={e => setBulkInput(e.target.value)}
                className="w-full px-4 py-3 bg-slate-100 border border-transparent rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 text-sm h-32 font-mono"
              />
              <p className="text-[10px] text-slate-400 px-2 mt-1 italic">Detectaremos automáticamente si es foto o video de YouTube.</p>
            </div>
            <button 
              type="submit" 
              disabled={loading || !bulkInput.trim()}
              className="bg-primary text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-md disabled:opacity-50"
            >
              {loading ? 'Procesando...' : <><Plus size={18} /> Añadir Varios</>}
            </button>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {items.map(item => (
          <div key={item.id} className="sleek-card group overflow-hidden flex flex-col">
            <div className="aspect-square rounded-lg overflow-hidden mb-4 bg-slate-100 relative">
              {item.type === 'video' ? (
                <div className="w-full h-full bg-slate-900 flex items-center justify-center relative">
                   {getYouTubeEmbedId(item.url) ? (
                      <img src={`https://img.youtube.com/vi/${getYouTubeEmbedId(item.url)}/hqdefault.jpg`} className="w-full h-full object-cover opacity-60" />
                   ) : (
                      <Video className="text-white/20" size={48} />
                   )}
                   <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/30">
                         <Play size={20} fill="currentColor" className="ml-0.5" />
                      </div>
                   </div>
                </div>
              ) : (
                <img 
                  src={getDirectLink(item.url)} 
                  alt={item.title || item.caption} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  referrerPolicy="no-referrer"
                />
              )}
              <button 
                onClick={() => setDeleteId(item.id!)}
                className="absolute top-2 right-2 p-1.5 bg-white/90 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
              >
                <Trash2 size={14} />
              </button>
              <div className="absolute top-2 left-2 bg-white/90 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest text-primary border border-slate-100">
                 {item.type || 'image'}
              </div>
            </div>
            <div className="space-y-3 flex-grow flex flex-col">
              <div className="space-y-1">
                 <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Título</label>
                 <input 
                   type="text"
                   defaultValue={item.title || item.caption}
                   placeholder="Sin título..."
                   onBlur={(e) => updateField(item.id!, 'title', e.target.value)}
                   className="text-xs font-bold w-full bg-transparent border-b border-transparent focus:border-slate-200 outline-none transition-all py-1"
                 />
              </div>
              <div className="space-y-1">
                 <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Descripción</label>
                 <textarea 
                   defaultValue={item.description || ''}
                   placeholder="Sin descripción..."
                   onBlur={(e) => updateField(item.id!, 'description', e.target.value)}
                   className="text-[10px] w-full bg-transparent border border-transparent focus:border-slate-200 focus:bg-slate-50 rounded-lg outline-none transition-all p-1 resize-none h-12"
                 />
              </div>
              <span className="text-[9px] text-slate-400 italic mt-auto pt-2 border-t border-slate-50">
                {new Date(item.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full py-12 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-100">
            <ImageIcon size={48} className="mx-auto text-slate-200 mb-3" />
            <p className="text-slate-400 text-sm italic">Aún no hay elementos en la galería.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
              </div>
              <h4 className="text-xl font-bold mb-2">¿Eliminar elemento?</h4>
              <p className="text-slate-500 text-sm mb-8 leading-relaxed">
                Esta acción borrará permanentemente este contenido de la galería escolar.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setDeleteId(null)}
                  className="px-4 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDelete}
                  className="px-4 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 shadow-lg shadow-red-500/20 transition-all"
                >
                  Eliminar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

