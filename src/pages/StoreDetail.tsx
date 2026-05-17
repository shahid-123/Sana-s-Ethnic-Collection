import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { Store, Product, cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingBag, ChevronLeft, Star, Heart, Loader2, Info, X, ChevronRight, Package, Sparkles, Phone } from "lucide-react";

interface StoreDetailProps {
  onAddToCart: (product: Product, selectedSize?: string) => void;
  customStoreId?: string;
  hideHero?: boolean;
}

export default function StoreDetail({ onAddToCart, customStoreId, hideHero }: StoreDetailProps) {
  const { storeId: paramStoreId } = useParams<{ storeId: string }>();
  const storeId = customStoreId || paramStoreId;
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedItem, setAddedItem] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  useEffect(() => {
    if (selectedProduct && selectedProduct.sizes && selectedProduct.sizes.length > 0) {
      setSelectedSize(selectedProduct.sizes[0]);
    } else {
      setSelectedSize(null);
    }
  }, [selectedProduct]);

  useEffect(() => {
    const fetchData = async () => {
      if (!storeId) return;
      try {
        const storeSnap = await getDoc(doc(db, "stores", storeId));
        if (storeSnap.exists()) {
          setStore({ id: storeSnap.id, ...storeSnap.data() } as Store);
        }

        const q = query(collection(db, "products"), where("storeId", "==", storeId));
        const pSnap = await getDocs(q);
        setProducts(pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Product));
      } catch (error) {
        console.error("Error fetching store detail:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [storeId]);

  const handleAdd = (product: Product, size?: string) => {
    onAddToCart(product, size);
    setAddedItem(product.id + (size || ""));
    // Show a small success toast
    const toast = document.createElement("div");
    toast.className = "fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] bg-olive text-white px-8 py-4 rounded-full shadow-2xl serif text-sm italic animate-in fade-in slide-in-from-bottom-4";
    toast.innerText = `Added ${product.name} to cart`;
    document.body.appendChild(toast);
    setTimeout(() => {
       toast.classList.add("fade-out", "slide-out-to-bottom-4");
       setTimeout(() => toast.remove(), 500);
    }, 2000);
    setTimeout(() => setAddedItem(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="animate-spin text-amber-600" size={48} />
      </div>
    );
  }

  if (!store) {
    return (
      <div className="p-20 text-center">
        <h2 className="serif text-2xl text-ink">Store not found</h2>
        <p className="mt-4 text-stone-500 italic">Please select a valid store from the home screen.</p>
        <Link to="/" className="mt-8 inline-block rounded-full bg-olive px-6 py-2 text-white text-xs uppercase font-bold tracking-widest">Return Home</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {!customStoreId && (
        <Link to="/" className="mb-12 inline-flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-stone-400 hover:text-olive transition-colors group">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-warm transition-all group-hover:bg-paper">
              <ChevronLeft size={16} />
          </div>
          Back to list
        </Link>
      )}

      {/* Hero Section - Hidden for authenticated customers on the home view */}
      {!hideHero && (
        <section className="relative mb-20 overflow-hidden rounded-[40px] bg-paper py-20 px-8 text-center sm:py-32 card-shadow group">
          <div className="absolute inset-0 overflow-hidden opacity-10">
            <img
              src="https://images.unsplash.com/photo-1583391733956-6c78276477e2?q=80&w=1974&auto=format&fit=crop"
              alt="Ethnic Background"
              className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
          </div>
          <div className="relative z-10 mx-auto max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-warm bg-white/50 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-stone-500 backdrop-blur-sm shadow-sm ring-1 ring-warm/30">
                <Sparkles size={14} className="text-olive" />
                <span>Premium Ethnic Boutique</span>
              </div>
              <h1 className="serif mb-8 text-6xl font-semibold leading-[1.1] text-ink sm:text-7xl">
                {store.name}
              </h1>
              <p className="mx-auto mb-10 max-w-lg text-lg text-stone-500 font-light italic leading-relaxed">
                {store.description || "Discover our curated collection of fine ethnic wear and traditional accessories."}
              </p>
            </motion.div>
          </div>
        </section>
      )}

      {hideHero && (
        <div className="mb-12 flex flex-col items-center justify-between gap-4 border-b border-warm/30 pb-8 sm:flex-row">
           <div>
              <h1 className="serif text-4xl font-semibold text-ink">{store.name}</h1>
              <p className="text-stone-400 italic text-sm mt-1">Exquisite Traditions</p>
           </div>
           <div className="flex gap-4">
              <div className="flex items-center gap-2 rounded-full bg-paper px-4 py-2 border border-warm">
                <ShoppingBag size={14} className="text-olive" />
                <span className="text-[10px] font-bold uppercase tracking-widest">{products.length} Products</span>
              </div>
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-16 lg:grid-cols-4">
        {/* Sidebar Filters */}
        <div className="hidden lg:block space-y-12">
           <div>
             <h3 className="serif text-2xl font-semibold mb-8 text-ink">Browse All</h3>
             <div className="space-y-6">
                {["Collections", "New Arrivals", "Best Sellers", "Sale Items"].map((cat, i) => (
                  <button 
                    key={cat} 
                    className={cn(
                      "group flex items-center justify-between w-full text-[10px] uppercase tracking-widest font-bold transition-all",
                      i === 0 ? "text-olive" : "text-stone-400 hover:text-stone-600"
                    )}
                  >
                    <span>{cat}</span>
                    <div className={cn("w-1.5 h-1.5 rounded-full transition-all", i === 0 ? "bg-olive scale-100" : "bg-warm scale-0 group-hover:scale-100")}></div>
                  </button>
                ))}
             </div>
           </div>
           
           <div className="rounded-[32px] bg-paper p-8 border border-warm/50 card-shadow">
              <div className="flex items-center gap-3 text-olive mb-4">
                <Info size={16} />
                <span className="text-[10px] font-bold uppercase tracking-widest">Direct from Sana's</span>
              </div>
              <p className="text-xs text-stone-500 font-light leading-relaxed italic">
                {store.address}
              </p>
              <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-stone-400">
                <Phone size={12} />
                <span>{store.phone}</span>
              </div>
           </div>
        </div>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          <div className="grid grid-cols-1 gap-x-10 gap-y-16 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <motion.div
                key={product.id}
                layout
                className="group flex flex-col"
              >
                <div 
                  className="relative mb-6 aspect-[3/4] w-full overflow-hidden rounded-[24px] bg-paper border border-warm shadow-sm cursor-pointer"
                  onClick={() => {
                    setSelectedProduct(product);
                    setActiveImageIndex(0);
                  }}
                >
                  <img
                    src={product.imageUrls?.[0] || "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=2070&auto=format&fit=crop"}
                    alt={product.name}
                    className="h-full w-full object-cover grayscale-[0.2] transition-all duration-700 group-hover:grayscale-0 group-hover:scale-105"
                  />
                  {product.imageUrls && product.imageUrls.length > 1 && (
                    <div className="absolute bottom-4 left-4 bg-white/80 px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest text-olive shadow-sm">
                       +{product.imageUrls.length - 1} Images
                    </div>
                  )}
                  <div className="absolute top-4 right-4 bg-white/90 p-2 rounded-full cursor-pointer hover:bg-white transition-colors">
                    <Heart size={18} className="text-stone-400" />
                  </div>
                  <div className="absolute inset-x-4 bottom-4 translate-y-4 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (product.sizes && product.sizes.length > 0) {
                          setSelectedProduct(product);
                          setActiveImageIndex(0);
                        } else {
                          handleAdd(product);
                        }
                      }}
                      className="w-full rounded-full bg-olive/95 backdrop-blur-sm py-4 text-[10px] font-bold uppercase tracking-widest text-white shadow-xl transition-all hover:bg-olive active:scale-95"
                    >
                      {(addedItem === product.id || products.some(p => p.id === product.id && addedItem?.startsWith(p.id))) ? "Done!" : "Add to Cart"}
                    </button>
                  </div>
                </div>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-end justify-between mb-2">
                    <p className="serif text-xl font-semibold text-ink leading-tight">{product.name}</p>
                    <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">₹{product.price}</p>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-500 mb-3">{product.category || "Ethnic"}</p>
                  <p className="text-xs text-stone-400 font-light italic line-clamp-2 leading-relaxed">
                    {product.description || "An exquisitely crafted piece using traditional methods and fine materials."}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
          {products.length === 0 && (
            <div className="py-32 text-center rounded-[32px] border-2 border-dashed border-warm">
              <p className="serif text-xl italic text-stone-400">No products available in this store yet.</p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
            onClick={() => setSelectedProduct(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl overflow-hidden rounded-[40px] bg-white card-shadow"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute right-6 top-6 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-stone-400 hover:text-olive transition-colors backdrop-blur-md"
              >
                <X size={20} />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="relative aspect-[3/4] md:aspect-auto md:h-[600px] bg-paper">
                   <AnimatePresence mode="wait">
                    <motion.img
                      key={activeImageIndex}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      src={selectedProduct.imageUrls?.[activeImageIndex] || "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=2070&auto=format&fit=crop"}
                      className="h-full w-full object-cover"
                    />
                   </AnimatePresence>
                   
                   {selectedProduct.imageUrls && selectedProduct.imageUrls.length > 1 && (
                     <>
                        <div className="absolute inset-x-0 bottom-6 flex justify-center gap-2">
                          {selectedProduct.imageUrls.map((_, i) => (
                            <button
                              key={i}
                              onClick={() => setActiveImageIndex(i)}
                              className={cn(
                                "h-1.5 rounded-full transition-all",
                                activeImageIndex === i ? "bg-white w-8" : "bg-white/40 w-1.5"
                              )}
                            />
                          ))}
                        </div>
                        <div className="absolute inset-y-0 left-4 flex items-center">
                          <button 
                            onClick={() => setActiveImageIndex(prev => (prev > 0 ? prev - 1 : selectedProduct.imageUrls!.length - 1))}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/40"
                          >
                            <ChevronLeft size={20} />
                          </button>
                        </div>
                        <div className="absolute inset-y-0 right-4 flex items-center">
                           <button 
                            onClick={() => setActiveImageIndex(prev => (prev < selectedProduct.imageUrls!.length - 1 ? prev + 1 : 0))}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/40"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </div>
                     </>
                   )}
                </div>

                <div className="flex flex-col p-12">
                   <div className="flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-stone-400 mb-4">{selectedProduct.category}</p>
                      <h2 className="serif text-5xl font-semibold text-ink mb-6">{selectedProduct.name}</h2>
                      <p className="serif text-4xl text-olive mb-10">₹{selectedProduct.price}</p>
                      
                      <div className="space-y-6">
                        {selectedProduct.sizes && selectedProduct.sizes.length > 0 && (
                           <div className="pb-6 border-b border-warm">
                              <h4 className="text-[10px] font-bold uppercase tracking-widest text-ink mb-4">Select Size</h4>
                              <div className="flex flex-wrap gap-2">
                                 {selectedProduct.sizes.map(size => (
                                    <button
                                       key={size}
                                       onClick={() => setSelectedSize(size)}
                                       className={cn(
                                          "rounded-full border px-5 py-2 text-[10px] font-bold uppercase tracking-widest transition-all",
                                          selectedSize === size 
                                             ? "bg-olive border-olive text-white shadow-md" 
                                             : "border-warm bg-white text-stone-500 hover:border-olive hover:text-olive"
                                       )}
                                    >
                                       {size}
                                    </button>
                                 ))}
                              </div>
                           </div>
                        )}
                        <div className="pb-6 border-b border-warm">
                            <h4 className="text-[10px] font-bold uppercase tracking-widest text-ink mb-3">Description</h4>
                            <p className="text-sm text-stone-500 font-light italic leading-relaxed">
                               {selectedProduct.description || "Every stitch is a testament to the artisan's journey, preserving centuries of tradition within modern aesthetics."}
                            </p>
                         </div>
                         
                         <div className="flex items-center gap-4 text-xs">
                            <div className="flex items-center gap-2 text-stone-400">
                               <Package size={14} />
                               <span>{selectedProduct.stock || 10} Units Available</span>
                            </div>
                         </div>
                      </div>
                   </div>

                   <div className="mt-12 flex gap-4">
                      <button 
                        onClick={() => {
                          handleAdd(selectedProduct, selectedSize || undefined);
                          setSelectedProduct(null);
                        }}
                        className="flex-1 rounded-full bg-olive py-5 text-[10px] font-bold uppercase tracking-[0.25em] text-white shadow-xl transition-all hover:bg-stone-800 active:scale-95"
                      >
                         {addedItem === (selectedProduct.id + (selectedSize || "")) ? "Done!" : "Add to Cart"}
                      </button>
                   </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
