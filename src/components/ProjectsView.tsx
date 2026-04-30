import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  GraduationCap, FileText, Search, 
  Tag, Calendar, ArrowUpRight, Folder, Download
} from 'lucide-react';
import { Project } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import LoadingScreen from './LoadingScreen';

export default function ProjectsView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Todas']);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'projects'), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setProjects(snap.docs.map(d => ({ id: d.id, ...d.data() } as Project)));
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'projects', auth));
    return () => unsub();
  }, []);

  const categories: string[] = ['Todas'];
  for (const p of projects) {
    if (p.category && !categories.includes(p.category)) {
      categories.push(p.category);
    }
  }

  const toggleCategory = (cat: string) => {
    if (cat === 'Todas') {
      setSelectedCategories(['Todas']);
      return;
    }

    setSelectedCategories(prev => {
      const newCats = prev.filter(c => c !== 'Todas');
      if (newCats.includes(cat)) {
        const filtered = newCats.filter(c => c !== cat);
        return filtered.length === 0 ? ['Todas'] : filtered;
      } else {
        return [...newCats, cat];
      }
    });
  };

  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                         p.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategories.includes('Todas') || selectedCategories.includes(p.category);
    return matchesSearch && matchesCategory;
  });

  const handleDownloadFile = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.target = '_blank';
      a.click();
    }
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
          <h2 className="text-3xl font-bold mb-2">Proyectos Escolares</h2>
          <p className="text-slate-500 max-w-lg">Galería de innovación y creatividad desarrollada por nuestros estudiantes.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Filtrar por nombre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-all w-64"
            />
          </div>
          <div className="flex bg-white p-1 rounded-lg border border-slate-200">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  selectedCategories.includes(cat) ? 'bg-primary text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <AnimatePresence mode="popLayout">
          {filteredProjects.map((project) => (
            <motion.div 
              key={project.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="sleek-card group"
            >
              <div className="flex flex-col flex-grow">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-slate-100 rounded-lg text-primary">
                    <GraduationCap size={20} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-widest leading-none mb-1">
                      {project.category}
                    </span>
                    <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{project.title}</h3>
                  </div>
                </div>

                <p className="text-slate-500 text-sm leading-relaxed mb-8 flex-grow">
                  {project.description}
                </p>
                
                <div className="pt-4 mt-auto border-t border-slate-50 flex items-center justify-between">
                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Calendar size={12} /> {format(project.date, 'MMMM yyyy', { locale: es })}
                   </span>
                  {project.fileUrl && (
                    <button 
                      onClick={() => handleDownloadFile(project.fileUrl!, project.title)}
                      className="flex items-center gap-1 bg-primary text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-secondary transition-colors"
                    >
                      Descargar PDF <Download size={14} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filteredProjects.length === 0 && (
          <div className="col-span-full py-24 text-center">
            <p className="text-slate-400 italic">No se encontraron proyectos con esos criterios.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
