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
    id: 'dreamly5',
    title: 'Dreamly5',
    description:
      'Dreamly5 Music — Lossless Audio, Synced Lyrics & Live TV. A dark-themed, high-quality music player that offers offline listening, lyrics that scroll in time, a 10-band equalizer, new regional releases, playlists synced through the cloud, and Live TV.',
    image: '/create/dreamly5image.jpg',
    imageAlt: 'Dreamly5',
    imageFit: 'contain',
    ctaLabel: 'Listen Now',
    href: 'https://dreamly5.pages.dev',
    external: true,
    previewUrl: 'https://dreamly5.pages.dev'
  },
  {
    id: 'dreamly7',
    title: 'Dreamly7',
    description:
      'Dreamly7 - Watch Movies, TV Shows & Series Online. A streaming site for finding and watching new movies, popular TV shows and trending web series, with browsing by genre, network and top-rated titles.',
    image: '/create/dreamly7image.jpg',
    imageAlt: 'Dreamly7',
    imageFit: 'contain',
    ctaLabel: 'Watch Now',
    href: 'https://dreamly7.pages.dev',
    external: true,
    previewUrl: 'https://dreamly7.pages.dev'
  },
  {
    id: 'mukesh-music-4u',
    title: 'Mukesh Music 4u',
    description: 'MUKESH MUSIC 4U is an online ad free music player.',
    image: '/create/MukeshMusic4uimage.jpg',
    imageAlt: 'Mukesh Music 4u',
    imageFit: 'contain',
    ctaLabel: 'Listen Now',
    href: 'https://mukeshmusic4u.pages.dev',
    external: true,
    previewUrl: 'https://mukeshmusic4u.pages.dev'
  },
  {
    id: 'dreamly-cube',
    title: 'Dreamly Cube',
    description:
      "See if you can solve this classic 3D Rubik's Cube puzzle game. Choose 2×2×2 up to 5×5×5 cube sizes, track your best times and averages, customize color themes, and play smoothly on desktop or mobile.",
    image: '/create/dreamlycubeimage.jpg',
    imageAlt: 'Dreamly Cube',
    imageFit: 'contain',
    ctaLabel: 'Play',
    href: '/Cube/index.html'
  },
  {
    id: 'kk-xstream-live',
    title: 'KK Xstream LIVE',
    description:
      "KK Xstream LIVE - Kanyakumari's live tv website. Live TV channels in Live News Channel, Local Cable TV Channels etc.\n\nWatch unlimited HD Channels & Online Radio. Stream ad free and live TV without subscription.",
    image: '/create/kkxstreamlivetvimage.jpg',
    imageAlt: 'KK Xstream LIVE',
    imageFit: 'contain',
    ctaLabel: 'Watch LIVE TV',
    href: 'https://kkxstreamlive.pages.dev',
    external: true,
    previewUrl: 'https://kkxstreamlive.pages.dev'
  },
  {
    id: 'super-mario-bros',
    title: 'Super Mario Bros',
    description:
      'Play the full online classic side-scrolling Super Mario Bros game with no limits! Features 4 Worlds (8 stages) including Overworld, Underground, Sky, Sunset & Castle Boss arenas, warp pipe bonus rooms, Mushroom/Fire Flower/Star power-ups, Unlimited Lives mode, all stages unlocked, chiptune audio, and full desktop & mobile controls.',
    image: '/create/supermariobrosimage.png',
    imageAlt: 'Super Mario Bros',
    imageFit: 'contain',
    ctaLabel: 'Play Now',
    href: '/mario'
  }
];

export const BLOG_POSTS: BlogPost[] = [];

export const PREVIEW_PRESETS: PreviewPreset[] = [
  { label: 'Dreamly5', url: 'https://dreamly5.pages.dev' },
  { label: 'Dreamly7', url: 'https://dreamly7.pages.dev' },
  { label: 'Mukesh Music 4u', url: 'https://mukeshmusic4u.pages.dev' },
  { label: 'KK Xstream LIVE', url: 'https://kkxstreamlive.pages.dev' }
];

export const PREVIEW_DEVICES: PreviewDeviceSpec[] = [
  { id: 'desktop', name: 'Desktop', width: 1920, height: 1080 },
  { id: 'tablet', name: 'Tablet', width: 1180, height: 820, rotatable: true },
  { id: 'mobile', name: 'Phone', width: 390, height: 844, rotatable: true },
  { id: 'tv', name: '4K Smart TV', width: 3840, height: 2160 }
];
