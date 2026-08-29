import './globals.css';
import { Toaster } from 'react-hot-toast';

export const metadata = {
  title: 'Enterprise P2P Ledger',
  description: 'Money Movement Application - Hackathon',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Toaster position="top-right" />
        {children}
      </body>
    </html>
  );
}
