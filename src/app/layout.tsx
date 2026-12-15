import type { Metadata } from 'next';
import { Nunito_Sans, Roboto_Slab } from 'next/font/google';
import { FocalPointTuner } from '@/components/dev/FocalPointTuner';
import './globals.css';

const robotoSlab = Roboto_Slab({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-roboto-slab',
  display: 'swap',
});

const nunitoSans = Nunito_Sans({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-nunito-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://vioba.org'),
  title: {
    default: 'VIOBA — Vì một Việt Nam già hóa chủ động',
    template: '%s | VIOBA',
  },
  description:
    'Vietnam Organisation for Better Ageing (VIOBA) — Giải pháp sáng tạo cho xã hội già hóa, học tập suốt đời, tư vấn và đồng hành cùng người cao tuổi Việt Nam.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${robotoSlab.variable} ${nunitoSans.variable}`}>
      <body className="min-h-screen bg-white text-vioba-ink antialiased">
        {children}
        {process.env.NODE_ENV === 'development' ? <FocalPointTuner /> : null}
      </body>
    </html>
  );
}
