import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { SectionTabsBar, ActiveSectionTab, SectionTabCounts } from './components/SectionTabsBar';
import { LoginView } from './views/LoginView';
import { ProductListView } from './views/ProductListView';
import { ProductFormView } from './views/ProductFormView';
import { OffersListView } from './views/OffersListView';
import { OfferFormView } from './views/OfferFormView';
import { TechniciansListView } from './views/TechniciansListView';
import { TechnicianFormView } from './views/TechnicianFormView';
import { supabase, supabaseProjectRef } from './lib/supabaseClient';
import { ProductCategory } from './types';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const { user, isAdmin, isLoading } = useAuth();
  
  // Ignore OAuth callback hash fragments (e.g. #access_token=...) when reading routes
  const getSafeRoutePath = () => {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash && hash.startsWith('/')) return hash;
    return window.location.pathname || '/';
  };

  // Custom router state from URL pathname / hash
  const [currentPath, setCurrentPath] = useState<string>(getSafeRoutePath);

  // Persistent category filter across tabs
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [tabCounts, setTabCounts] = useState<SectionTabCounts>({
    allProducts: null,
    electrical: null,
    construction: null,
    technicians: null,
    offers: null,
  });

  // Sync route on popstate (browser Back / Forward buttons)
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(getSafeRoutePath());
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const fetchTabCounts = useCallback(async () => {
    try {
      const [allRes, elecRes, constRes, techRes, offerRes] = await Promise.all([
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('products').select('*', { count: 'exact', head: true }).eq('category', 'electrical'),
        supabase.from('products').select('*', { count: 'exact', head: true }).eq('category', 'construction'),
        supabase.from('technicians').select('*', { count: 'exact', head: true }),
        supabase.from('offers').select('*', { count: 'exact', head: true }),
      ]);

      setTabCounts((prev) => ({
        allProducts: allRes.count !== null ? allRes.count : prev.allProducts,
        electrical: elecRes.count !== null ? elecRes.count : prev.electrical,
        construction: constRes.count !== null ? constRes.count : prev.construction,
        technicians: techRes.count !== null ? techRes.count : prev.technicians,
        offers: offerRes.count !== null ? offerRes.count : prev.offers,
      }));
    } catch {
      // non-blocking
    }
  }, []);

  useEffect(() => {
    if (user && isAdmin) {
      fetchTabCounts();
    }
  }, [user, isAdmin, fetchTabCounts]);

  const handleSyncProductCounts = useCallback(
    (counts: { allProducts: number; electrical: number; construction: number }) => {
      setTabCounts((prev) => ({
        ...prev,
        allProducts: counts.allProducts,
        electrical: counts.electrical,
        construction: counts.construction,
      }));
    },
    []
  );

  const handleSyncTechniciansCount = useCallback((count: number) => {
    setTabCounts((prev) => ({ ...prev, technicians: count }));
  }, []);

  const handleSyncOffersCount = useCallback((count: number) => {
    setTabCounts((prev) => ({ ...prev, offers: count }));
  }, []);

  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Route matching helper
  const isLoginPage = currentPath === '/login';
  const isAddProductPage = currentPath === '/products/new';
  const editProductMatch = currentPath.match(/^\/products\/([^/]+)\/edit$/);
  const editingProductId = editProductMatch ? editProductMatch[1] : null;

  const isOffersListPage = currentPath === '/offers';
  const isAddOfferPage = currentPath === '/offers/new';
  const editOfferMatch = currentPath.match(/^\/offers\/([^/]+)\/edit$/);
  const editingOfferId = editOfferMatch ? editOfferMatch[1] : null;

  const isTechniciansListPage = currentPath === '/technicians';
  const isAddTechnicianPage = currentPath === '/technicians/new';
  const editTechnicianMatch = currentPath.match(/^\/technicians\/([^/]+)\/edit$/);
  const editingTechnicianId = editTechnicianMatch ? editTechnicianMatch[1] : null;

  const isFormPage = Boolean(
    isAddProductPage ||
      editingProductId ||
      isAddOfferPage ||
      editingOfferId ||
      isAddTechnicianPage ||
      editingTechnicianId
  );

  const activeSectionTab: ActiveSectionTab =
    isTechniciansListPage || isAddTechnicianPage || editingTechnicianId
      ? 'technicians'
      : isOffersListPage || isAddOfferPage || editingOfferId
      ? 'offers'
      : categoryFilter;

  const handleSelectCategory = (category: 'all' | ProductCategory) => {
    setCategoryFilter(category);
    if (currentPath !== '/') {
      navigate('/');
    }
  };

  const sectionTabsElement = (
    <SectionTabsBar
      activeTab={activeSectionTab}
      counts={tabCounts}
      onSelectCategory={handleSelectCategory}
      onNavigateToTechnicians={() => navigate('/technicians')}
      onNavigateToOffers={() => navigate('/offers')}
    />
  );

  // Global Auth Guard: Redirect unauthenticated or non-admin users to /login
  useEffect(() => {
    if (!isLoading) {
      if ((!user || !isAdmin) && !isLoginPage) {
        navigate('/login');
      } else if (user && isAdmin && isLoginPage) {
        navigate('/');
      }
    }
  }, [user, isAdmin, isLoading, isLoginPage]);

  // Loading Screen while authenticating
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f2efeb] flex flex-col items-center justify-center gap-3 text-[#1a1716] font-mono">
        <Loader2 className="w-8 h-8 text-[#2e4a3d] animate-spin" />
        <div className="text-xs font-semibold tracking-widest uppercase">
          Verifying Admin Session...
        </div>
        <div className="text-[10px] text-[#1a1716]/60">public.admin_users (RLS) &bull; {supabaseProjectRef}</div>
      </div>
    );
  }

  // If not logged in or on /login route, show Login screen
  if (!user || !isAdmin || isLoginPage) {
    return (
      <LoginView
        onSuccess={() => {
          navigate('/');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f2efeb] text-[#1a1716] flex flex-col font-sans antialiased">
      {/* Admin Top Navigation Bar */}
      <Navbar
        currentPath={currentPath}
        onNavigate={(path) => {
          if (path === '/') {
            setCategoryFilter('all');
          }
          navigate(path);
        }}
      />

      {/* Main App Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isFormPage && (
          <div className="mb-6 bg-white p-3 border border-[#1a1716]/10 shadow-2xs flex items-center">
            {sectionTabsElement}
          </div>
        )}

        {isAddTechnicianPage ? (
          <TechnicianFormView
            onCancel={() => navigate('/technicians')}
            onSuccess={() => {
              fetchTabCounts();
              navigate('/technicians');
            }}
          />
        ) : editingTechnicianId ? (
          <TechnicianFormView
            technicianId={editingTechnicianId}
            onCancel={() => navigate('/technicians')}
            onSuccess={() => {
              fetchTabCounts();
              navigate('/technicians');
            }}
          />
        ) : isTechniciansListPage ? (
          <TechniciansListView
            onCreateTechnician={() => navigate('/technicians/new')}
            onEditTechnician={(id) => navigate(`/technicians/${id}/edit`)}
            tabBar={sectionTabsElement}
            onSyncCount={handleSyncTechniciansCount}
          />
        ) : isAddOfferPage ? (
          <OfferFormView
            onCancel={() => navigate('/offers')}
            onSuccess={() => {
              fetchTabCounts();
              navigate('/offers');
            }}
          />
        ) : editingOfferId ? (
          <OfferFormView
            offerId={editingOfferId}
            onCancel={() => navigate('/offers')}
            onSuccess={() => {
              fetchTabCounts();
              navigate('/offers');
            }}
          />
        ) : isOffersListPage ? (
          <OffersListView
            onCreateOffer={() => navigate('/offers/new')}
            onEditOffer={(id) => navigate(`/offers/${id}/edit`)}
            tabBar={sectionTabsElement}
            onSyncCount={handleSyncOffersCount}
          />
        ) : isAddProductPage ? (
          <ProductFormView
            onCancel={() => navigate('/')}
            onSuccess={() => {
              fetchTabCounts();
              navigate('/');
            }}
          />
        ) : editingProductId ? (
          <ProductFormView
            productId={editingProductId}
            onCancel={() => navigate('/')}
            onSuccess={() => {
              fetchTabCounts();
              navigate('/');
            }}
          />
        ) : (
          <ProductListView
            onAddProduct={() => navigate('/products/new')}
            onEditProduct={(id) => navigate(`/products/${id}/edit`)}
            categoryFilter={categoryFilter}
            onSelectCategory={handleSelectCategory}
            tabBar={sectionTabsElement}
            onSyncProductCounts={handleSyncProductCounts}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AuthProvider>
  );
}
