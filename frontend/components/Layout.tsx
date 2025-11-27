'use client';

import { useAuthStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Brain, LogOut, User, Menu, X, Loader2 } from 'lucide-react';

export default function Layout({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: string;
}) {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [checking, setChecking] = useState(true);

  // Determine dashboard based on role
  const dashboardPath = useCallback(() => {
    if (!user) return '/auth/login';

    if (user.roles?.includes('SUPER_ADMIN')) return '/admin';
    if (user.roles?.includes('COLLEGE_MANAGER')) return '/manager';
    if (user.roles?.includes('TEACHER')) return '/teacher';
    if (user.roles?.includes('STUDENT')) return '/student/dashboard';

    return '/dashboard';
  }, [user]);

  // AUTH CHECK
  useEffect(() => {
    if (user !== undefined) setChecking(false);

    // Not logged in
    if (user === null) {
      router.push('/auth/login');
      return;
    }

    // Logged in but wrong role
    if (user && role && !user.roles.includes(role)) {
      router.push(dashboardPath());
    }
  }, [user, role, router, dashboardPath]);

  // Loading state
  if (checking || user === undefined) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-purple-500" />
      </div>
    );
  }

  // Handle logout
  const logoutUser = () => {
    logout();
    router.push('/auth/login');
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* TOP NAVBAR */}
      <nav className="bg-black/70 border-b border-purple-500/10 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-5">
          <div className="h-16 flex items-center justify-between">

            {/* LOGO */}
            <Link href={dashboardPath()} className="flex items-center space-x-2">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 blur-lg opacity-40 rounded-xl"></div>
                <div className="relative bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-xl shadow-lg">
                  <Brain className="h-5 w-5 text-white" />
                </div>
              </div>
              <div>
                <p className="text-xl font-extrabold bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
                  YDS EduAI
                </p>
                <p className="text-xs text-purple-400">AI Learning Suite</p>
              </div>
            </Link>

            {/* DESKTOP USER SECTION */}
            <div className="hidden md:flex items-center space-x-5">
              <div className="flex items-center space-x-2 bg-gray-900 px-4 py-2 rounded-xl border border-purple-500/20">
                <User className="h-4 w-4 text-purple-400" />
                <span className="font-bold">{user?.name}</span>
                <span className="text-xs bg-gradient-to-r from-purple-500 to-pink-500 px-2 py-1 rounded-full">
                  {user?.activeRole}
                </span>
              </div>

              <button
                onClick={logoutUser}
                className="text-gray-300 hover:text-red-400 px-4 py-2 rounded-lg transition font-bold flex items-center space-x-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>

            {/* MOBILE MENU TOGGLE */}
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden p-2 rounded-lg text-gray-200"
            >
              {mobileMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* MOBILE MENU */}
        {mobileMenu && (
          <div className="md:hidden border-t border-purple-500/20 px-4 py-5 space-y-4 bg-black/90">

            <div className="flex items-center space-x-3 pb-3 border-b border-purple-500/10">
              <User className="h-5 w-5 text-purple-400" />
              <div>
                <p className="font-bold">{user.name}</p>
                <p className="text-gray-400 text-xs">{user.activeRole}</p>
              </div>
            </div>

            <Link
              href={dashboardPath()}
              onClick={() => setMobileMenu(false)}
              className="block px-3 py-2 bg-gray-900 rounded-lg text-gray-200 hover:bg-purple-500/10"
            >
              Dashboard
            </Link>

            <button
              onClick={() => {
                logoutUser();
                setMobileMenu(false);
              }}
              className="w-full px-3 py-2 bg-gray-900 rounded-lg text-red-400 hover:bg-red-500/10 flex items-center space-x-2"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </nav>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-5 py-8">{children}</main>
    </div>
  );
}
