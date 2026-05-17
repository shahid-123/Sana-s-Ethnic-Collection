/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, collection, getDocs, limit, query } from "firebase/firestore";
import { auth, db } from "./lib/firebase";
import { UserProfile, Product, OrderItem } from "./lib/utils";
import { Sparkles } from "lucide-react";

// Pages
import Auth from "./pages/Auth";
import StoreDetail from "./pages/StoreDetail";
import Cart from "./pages/Cart";
import CustomerOrders from "./pages/CustomerOrders";
import OwnerDashboard from "./pages/OwnerDashboard";

// Components
import { Navbar } from "./components/Navbar";

function Home({ onAddToCart, user }: { onAddToCart: (product: Product, selectedSize?: string) => void, user: any }) {
  const [primaryStoreId, setPrimaryStoreId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrimaryStore = async () => {
      try {
        const querySnapshot = await getDocs(query(collection(db, "stores"), limit(1)));
        if (!querySnapshot.empty) {
          setPrimaryStoreId(querySnapshot.docs[0].id);
        }
      } catch (error) {
        console.error("Error fetching primary store:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPrimaryStore();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-olive border-t-transparent" />
      </div>
    );
  }

  if (!primaryStoreId) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-32 text-center">
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-paper border border-warm shadow-inner">
           <Sparkles size={32} className="text-olive" />
        </div>
        <h1 className="serif text-5xl text-ink font-semibold mb-4">Setting up...</h1>
        <p className="mt-4 text-stone-500 italic max-w-md mx-auto leading-relaxed">
          The collection is being prepared. Please check back in a moment or sign in as owner to manage products.
        </p>
      </div>
    );
  }

  return (
    <div>
      {!user && (
        <div className="mx-auto max-w-7xl px-4 pt-20 pb-10 text-center">
          <h1 className="serif text-6xl text-ink font-semibold mb-4">Sana's Ethnic</h1>
          <p className="text-stone-500 italic max-w-lg mx-auto text-sm tracking-wide leading-relaxed mb-8">
            Exquisite traditional wear and ethnic collections, curated with elegance for every occasion.
          </p>
          <Link to="/auth" className="inline-block rounded-full bg-olive px-8 py-3 text-white text-[10px] uppercase font-bold tracking-[0.2em] shadow-xl hover:bg-stone-800 transition-all active:scale-95">
             Sign In & Experience
          </Link>
        </div>
      )}
      <StoreDetail onAddToCart={onAddToCart} customStoreId={primaryStoreId} hideHero={!!user} />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<OrderItem[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        try {
          const profileDoc = await getDoc(doc(db, "users", user.uid));
          if (profileDoc.exists()) {
            setUserProfile({ uid: user.uid, ...profileDoc.data() } as UserProfile);
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const addToCart = (product: Product, selectedSize?: string) => {
    setCart((prev) => {
      const cartItemId = selectedSize ? `${product.id}_${selectedSize}` : product.id;
      const existing = prev.find((i) => i.id === cartItemId);
      if (existing) {
        return prev.map((i) =>
          i.id === cartItemId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: cartItemId,
          productId: product.id,
          storeId: product.storeId,
          name: product.name,
          price: product.price,
          quantity: 1,
          imageUrl: product.imageUrls?.[0],
          selectedSize: selectedSize
        },
      ];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-heritage">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-olive border-t-transparent shadow-sm" />
          <p className="serif italic text-stone-400">Loading Shop...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-heritage font-sans selection:bg-olive/10 selection:text-olive">
        <Navbar userProfile={userProfile} cartCount={cart.length} />
        <main className="">
          <Routes>
            <Route path="/" element={<Home onAddToCart={addToCart} user={user} />} />
            <Route path="/auth" element={user && userProfile ? <Navigate to="/" /> : <Auth />} />
            <Route
              path="/cart"
              element={
                <Cart 
                  cart={cart} 
                  userProfile={userProfile} 
                  onUpdateQuantity={updateQuantity} 
                  onRemove={removeFromCart}
                  onClearCart={() => setCart([])}
                />
              }
            />
            <Route
              path="/orders"
              element={
                userProfile ? (
                  userProfile.role === "owner" ? (
                    <Navigate to="/owner/dashboard" />
                  ) : (
                    <CustomerOrders userProfile={userProfile} />
                  )
                ) : (
                  <Navigate to="/auth" />
                )
              }
            />
            <Route
              path="/owner/dashboard"
              element={
                userProfile && userProfile.role === "owner" ? (
                  <OwnerDashboard userProfile={userProfile} />
                ) : (
                  <Navigate to="/" />
                )
              }
            />
          </Routes>
        </main>
        
        <footer className="mt-20 border-t border-warm bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="serif text-4xl font-semibold text-olive mb-4">Sana's Ethnic</h2>
            <p className="text-stone-400 italic font-light tracking-widest text-[10px] uppercase mb-12">Beautiful Traditional Wear for You</p>
            
            <div className="flex flex-wrap justify-center gap-12 text-[10px] uppercase tracking-[0.2em] font-bold text-stone-500 mb-20">
               <a href="/" className="hover:text-olive transition-colors">Shop</a>
               <a href="#" className="hover:text-olive transition-colors">Collections</a>
               <a href="#" className="hover:text-olive transition-colors">About Us</a>
               <a href="#" className="hover:text-olive transition-colors">Contact</a>
            </div>

            <div className="flex flex-col items-center justify-between gap-6 border-t border-warm/50 pt-12 md:flex-row">
               <p className="text-[10px] text-stone-400 font-medium uppercase tracking-widest leading-loose">
                  © 2026 Sana's Ethnic Store. <br className="sm:hidden" /> ALL RIGHTS RESERVED.
               </p>
               <div className="flex gap-4">
                  <div className="h-2 w-2 rounded-full bg-olive/30 shadow-sm"></div>
                  <div className="h-2 w-2 rounded-full bg-stone-200"></div>
                  <div className="h-2 w-2 rounded-full bg-paper"></div>
               </div>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}
