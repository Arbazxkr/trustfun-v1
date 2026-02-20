import { Suspense } from 'react';
import ProfileApp from './ProfileApp';
import { Loader2 } from 'lucide-react';

export const metadata = {
    title: 'Profile',
    description: 'Manage your portfolio, tokens, and royalties on TrustFUN.',
};

export default function ProfilePage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
                <Loader2 className="animate-spin text-yellow-500 w-8 h-8" />
            </div>
        }>
            <ProfileApp />
        </Suspense>
    );
}
