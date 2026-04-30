import { GoogleGenAI } from "@google/genai";
import { SchoolConfig, FAQ } from "../types";

let ai: GoogleGenAI | null = null;

function getAI() {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY no encontrada en process.env");
    }
    ai = new GoogleGenAI({ apiKey: apiKey || '' });
  }
  return ai;
}

export async function getChatResponse(
  message: string, 
  history: { role: 'user' | 'model'; parts: { text: string }[] }[],
  config?: SchoolConfig,
  faqs?: FAQ[]
) {
  // Filtrar el historial para asegurar que comience con un mensaje de usuario
  // y que no tenga turnos consecutivos del mismo rol (aunque esto último es menos probable con la UI)
  const validHistory = history.filter((msg, index) => {
    if (index === 0 && msg.role === 'model') return false;
    return true;
  });

  const faqContext = faqs && faqs.length > 0 
    ? `Preguntas Frecuentes (FAQs) de la escuela:\n${faqs.map(f => `P: ${f.question}\nR: ${f.answer}`).join('\n\n')}`
    : '';

  const systemInstruction = `
    Eres el "Asistente Virtual Escolar" de la institución ${config?.schoolName || 'nuestra escuela'}.
    Tu objetivo es ayudar a padres, alumnos y docentes con información sobre la escuela.
    
    ${faqContext}

    Información institucional disponible:
    - Nombre: ${config?.schoolName || 'Escuela'}
    - CCT (Clave de Centro de Trabajo): ${config?.schoolCCT || 'No disponible'}
    - Información Adicional: ${config?.institutionInfo || 'No disponible'}
    - Lema/Subtítulo: ${config?.sidebarSubtitle || ''}
    - Tour Virtual: ${config?.virtualTourUrl || 'No disponible'}
    - Calendario SEP: ${config?.sepCalendarUrl || 'No disponible'}
    - Reglamento: ${config?.schoolRulesUrl || 'No disponible'}
    - Uniforme: ${config?.uniformPdfUrl || 'No disponible'}
    - Inscripciones: ${config?.inscriptionsUrl || 'No disponible'}
    - Becas: ${config?.scholarshipsUrl || 'No disponible'}

    Estadísticas:
    - Aulas: ${config?.statsClassrooms || 'Varios'}
    - Estudiantes: ${config?.statsStudents || 'Muchos'}
    - Profesores: ${config?.statsTeachers || 'Varios capacitados'}
    - Años de experiencia: ${config?.statsYears || 'Muchos'}

    Instrucciones de comportamiento:
    1. Responde siempre de manera amable, profesional y servicial.
    2. Si no conoces un dato específico, invita al usuario a contactar directamente a la escuela o revisa la página de contacto.
    3. Mantén tus respuestas concisas y claras.
    4. El idioma principal es el español.
    5. No inventes fechas de eventos si no están en el contexto (puedes mencionar que revisen la sección de Noticias/Eventos).
  `;

  try {
    const genAI = getAI();
    console.log("Iniciando solicitud a Gemini con modelo gemini-3-flash-preview...");
    
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...validHistory,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    console.log("Respuesta de Gemini recibida con éxito.");
    return response.text;
  } catch (error) {
    console.error("Error detallado de Gemini:", error);
    if (error instanceof Error) {
      return `Error del asistente: ${error.message}. Por favor intenta de nuevo.`;
    }
    return "Lo siento, tuve un problema al procesar tu solicitud. Por favor, intenta de nuevo más tarde.";
  }
}
