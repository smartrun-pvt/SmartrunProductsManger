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
import { Loader2, Plus } from 'lucide-react';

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

  // Context-aware floating action button configuration
  const isAnyFormPage =
    isAddProductPage ||
    Boolean(editingProductId) ||
    isAddTechnicianPage ||
    Boolean(editingTechnicianId) ||
    isAddOfferPage ||
    Boolean(editingOfferId);

  const floatingAction = isTechniciansListPage
    ? {
        id: 'btn-add-new-technician',
        label: 'Add Technician',
        onClick: () => navigate('/technicians/new'),
      }
    : isOffersListPage
    ? {
        id: 'btn-add-new-offer',
        label: 'Add Offer',
        onClick: () => navigate('/offers/new'),
      }
    : categoryFilter === 'electrical'
    ? {
        id: 'btn-add-new-product',
        label: 'Add Electrical Item',
        onClick: () => navigate('/products/new'),
      }
    : categoryFilter === 'construction'
    ? {
        id: 'btn-add-new-product',
        label: 'Add Construction Item',
        onClick: () => navigate('/products/new'),
      }
    : {
        id: 'btn-add-new-product',
        label: 'Add Product',
        onClick: () => navigate('/products/new'),
      };

  const initialProductCategory: ProductCategory =
    categoryFilter === 'construction' ? 'construction' : 'electrical';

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
        tabsBar={sectionTabsElement}
      />

      {/* Main App Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
            onSyncCount={handleSyncOffersCount}
          />
        ) : isAddProductPage ? (
          <ProductFormView
            initialCategory={initialProductCategory}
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
            refreshTrigger={0}
            onSyncProductCounts={handleSyncProductCounts}
          />
        )}
      </main>

      {/* Context-Aware Floating Action Button (Bottom-Right Corner) */}
      {!isAnyFormPage && (
        <button
          type="button"
          id={floatingAction.id}
          onClick={floatingAction.onClick}
          aria-label={floatingAction.label}
          title={floatingAction.label}
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#2e4a3d] hover:bg-[#233a2f] active:bg-[#1b2e25] text-white text-xs font-mono uppercase tracking-widest font-semibold shadow-lg hover:shadow-xl border border-white/15 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{floatingAction.label}</span>
        </button>
      )}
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
