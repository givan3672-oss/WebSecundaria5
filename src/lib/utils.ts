import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getDirectLink(url: string | undefined, type?: 'image' | 'video' | 'pdf' | 'thumbnail'): string {
  if (!url) return '';
  // Handle Google Drive links
  if (url.includes('drive.google.com')) {
    const idMatch = url.match(/\/d\/([^/]+)/);
    const idMatchUC = url.match(/id=([^&]+)/);
    const id = idMatch ? idMatch[1] : (idMatchUC ? idMatchUC[1] : null);
    if (id) {
       // If it's a PDF and not a thumbnail request, use uc?export=download
       if (type === 'pdf') {
         return `https://drive.google.com/uc?export=download&id=${id}`;
       }
       // Default and explicit thumbnail both use lh3
       return `https://lh3.googleusercontent.com/d/${id}`;
    }
  }
  return url;
}

export function getYouTubeEmbedId(url: string | undefined): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

export function getVimeoEmbedId(url: string | undefined): string | null {
  if (!url) return null;
  const regExp = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

export function getDirectImageLink(url: string | undefined): string {
  return getDirectLink(url);
}

export function getDirectViewLink(url: string | undefined): string {
  if (!url) return '';
  if (url.includes('drive.google.com')) {
    // For viewing/opening, the standard /view link is best as it handles all pages/PDFs
    if (url.includes('/view')) return url;
    
    const idMatch = url.match(/\/d\/([^/]+)/);
    const idMatchUC = url.match(/id=([^&]+)/);
    const id = idMatch ? idMatch[1] : (idMatchUC ? idMatchUC[1] : null);
    if (id) {
      return `https://drive.google.com/file/d/${id}/view`;
    }
  }
  return url;
}
