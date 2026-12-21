import type {Metadata} from 'next';import './globals.css';
export const metadata:Metadata={title:'Sree Laxmi Automobiles | Business Management',description:'Sree Laxmi Automobiles business management platform'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
