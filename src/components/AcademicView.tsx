import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  BookOpen, GraduationCap, ChevronDown, ChevronRight,
  FileText, Image as ImageIcon, Info, Download
} from 'lucide-react';
import { Grade, Subject } from '../types';

export default function AcademicView() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);

  useEffect(() => {
    const unsubGrades = onSnapshot(collection(db, 'grades'), (snap) => {
      const g = snap.docs.map(d => ({ id: d.id, ...d.data() } as Grade));
      setGrades(g);
      if (g.length > 0 && !selectedGrade) setSelectedGrade(g[0].id!);
    });
    
    const unsubSubjects = onSnapshot(collection(db, 'subjects'), (snap) => {
      setSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject)));
    });

    return () => { unsubGrades(); unsubSubjects(); };
  }, []);

  const currentGrade = grades.find(g => g.id === selectedGrade);
  const gradeSubjects = subjects.filter(s => s.gradeId === selectedGrade);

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
                      <div className="p-2 bg-slate-100 rounded-lg text-primary">
                        <BookOpen size={20} />
                      </div>
                      <h3 className="font-bold text-lg">{subject.name}</h3>
                    </div>
                    <p className="text-slate-500 text-xs mb-6 leading-relaxed">
                      {subject.description}
                    </p>
                    
                    {subject.files && subject.files.length > 0 && (
                      <div className="space-y-2 mt-auto pt-4 border-t border-slate-50">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Materiales:</span>
                        {subject.files.map((file, idx) => (
                          <a 
                            key={idx} 
                            href={file.url} 
                            target="_blank" 
                            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-secondary text-xs font-medium transition-colors"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <FileText size={14} className="flex-shrink-0" />
                              <span className="truncate">{file.name}</span>
                            </div>
                            <ChevronRight size={12} />
                          </a>
                        ))}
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
    </motion.div>
  );
}
