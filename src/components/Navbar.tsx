import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  tabsBar?: React.ReactNode;
}

export function Navbar({
  onNavigate,
  tabsBar,
}: NavbarProps) {
  const { user, signOut } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [gravatarUrl, setGravatarUrl] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
      }
    };

    if (isProfileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileOpen]);

  // Derive initial & display info
  const userEmail = user?.email || '';
  const initial = (userEmail.charAt(0) || 'A').toUpperCase();
  const displayName = user?.user_metadata?.full_name || userEmail.split('@')[0] || 'Administrator';

  const rawOauthAvatar =
    (typeof user?.user_metadata?.avatar_url === 'string' && user.user_metadata.avatar_url) ||
    (typeof user?.user_metadata?.picture === 'string' && user.user_metadata.picture) ||
    '';
  const oauthAvatarUrl = (() => {
    if (!rawOauthAvatar) return null;
    try {
      const parsed = new URL(rawOauthAvatar);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? rawOauthAvatar : null;
    } catch {
      return null;
    }
  })();

  // Fallback: fetch email avatar from Gravatar using SHA-256 hash when no OAuth photo is available
  useEffect(() => {
    setAvatarFailed(false);
    setGravatarUrl(null);

    if (oauthAvatarUrl || !userEmail || typeof crypto === 'undefined' || !crypto.subtle) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const normalized = userEmail.trim().toLowerCase();
        const data = new TextEncoder().encode(normalized);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashHex = Array.from(new Uint8Array(hashBuffer))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        if (!cancelled) {
          setGravatarUrl(`https://gravatar.com/avatar/${hashHex}?d=404&s=160`);
        }
      } catch {
        // Fallback to initial letter
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userEmail, oauthAvatarUrl]);

  const avatarUrl = !avatarFailed ? oauthAvatarUrl || gravatarUrl : null;

  return (
    <header id="app-navbar" className="bg-[#2e4a3d] text-white border-b border-[#1a1716]/20 sticky top-0 z-40 shadow-xs w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-16 py-2.5 sm:py-0 gap-3">
          {/* Heading */}
          <div className="flex items-center min-w-0">
            <button
              id="brand-logo-btn"
              onClick={() => onNavigate('/')}
              className="flex items-center text-left group transition cursor-pointer min-w-0"
            >
              <div>
                <h1 className="font-display text-lg sm:text-2xl font-semibold italic tracking-tight text-white leading-tight">
                  Product Portfolio &amp; Inventory
                </h1>
              </div>
            </button>
          </div>

          {/* Profile Avatar & Gmail-style Dropdown */}
          <div className="relative" ref={profileMenuRef}>
            {/* Profile Avatar Trigger */}
            <button
              id="navbar-profile-avatar-btn"
              type="button"
              onClick={() => setIsProfileOpen((prev) => !prev)}
              aria-expanded={isProfileOpen}
              aria-haspopup="true"
              className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-sm transition-all cursor-pointer select-none shadow-xs ${
                isProfileOpen
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#2e4a3d] bg-amber-500 text-white'
                  : 'bg-amber-600/90 hover:bg-amber-500 text-white hover:ring-2 hover:ring-white/50'
              }`}
              title={`Google Account: ${userEmail}`}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initial
              )}
            </button>

            {/* Gmail-Style Dropdown Menu Box */}
            {isProfileOpen && (
              <div 
                id="profile-dropdown-box"
                className="absolute right-0 top-full mt-2.5 w-80 sm:w-88 bg-white text-slate-800 rounded-3xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
              >
                {/* Profile Center Card */}
                <div className="px-6 pt-6 pb-3 text-center flex flex-col items-center">
                  {/* Large Gmail-Style Avatar */}
                  <div className="relative mb-3">
                    <div className="w-20 h-20 rounded-full overflow-hidden bg-gradient-to-tr from-amber-600 to-amber-400 text-white flex items-center justify-center font-display text-3xl font-bold shadow-md ring-4 ring-amber-50">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        initial
                      )}
                    </div>
                    <span 
                      className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center"
                      title="Active Session"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                    </span>
                  </div>

                  {/* Greeting & Name */}
                  <h3 className="font-display font-semibold text-lg text-slate-900 tracking-tight capitalize">
                    Hi, {displayName}!
                  </h3>

                  {/* User Login Email */}
                  {userEmail && (
                    <p className="mt-0.5 text-xs font-mono text-slate-500 truncate max-w-full">
                      {userEmail}
                    </p>
                  )}

                  {/* Admin Badge */}
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-mono font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Administrator • Full Access</span>
                  </div>
                </div>

                {/* Sign Out Action Area (Gmail Pill Design) */}
                <div className="px-5 pt-2 pb-5 flex flex-col items-center gap-3">
                  <button
                    id="btn-profile-signout"
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      signOut();
                    }}
                    className="w-full py-2.5 px-5 rounded-full border border-slate-300 hover:border-rose-300 hover:bg-rose-50/70 active:bg-rose-100 text-slate-700 hover:text-rose-700 font-mono text-xs uppercase tracking-wider font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                  >
                    <LogOut className="w-4 h-4 text-slate-500 group-hover:text-rose-600" />
                    <span>Sign out</span>
                  </button>

                  <div className="flex items-center justify-center gap-3 text-[10px] text-slate-400 font-mono pt-1">
                    <span>Privacy Policy</span>
                    <span>&bull;</span>
                    <span>Terms of Service</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Persistent Second Navbar Row: Seamless Green Tabs Bar Matching First Row */}
      {tabsBar && (
        <div className="w-full text-white">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            {tabsBar}
          </div>
        </div>
      )}
    </header>
  );
}
