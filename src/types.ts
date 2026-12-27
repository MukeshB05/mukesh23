export enum SectionId {
  Home = 'header',
  About = 'about',
  Portfolio = 'portfolio',
  Blog = 'blog',
  Contact = 'contact'
}

export enum ThemeId {
  Red = 'color-red',
  Purple = 'color-purple',
  Malt = 'color-malt',
  Green = 'color-green',
  Blue = 'color-blue',
  Orange = 'color-orange'
}

export enum PreviewMode {
  All = 'all',
  Desktop = 'desktop',
  Tablet = 'tablet',
  Mobile = 'mobile',
  Tv = 'tv'
}

export type DeviceKind = 'desktop' | 'tablet' | 'mobile' | 'tv';

export interface ThemeOption {
  id: ThemeId;
  label: string;
  swatch: string;
  accent: string;
  soft: string;
  border: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: string;
  alt: string;
}

export interface ExperienceItem {
  company: string;
  status: string;
  current?: boolean;
}

export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  imageFit?: 'cover' | 'contain';
  ctaLabel: string;
  href: string;
  external?: boolean;
  disabled?: boolean;
  previewUrl?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  date: string;
  excerpt: string;
  image: string;
  imageAlt: string;
}

export interface PreviewPreset {
  label: string;
  url: string;
}

export interface PreviewDeviceSpec {
  id: DeviceKind;
  name: string;
  width: number;
  height: number;
  rotatable?: boolean;
}
