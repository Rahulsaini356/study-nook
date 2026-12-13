import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Study Nook ♡ — CA Intermediate Study Command Centre',
    short_name: 'Study Nook ♡',
    description:
      'Personal CA Intermediate September 2027 study diary, lecture tracker, backlogs, tests, and reminders.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5EDE4',
    theme_color: '#B84A6E',
  };
}
