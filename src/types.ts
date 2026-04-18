export interface StudentLifeItem {
  id?: string;
  title: string;
  description: string;
  type: 'image' | 'video' | 'pdf';
  url: string;
  createdAt: number;
}

export interface SubjectFile {
  name: string;
  url: string;
  type: 'image' | 'pdf';
}

export interface Subject {
  id?: string;
  gradeId: string;
  name: string;
  description: string;
  files: SubjectFile[];
}

export interface Grade {
  id?: string;
  level: string;
  description: string;
}

export interface Project {
  id?: string;
  title: string;
  description: string;
  category: string;
  fileUrl: string;
  date: number;
}

export interface NewsItem {
  id?: string;
  title: string;
  content: string;
  type: 'photo' | 'video' | 'pdf' | 'link' | 'thought';
  mediaUrl?: string;
  externalLink?: string;
  date: number;
}

export interface SchoolEvent {
  id?: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string;
  imageUrl?: string;
}

export interface ContactMessage {
  id?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: number;
}

export interface SchoolConfig {
  virtualTourUrl: string;
  sepCalendarUrl: string;
  schoolRulesUrl: string;
  heroImageUrl?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'viewer';
}
