export interface GalleryImage {
  id?: string;
  url: string;
  caption: string;
  title?: string;
  description?: string;
  type?: 'image' | 'video';
  createdAt: number;
}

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
  heroStudentsImageUrl?: string;
  inscriptionsUrl?: string;
  scholarshipsUrl?: string;
  uniformPdfUrl?: string;
  uniformImageUrl?: string;
  schoolName?: string;
  sidebarSubtitle?: string;
  sidebarColor?: string;
  sidebarWidth?: number;
  statsClassrooms?: string;
  statsStudents?: string;
  statsTeachers?: string;
  statsYears?: string;
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  facebookUrl?: string;
  heroFacebookBtnText?: string;
  heroPrimaryBtnText?: string;
  heroPrimaryBtnLink?: string;
  heroPrimaryBtnLabelConfig?: string;
  heroPrimaryBtnLinkConfig?: string;
  heroSecondaryBtnText?: string;
  heroSecondaryBtnLink?: string;
  heroSecondaryBtnLabelConfig?: string;
  heroSecondaryBtnLinkConfig?: string;
  heroPrimaryBtnTitleConfig?: string;
  heroSecondaryBtnTitleConfig?: string;
  customLinkName?: string;
  customLinkUrl?: string;
  schoolCCT?: string;
  institutionInfo?: string;
  quickLinks?: {title: string; subtitle: string; icon: string; link: string; color: string}[];
}

export interface FAQ {
  id?: string;
  question: string;
  answer: string;
}

export interface AlertBanner {
  id?: string;
  message: string;
  type: 'info' | 'warning' | 'danger';
  isActive: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'viewer';
}
