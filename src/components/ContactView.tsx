import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { addDoc, collection, doc, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { 
  Send, Mail, Phone, MapPin, 
  MessageSquare, User, Info, CheckCircle2,
  Hash, Globe
} from 'lucide-react';

import LoadingScreen from './LoadingScreen';

export default function ContactView() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'General',
    message: ''
  });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'config', 'general'), (doc) => {
      if (doc.exists()) {
        setConfig(doc.data());
      }
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.GET, 'config/general', auth));
    return unsub;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    try {
      await addDoc(collection(db, 'contact_messages'), {
        ...formData,
        createdAt: Date.now(),
        status: 'unread'
      });
      setStatus('success');
      setFormData({ name: '', email: '', subject: 'General', message: '' });
      setTimeout(() => setStatus('idle'), 5000);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'contact_messages', auth);
      setStatus('error');
    }
  };

  const getMapIframe = (url: string) => {
    if (url.includes('<iframe')) {
      // try to extract src
      const match = url.match(/src="([^"]+)"/);
      return match ? match[1] : url;
    }
    return url;
  };

  if (loading) return <LoadingScreen />;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-12"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold mb-2">Contacto</h2>
          <p className="text-slate-500 max-w-lg">Resuelve tus dudas o envía tus sugerencias al equipo administrativo.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Info Cards */}
        <div className="lg:col-span-1 space-y-6">
          <div className="sleek-card">
            <h3 className="font-bold text-lg mb-4">Información Institucional</h3>
            <div className="space-y-6">
              {[
                { icon: Mail, label: 'Email', value: config?.contactEmail || 'contacto@secundaria.edu.mx' },
                { icon: Phone, label: 'Teléfono', value: config?.contactPhone || '+52 (55) 5555-5555' },
                { icon: MapPin, label: 'Dirección', value: config?.contactAddress || 'Av. Institución 123, Ciudad de México' },
                ...(config?.schoolCCT ? [{ icon: Hash, label: 'C.C.T.', value: config.schoolCCT }] : []),
                ...(config?.institutionInfo ? [{ icon: Globe, label: 'Datos Institucionales', value: config.institutionInfo }] : []),
              ].map((item, idx) => (
                <div key={idx} className="flex items-start gap-4">
                  <div className="p-2 bg-slate-100 rounded-lg text-primary flex-shrink-0">
                    <item.icon size={18} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">{item.label}</span>
                    <span className="text-sm font-bold text-slate-700">{item.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sleek-card overflow-hidden !p-0">
            {config?.contactMapUrl ? (
              <iframe 
                src={getMapIframe(config.contactMapUrl)}
                className="w-full h-48 sm:h-64 border-0"
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            ) : (
              <img 
                src="https://picsum.photos/seed/map/400/300?grayscale" 
                alt="Ubicación" 
                className="w-full h-48 object-cover opacity-60" 
                referrerPolicy="no-referrer"
              />
            )}
            <div className="p-6">
               <a href={config?.contactMapUrl ? (config.contactMapUrl.includes('iframe') ? '#' : config.contactMapUrl) : '#'} target="_blank" rel="noreferrer" className="block text-center w-full bg-slate-100 text-slate-600 py-3 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors uppercase tracking-widest">
                  Ver en Google Maps
               </a>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-2">
          <div className="sleek-card">
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-1">Envíanos un Mensaje</h3>
              <p className="text-slate-500 text-sm">Te responderemos a la brevedad posible.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Nombre</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input 
                      required
                      type="text" 
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm"
                      placeholder="Tu nombre"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                    <input 
                      required
                      type="email" 
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm"
                      placeholder="tu@correo.com"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Asunto</label>
                <div className="relative">
                  <Info className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <select 
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm appearance-none"
                  >
                    <option>General</option>
                    <option>Inscripciones</option>
                    <option>Académico</option>
                    <option>Técnico</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Mensaje</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-4 text-slate-300" size={16} />
                  <textarea 
                    required
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData({...formData, message: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm resize-none"
                    placeholder="Escribe tu mensaje..."
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={status === 'submitting'}
                className="w-full bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-secondary transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                {status === 'submitting' ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: 'linear' }}>
                    <Send size={18} />
                  </motion.div>
                ) : status === 'success' ? (
                  <>
                    <CheckCircle2 size={18} /> Mensaje Enviado Correctamente
                  </>
                ) : (
                  <>
                    <Send size={18} /> Enviar Mensaje
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
