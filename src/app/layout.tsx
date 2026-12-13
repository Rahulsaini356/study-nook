import type { Metadata, Viewport } from 'next';
import { Lora, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-serif-diary',
  weight: ['500', '600', '700'],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans-diary',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Study Nook ♡ — CA Intermediate Study Command Centre',
  description:
    'Personal digital study diary & academic command centre for CA Intermediate September 2027 preparation.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Study Nook ♡',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F5EDE4',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${lora.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F5EDE4] text-[#1F1917] font-sans selection:bg-[#F5C6D6] selection:text-[#5A172D]">
        {children}
      </body>
    </html>
  );
}
