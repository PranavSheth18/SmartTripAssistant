
import KenBurnsGallery from '@/components/auth/KenBurnsImages';
import { FaExternalLinkAlt, FaEnvelope } from 'react-icons/fa';

export const metadata = {
    title: 'Authentication | Your Smart Trip Assistant',
    description: 'Login or signup to your Smart Trip Assistant account',
    robots: {
        index: false,
        follow: false
    },
    noindex: true,
    nofollow: true
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen flex">
            {/* Left Column - Auth Forms */}
            <div className="flex-1 flex flex-col justify-center px-8 pt-10 lg:px-16 bg-base-100">
                <div className="auth-children-wrap my-auto">{children}</div>
                <div className="auth-page-footer flex gap-4 justify-center py-5 border-t border-neutral-200 text-sm">
                    <a href="/" target="_blank" className="text-neutral-500 hover:text-neutral-700 flex items-center gap-2"><FaExternalLinkAlt /> Visit Site</a>
                    <span className="text-neutral-500">|</span>
                    <a href="mailto:pranavs1820@gmail.com" className="text-neutral-500 hover:text-neutral-700 flex items-center gap-2"><FaEnvelope /> Support</a>
                    <span className="text-neutral-500">|</span>
                    <a href="/" target="_blank" className="text-neutral-500 hover:text-neutral-700">Copyright &copy; Your Smart Trip Assistant</a>
                </div>
            </div>

            {/* Right Column - Ken Burns Gallery */}
            <div className="hidden lg:flex lg:flex-1 bg-linear-to-br from-primary/20 to-secondary/20">
                <KenBurnsGallery />
            </div>
        </div>
    )
}