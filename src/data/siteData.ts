import {
  BlogPost,
  ExperienceItem,
  PortfolioProject,
  PreviewDeviceSpec,
  PreviewPreset,
  SocialLink,
  ThemeId,
  ThemeOption
} from '../types';

export const LOGO_GIF_URL = '/assets/aistudio/Mukesh_ghost_style_1ce595af.gif';
export const PROFILE_PHOTO_URL = '/assets/aistudio/mukeshbimage_9ab10caf.jpg';

export const CONTACT_EMAIL = 'mukeshbkonetvm@gmail.com';
export const CONTACT_PHONE_RAW = '+918754144913';
export const CONTACT_PHONE_DISPLAY = '+91 8754144913';
export const CONTACT_LOCATION = 'KK District, Tamilnadu';
export const FORMSUBMIT_URL = 'https://formsubmit.co/ajax/mukeshbkonetvm@gmail.com';

export const HERO_SLIDES: Array<{ src: string; alt: string }> = [
  { src: '/images/slider/slide1.png', alt: 'Mukesh B' },
  { src: '/images/slider/slide2.jpg', alt: 'Mukesh B photo 2' },
  { src: '/images/slider/slide3.jpg', alt: 'Aesthetic vibe' }
];

export const HERO_ROTATING_WORDS = [' Everyone!'];

export const SOCIAL_LINKS: SocialLink[] = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/mukeshb2305/',
    icon: '/images/icons/instagram.svg',
    alt: 'Instagram'
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/MukeshB2305/',
    icon: '/images/icons/facebook.svg',
    alt: 'Facebook'
  },
  {
    label: 'Twitter',
    href: 'https://twitter.com/MukeshB2305/',
    icon: '/images/icons/twitter.svg',
    alt: 'Twitter'
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/channel/UCAxNNxxSIBM8PsQBH39Ftjw',
    icon: '/images/icons/youtube.svg',
    alt: 'YouTube'
  },
  {
    label: 'WhatsApp',
    href: 'https://wa.me/918754144913',
    icon: '/images/icons/whatsapp.svg',
    alt: 'WhatsApp'
  }
];

export const THEMES: ThemeOption[] = [
  {
    id: ThemeId.Red,
    label: 'Red theme',
    swatch: '#c70039',
    accent: '#c70039',
    soft: 'rgba(199, 0, 57, 0.24)',
    border: 'rgba(199, 0, 57, 0.5)'
  },
  {
    id: ThemeId.Purple,
    label: 'Purple theme',
    swatch: '#481380',
    accent: '#481380',
    soft: 'rgba(72, 19, 128, 0.34)',
    border: 'rgba(72, 19, 128, 0.65)'
  },
  {
    id: ThemeId.Malt,
    label: 'Teal theme',
    swatch: '#00909e',
    accent: '#00909e',
    soft: 'rgba(0, 144, 158, 0.28)',
    border: 'rgba(0, 144, 158, 0.58)'
  },
  {
    id: ThemeId.Green,
    label: 'Green theme',
    swatch: '#04A777',
    accent: '#04A777',
    soft: 'rgba(4, 167, 119, 0.28)',
    border: 'rgba(4, 167, 119, 0.58)'
  },
  {
    id: ThemeId.Blue,
    label: 'Blue theme',
    swatch: '#035aa6',
    accent: '#035aa6',
    soft: 'rgba(3, 90, 166, 0.32)',
    border: 'rgba(3, 90, 166, 0.6)'
  },
  {
    id: ThemeId.Orange,
    label: 'Orange theme',
    swatch: '#dd7631',
    accent: '#bc3908',
    soft: 'rgba(188, 57, 8, 0.28)',
    border: 'rgba(188, 57, 8, 0.58)'
  }
];

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    company: 'KONE Elevator India Private Limited',
    status: 'Current company',
    current: true
  },
  {
    company: 'Schindler Elevators',
    status: 'Previous company'
  },
  {
    company: 'Otis Elevator Company',
    status: 'Previous company'
  }
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'kk-xstream-live',
    title: 'KK Xstream LIVE',
    description:
      "KK Xstream LIVE - Kanyakumari's live tv website. Live TV channels in Live News Channel, Local Cable TV Channels etc.\n\nWatch unlimited HD Channels & Online Radio. Stream ad free and live TV without subscription.",
    image: '/assets/aistudio/1b14d1e7-a4fb-44ac-a965-a85fdd901f26_97adb15a.png',
    imageAlt: 'KK Xstream LIVE',
    imageFit: 'contain',
    ctaLabel: 'Watch LIVE TV',
    href: 'https://kkxstreamlive.pages.dev',
    external: true,
    previewUrl: 'https://kkxstreamlive.pages.dev'
  },
  {
    id: 'mukesh-music-4u',
    title: 'Mukesh Music 4u',
    description: 'MUKESH MUSIC 4U is an online ad free music player.',
    image: '/assets/aistudio/63d57eda-2f23-44c2-823b-af3f60a0dc08_b0151e49.png',
    imageAlt: 'Mukesh Music 4u',
    imageFit: 'contain',
    ctaLabel: 'Listen Now',
    href: 'https://mukeshmusic4u.pages.dev',
    external: true,
    previewUrl: 'https://mukeshmusic4u.pages.dev'
  },
  {
    id: 'the-cube',
    title: 'The Cube',
    description:
      "The Mini Rubik's Cube (aka the Pocket Cube) is a simpler version of the original Rubik's Cube. Instead of having 3x3x3 blocks it only has 2x2x2. Solving this puzzle is equivalent to solving only the corners of the Rubik's Cube.",
    image: 'https://i.ibb.co/vVdQ5bx/Cube.jpg',
    imageAlt: 'The Cube',
    ctaLabel: 'Play',
    href: '/Cube/index.html'
  },
  {
    id: 'live-sports',
    title: '🔴LIVE Sports',
    description: 'Live Sports Channel',
    image: 'https://i.ibb.co/5KsJLFb/Live-sports.jpg',
    imageAlt: 'Live Sports',
    ctaLabel: 'Watch',
    href: '#portfolio',
    disabled: true
  },
  {
    id: 'online-radio',
    title: 'Online Radio',
    description: 'Online FM Radio',
    image: 'https://i.ibb.co/5BDjrh5/Online-Radio.jpg',
    imageAlt: 'Online Radio',
    ctaLabel: 'Coming Soon',
    href: '#portfolio',
    disabled: true
  }
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'think',
    title: 'Think 🤔',
    date: '8 May, 20',
    excerpt: 'Always remember that you are absolutely unique. Just like everyone else.',
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ0VFeEbvQmxAeyeoqjBoOXqaqu9C9RrbQWuQ&usqp=CAU',
    imageAlt: 'Think blog post'
  }
];

export const PREVIEW_PRESETS: PreviewPreset[] = [
  { label: 'KK Xstream LIVE', url: 'https://kkxstreamlive.pages.dev' },
  { label: 'Mukesh Music 4u', url: 'https://mukeshmusic4u.pages.dev' },
  { label: 'Online Website Previewer', url: 'https://onlinewebsitepreviewer.com' },
  { label: 'Example.com', url: 'https://example.com' }
];

export const PREVIEW_DEVICES: PreviewDeviceSpec[] = [
  { id: 'desktop', name: 'Desktop', width: 1920, height: 1080 },
  { id: 'tablet', name: 'Tablet', width: 1180, height: 820, rotatable: true },
  { id: 'mobile', name: 'Phone', width: 390, height: 844, rotatable: true },
  { id: 'tv', name: '4K Smart TV', width: 3840, height: 2160 }
];
