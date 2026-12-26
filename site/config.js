export const CONFIG = {
  brand: 'armusic',
  contact: {
    email: 'armusicmexico@me.com',
    whatsapp: '525517983970', // digits only, with country code
    phoneDisplay: '+52 55 1798 3970',
    instagram: 'armusic_mx', // handle without @
  },
  // Request form: access key from web3forms.com, sent by them to our email. It is meant to be public.
  web3formsKey: '2db4d01b-3b1d-49c5-b2bd-7304d8139ab7',

  // Hero background: muted clips played one after another, in this order, then from the start again.
  // Leave the list empty to show only the photo.
  heroVideo: {
    clips: [
      'assets/video/hero-1.mp4',
      'assets/video/hero-2.mp4',
      'assets/video/hero-3.mp4',
      'assets/video/hero-4.mp4',
      'assets/video/hero-5.mp4',
    ],
  },

  // "En acción" row. format: 'vertical' (9:16) or 'horizontal' (16:9). Add src for a video; without src the card shows its photo.
  videos: [
    { title: 'Primer baile en el jardín', format: 'horizontal', src: 'assets/video/baile-jardin.mp4', poster: 'assets/video/baile-jardin.jpg' },
    { title: 'La pista desde la cabina', format: 'vertical', src: 'assets/video/evento-5.mp4', poster: 'assets/video/evento-5.jpg' },
    { title: 'Fiesta con los novios', format: 'horizontal', src: 'assets/video/evento-1.mp4', poster: 'assets/video/evento-1.jpg' },
    { title: 'Energía en la pista', format: 'vertical', src: 'assets/video/evento-4.mp4', poster: 'assets/video/evento-4.jpg' },
    { title: 'Baile de novios bajo la carpa', format: 'horizontal', src: 'assets/video/baile-carpa.mp4', poster: 'assets/video/baile-carpa.jpg' },
    { title: 'Montaje en el jardín', format: 'vertical', src: 'assets/video/evento-6.mp4', poster: 'assets/video/evento-6.jpg' },
    { title: 'Primer baile bajo las esferas', format: 'horizontal', src: 'assets/video/baile-esferas.mp4', poster: 'assets/video/baile-esferas.jpg' },
    { title: 'Decoración y ambiente', format: 'vertical', src: 'assets/video/evento-7.mp4', poster: 'assets/video/evento-7.jpg' },
    { title: 'Luces y fiesta', format: 'horizontal', src: 'assets/video/evento-3.mp4', poster: 'assets/video/evento-3.jpg' },
    { title: 'Montaje en la hacienda', format: 'vertical', src: 'assets/video/evento-8.mp4', poster: 'assets/video/evento-8.jpg' },
    { title: 'Ambiente de noche', format: 'horizontal', src: 'assets/video/evento-2.mp4', poster: 'assets/video/evento-2.jpg' },
  ],
}
