import React, { useState, useEffect } from "react";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, addDoc, deleteDoc, orderBy, serverTimestamp, limit } from "firebase/firestore";
import { UserProfile, Store, Product, Order, cn } from "../lib/utils";
import { motion } from "motion/react";
import { Settings, Package, ShoppingCart, Plus, Edit2, Trash2, Save, X, ExternalLink, Loader2, Sparkles, Truck, Check, Upload, Camera } from "lucide-react";

export default function OwnerDashboard({ userProfile }: { userProfile: UserProfile }) {
  const [activeTab, setActiveTab] = useState<"settings" | "inventory" | "orders">("inventory");
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Form states
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [storeForm, setStoreForm] = useState({ name: "", phone: "", address: "", description: "", imageUrl: "" });
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [productForm, setProductForm] = useState<{
    name: string;
    description: string;
    price: number;
    category: string;
    stock: number;
    imageUrls: string[];
    sizes: string[];
  }>({ 
    name: "", 
    description: "", 
    price: 0, 
    category: "Ethnic Wear", 
    stock: 10,
    imageUrls: [""],
    sizes: []
  });
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);

  useEffect(() => {
    fetchStoreData();
  }, [userProfile]);

  const fetchStoreData = async () => {
    try {
      // 1. Fetch Store - Always prioritize the existing store (single store platform)
      const storesRef = collection(db, "stores");
      const querySnapshot = await getDocs(query(storesRef, limit(1)));
      
      let storeData: Store | null = null;

      if (!querySnapshot.empty) {
        const storeDoc = querySnapshot.docs[0];
        storeData = { id: storeDoc.id, ...storeDoc.data() } as Store;
      } else {
        // Auto-create Sana's Ethnic if it doesn't exist
        const storeId = "sanas-ethnic-v1";
        const newStore = {
          ownerId: userProfile.uid,
          name: "Sana's Ethnic",
          phone: userProfile.phone || "Add Phone",
          address: userProfile.address || "Add Address",
          description: "Premium regional boutique specializing in traditional ethnic wear.",
          imageUrl: "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=2070&auto=format&fit=crop",
          createdAt: serverTimestamp()
        };
        
        try {
          await setDoc(doc(db, "stores", storeId), newStore);
          await updateDoc(doc(db, "users", userProfile.uid), { 
            storeId,
            updatedAt: serverTimestamp()
          });
          storeData = { id: storeId, ...newStore } as any;
        } catch (e) {
          console.error("Auto-creation error:", e);
        }
      }
      
      if (storeData) {
        setStore(storeData);
        setStoreForm({
          name: storeData.name || "",
          phone: storeData.phone || "",
          address: storeData.address || "",
          description: storeData.description || "",
          imageUrl: storeData.imageUrl || ""
        });

        // 2. Fetch Products
        const productsRef = collection(db, "products");
        const pq = query(productsRef, where("storeId", "==", storeData.id), orderBy("createdAt", "desc"));
        const pSnapshot = await getDocs(pq);
        setProducts(pSnapshot.docs.map(d => ({ id: d.id, ...d.data() }) as Product));

        // 3. Fetch Orders
        const ordersRef = collection(db, "orders");
        const oq = query(ordersRef, where("storeId", "==", storeData.id), orderBy("createdAt", "desc"));
        const oSnapshot = await getDocs(oq);
        setOrders(oSnapshot.docs.map(d => ({ id: d.id, ...d.data() }) as Order));
      }
    } catch (error) {
      console.error("Error fetching store data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStoreImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 300000) { // 300KB for store logo/banner
      setErrorMessage("The image is too large. Please use a picture under 300KB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setStoreForm(prev => ({ ...prev, imageUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStore = async () => {
    if (!storeForm.name || !storeForm.phone || !storeForm.address) {
      setErrorMessage("Please fill in Name, Phone, and Address.");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    try {
      if (store) {
        const path = `stores/${store.id}`;
        try {
          await updateDoc(doc(db, "stores", store.id), { 
            ...storeForm,
            updatedAt: serverTimestamp() 
          });
        } catch (e) {
          handleFirestoreError(e, OperationType.UPDATE, path);
        }
        setStore({ ...store, ...storeForm });
      } else {
        const storeId = `store_${Date.now()}`;
        const newStore = {
          ownerId: userProfile.uid,
          ...storeForm,
          createdAt: serverTimestamp()
        };
        
        try {
          await setDoc(doc(db, "stores", storeId), newStore);
          await updateDoc(doc(db, "users", userProfile.uid), { 
            storeId,
            updatedAt: serverTimestamp()
          });
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `stores/${storeId} or users/${userProfile.uid}`);
        }
        setStore({ id: storeId, ...newStore } as Store);
      }
      setIsEditingStore(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      console.error("Error saving store:", error);
      setErrorMessage(error.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      if (file.size > 200000) { // 200KB limit for base64 to keep firestore docs small
        setErrorMessage("One or more images are too large. Please use smaller pictures (under 200KB).");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setProductForm(prev => ({
          ...prev,
          imageUrls: prev.imageUrls[0] === "" ? [base64String] : [...prev.imageUrls, base64String]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setProductForm(prev => ({
      ...prev,
      imageUrls: prev.imageUrls.filter((_, i) => i !== index).length === 0 ? [""] : prev.imageUrls.filter((_, i) => i !== index)
    }));
  };

  const handleAddProduct = async () => {
    if (!store) return;
    if (!productForm.name || productForm.price <= 0) {
      setErrorMessage("Please provide a name and valid price for the product.");
      return;
    }
    setLoading(true);
    setErrorMessage("");
    try {
      const newProduct = {
        storeId: store.id,
        ...productForm,
        createdAt: serverTimestamp()
      };
      
      const cleanedProduct = {
        ...newProduct,
        imageUrls: productForm.imageUrls.filter(url => url.trim() !== ""),
        sizes: productForm.sizes.filter(s => s.trim() !== "")
      };

      let docRef;
      try {
        docRef = await addDoc(collection(db, "products"), cleanedProduct);
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, "products");
      }
      
      setProducts([{ id: docRef!.id, ...cleanedProduct } as Product, ...products]);
      setIsAddingProduct(false);
      setProductForm({ name: "", description: "", price: 0, category: "Ethnic Wear", stock: 10, imageUrls: [""], sizes: [] });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      console.error("Error adding product:", error);
      setErrorMessage(error.message || "Failed to add product. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    setLoading(true);
    setErrorMessage("");
    try {
      try {
        await deleteDoc(doc(db, "products", id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `products/${id}`);
      }
      setProducts(products.filter(p => p.id !== id));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      console.error("Error deleting product:", error);
      setErrorMessage(error.message || "Failed to delete product.");
    } finally {
      setLoading(false);
    }
  };

  const updateOrderDetails = async (orderId: string, updates: Partial<Order>) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const finalUpdates = {
        ...updates,
        updatedAt: serverTimestamp()
      };
      
      try {
        await updateDoc(doc(db, "orders", orderId), finalUpdates);
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `orders/${orderId}`);
      }
      
      setOrders(orders.map(o => o.id === orderId ? { ...o, ...finalUpdates } : o));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      console.error("Error updating order:", error);
      setErrorMessage(error.message || "Failed to update order.");
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string, deliveryDate?: string) => {
    updateOrderDetails(orderId, { status: newStatus as any, ...(deliveryDate !== undefined ? { deliveryDate } : {}) });
  };

  const generateAIDescription = async () => {
    if (!productForm.name) return;
    setIsGeneratingDescription(true);
    try {
      const res = await fetch("/api/ai/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productName: productForm.name, category: productForm.category })
      });
      const data = await res.json();
      if (data.description) {
        setProductForm(prev => ({ ...prev, description: data.description }));
      }
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  if (loading && !store) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="animate-spin text-amber-600" size={48} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {errorMessage && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 animate-in fade-in slide-in-from-top-4">
           <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-[24px] shadow-2xl flex items-center gap-3 backdrop-blur-xl">
              <div className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></div>
              <span className="text-xs font-bold uppercase tracking-widest">{errorMessage}</span>
              <button onClick={() => setErrorMessage("")} className="ml-auto text-red-300 hover:text-red-500"><X size={16} /></button>
           </div>
        </div>
      )}

      {saveSuccess && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 animate-in fade-in slide-in-from-top-4">
           <div className="bg-olive border border-white/20 text-white px-6 py-4 rounded-[24px] shadow-2xl flex items-center gap-3 backdrop-blur-xl">
              <div className="h-2 w-2 rounded-full bg-white animate-pulse"></div>
              <span className="text-xs font-bold uppercase tracking-widest">Action completed successfully</span>
              <button onClick={() => setSaveSuccess(false)} className="ml-auto text-white/50 hover:text-white"><X size={16} /></button>
           </div>
        </div>
      )}

      <div className="mb-12 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="serif text-5xl font-semibold text-ink">Store Manager</h1>
          <p className="text-stone-400 italic font-light tracking-widest uppercase text-[10px] font-bold mt-2">Manage Sana's Ethnic Collections</p>
        </div>
      </div>

      <div className="mb-12 flex rounded-[24px] bg-paper/50 p-1.5 border border-warm/50 backdrop-blur-sm">
        <button
          onClick={() => setActiveTab("settings")}
          className={cn(
            "flex flex-1 items-center justify-center gap-3 rounded-[20px] py-4 text-[10px] font-bold uppercase tracking-widest transition-all",
            activeTab === "settings" ? "bg-white text-olive shadow-md ring-1 ring-warm/20" : "text-stone-400 hover:text-stone-600"
          )}
        >
          <Settings size={18} />
          <span>Store Profile</span>
        </button>
        <button
          onClick={() => setActiveTab("inventory")}
          disabled={!store}
          className={cn(
            "flex flex-1 items-center justify-center gap-3 rounded-[20px] py-4 text-[10px] font-bold uppercase tracking-widest transition-all disabled:opacity-30",
            activeTab === "inventory" ? "bg-white text-olive shadow-md ring-1 ring-warm/20" : "text-stone-400 hover:text-stone-600"
          )}
        >
          <Package size={18} />
          <span>Inventory</span>
        </button>
        <button
          onClick={() => setActiveTab("orders")}
          disabled={!store}
          className={cn(
            "flex flex-1 items-center justify-center gap-3 rounded-[20px] py-4 text-[10px] font-bold uppercase tracking-widest transition-all disabled:opacity-30",
            activeTab === "orders" ? "bg-white text-olive shadow-md ring-1 ring-warm/20" : "text-stone-400 hover:text-stone-600"
          )}
        >
          <ShoppingCart size={18} />
          <span>Orders</span>
        </button>
      </div>

      {activeTab === "settings" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-12">
          <div className="rounded-[40px] bg-white p-12 shadow-sm border border-warm/50 card-shadow">
            <div className="mb-10 flex items-center justify-between">
              <h2 className="serif text-3xl font-semibold text-ink">Store Settings</h2>
              {saveSuccess && (
                <div className="flex items-center gap-2 text-green-600 font-bold uppercase tracking-widest text-[10px] animate-in fade-in slide-in-from-right-4">
                  <Check size={14} />
                  <span>Saved Successfully</span>
                </div>
              )}
              {!isEditingStore ? (
                <button
                  onClick={() => setIsEditingStore(true)}
                  className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-olive hover:text-stone-800 transition-colors"
                >
                  <Edit2 size={16} />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <div className="flex gap-6">
                   <button onClick={() => { setIsEditingStore(false); setErrorMessage(""); }} className="text-stone-400 hover:text-stone-600">
                    <X size={20} />
                  </button>
                  <button 
                    onClick={handleSaveStore} 
                    disabled={loading}
                    className="flex items-center gap-3 rounded-full bg-olive px-6 py-2.5 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-stone-800 transition-colors shadow-lg disabled:opacity-50"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    <span>{loading ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              )}
            </div>

            {errorMessage && (
              <div className="mb-6 rounded-2xl bg-red-50 p-4 text-xs text-red-600 border border-red-100 flex items-center gap-3">
                <div className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <X size={14} />
                </div>
                <p className="line-clamp-2">{errorMessage}</p>
              </div>
            )}

            {isEditingStore ? (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Store Name</label>
                  <input
                    type="text"
                    className="w-full rounded-2xl border border-warm bg-paper/20 p-4 outline-none focus:border-olive focus:bg-white transition-all serif text-xl"
                    value={storeForm.name}
                    onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Store Phone</label>
                  <input
                    type="tel"
                    className="w-full rounded-2xl border border-warm bg-paper/20 p-4 outline-none focus:border-olive focus:bg-white transition-all text-sm"
                    value={storeForm.phone}
                    onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
                  />
                </div>
                <div className="col-span-1 space-y-2 md:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Store Address</label>
                  <input
                    type="text"
                    className="w-full rounded-2xl border border-warm bg-paper/20 p-4 outline-none focus:border-olive focus:bg-white transition-all text-sm"
                    value={storeForm.address}
                    onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  />
                </div>
                <div className="col-span-1 space-y-2 md:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Store Profile Image</label>
                  <div className="flex items-center gap-6">
                    <div className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-warm bg-paper/30 card-shadow transition-all hover:border-olive">
                      {storeForm.imageUrl ? (
                        <img src={storeForm.imageUrl} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone-300">
                          <Camera size={32} />
                        </div>
                      )}
                      <label className="absolute inset-0 flex cursor-pointer items-center justify-center bg-ink/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Upload size={20} />
                        <input type="file" accept="image/*" className="hidden" onChange={handleStoreImageUpload} />
                      </label>
                    </div>
                    <div className="flex-1">
                      <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-1">Upload a shop photo</p>
                      <p className="text-[9px] text-stone-400 italic">This will be shown on your store page. Recommended: Square image, max 300KB.</p>
                      <label className="mt-3 inline-block cursor-pointer px-4 py-1.5 rounded-full border border-warm bg-white text-[9px] font-bold uppercase tracking-widest text-olive hover:bg-paper transition-colors">
                        Select Photo
                        <input type="file" accept="image/*" className="hidden" onChange={handleStoreImageUpload} />
                      </label>
                    </div>
                  </div>
                </div>
                <div className="col-span-1 space-y-2 md:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Store Description</label>
                  <textarea
                    rows={4}
                    placeholder="Tell customers about your store..."
                    className="w-full rounded-2xl border border-warm bg-paper/20 p-4 outline-none focus:border-olive focus:bg-white transition-all italic text-stone-600 font-light"
                    value={storeForm.description}
                    onChange={(e) => setStoreForm({ ...storeForm, description: e.target.value })}
                  />
                </div>
              </div>
            ) : store ? (
              <div className="space-y-8">
                <div className="flex flex-col md:flex-row gap-8 items-center">
                  <div className="h-32 w-32 overflow-hidden pill-image bg-paper ring-4 ring-paper/50 card-shadow">
                    <img
                      src={store.imageUrl || "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=2070&auto=format&fit=crop"}
                      alt={store.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="text-center md:text-left">
                    <h3 className="serif text-4xl font-semibold text-ink mb-1">{store.name}</h3>
                    <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-4">{store.address}</p>
                    <p className="text-sm text-stone-500 italic font-light leading-relaxed max-w-xl">{store.description}</p>
                  </div>
                </div>
                <div className="rounded-3xl border border-warm bg-paper/30 p-6 flex items-center justify-between">
                  <p className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-olive">
                    <ExternalLink size={16} />
                    <span>Your store is live to customers</span>
                  </p>
                  <div className="h-2 w-12 rounded-full bg-olive animate-pulse"></div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 border-2 border-dashed border-warm rounded-[32px] bg-paper/10">
                <p className="serif text-xl italic text-stone-400">Set up your store profile to start selling...</p>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {activeTab === "inventory" && store && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-12">
          <div className="flex items-center justify-between">
            <h2 className="serif text-3xl font-semibold text-ink">Inventory</h2>
            <div className="flex items-center gap-4">
              {saveSuccess && (
                <div className="flex items-center gap-2 text-green-600 font-bold uppercase tracking-widest text-[10px] animate-in fade-in slide-in-from-right-4">
                  <Check size={14} />
                  <span>Update Successful</span>
                </div>
              )}
              <button
                onClick={() => {
                  setIsAddingProduct(true);
                  setErrorMessage("");
                }}
                className="flex items-center gap-3 rounded-full bg-olive px-6 py-2.5 text-[10px] font-bold uppercase tracking-widest text-white shadow-xl hover:bg-stone-800 transition-all active:scale-95"
              >
                <Plus size={18} />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-2xl bg-red-50 p-4 text-xs text-red-600 border border-red-100 flex items-center gap-3">
              <div className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <X size={14} />
              </div>
              <p className="line-clamp-2">{errorMessage}</p>
            </div>
          )}

          {isAddingProduct && (
            <div className="rounded-[40px] bg-paper p-12 border border-warm shadow-2xl relative overflow-hidden">
               <div className="absolute top-0 left-0 w-1 h-full bg-olive"></div>
              <div className="mb-10 flex items-center justify-between">
                <h3 className="serif text-3xl font-semibold text-ink">New Product</h3>
                <button onClick={() => setIsAddingProduct(false)} className="text-stone-400 hover:text-stone-600 transition-colors">
                  <X size={24} />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Product Name</label>
                  <input
                    type="text"
                    className="w-full rounded-2xl border border-warm bg-white p-4 outline-none focus:border-olive transition-all serif text-xl"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Category</label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {["Sarees", "Kurtas", "Ethnic Wear", "Jewelry", "Accessories", "New Arrivals"].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setProductForm({ ...productForm, category: cat })}
                        className={cn(
                          "rounded-xl border p-3 text-[10px] font-bold uppercase tracking-widest transition-all",
                          productForm.category === cat
                            ? "bg-olive border-olive text-white"
                            : "bg-white border-warm text-stone-400 hover:border-olive hover:text-olive"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Price (₹)</label>
                  <input
                    type="number"
                    className="w-full rounded-2xl border border-warm bg-white p-4 outline-none focus:border-olive transition-all serif text-xl text-olive"
                    value={isNaN(productForm.price) ? "" : productForm.price}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setProductForm({ ...productForm, price: isNaN(val) ? 0 : val });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Stock Quantity</label>
                  <input
                    type="number"
                    className="w-full rounded-2xl border border-warm bg-white p-4 outline-none focus:border-olive transition-all font-bold"
                    value={isNaN(productForm.stock) ? "" : productForm.stock}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setProductForm({ ...productForm, stock: isNaN(val) ? 0 : val });
                    }}
                  />
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Available Sizes</label>
                  <div className="flex flex-wrap gap-3">
                    {["XS", "S", "M", "L", "XL", "XXL", "Free Size"].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          const currentSizes = productForm.sizes;
                          const newSizes = currentSizes.includes(size)
                            ? currentSizes.filter(s => s !== size)
                            : [...currentSizes, size];
                          setProductForm({ ...productForm, sizes: newSizes });
                        }}
                        className={cn(
                          "rounded-full border px-6 py-2 text-[10px] font-bold transition-all uppercase tracking-widest",
                          productForm.sizes.includes(size)
                            ? "bg-olive border-olive text-white shadow-md"
                            : "bg-white border-warm text-stone-400 hover:border-olive hover:text-olive"
                        )}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-1 space-y-4 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Product Photos</label>
                    <label className="group flex cursor-pointer items-center gap-2 rounded-full border border-warm bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-olive transition-all hover:bg-olive hover:text-white shadow-sm">
                      <Plus size={14} />
                      <span>Add Photos</span>
                      <input 
                        type="file" 
                        multiple 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleImageUpload}
                      />
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                    {productForm.imageUrls.filter(url => url !== "").map((url, idx) => (
                      <div key={idx} className="group relative aspect-square overflow-hidden rounded-2xl border border-warm bg-white shadow-sm transition-all hover:ring-2 hover:ring-olive/30">
                        <img src={url} alt={`Preview ${idx}`} className="h-full w-full object-cover" />
                        <button
                          onClick={() => removePhoto(idx)}
                          className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-all group-hover:opacity-100 active:scale-95"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-warm bg-white/50 text-stone-300 transition-all hover:border-olive hover:bg-white hover:text-olive">
                      <Camera size={24} />
                      <span className="mt-2 text-[9px] font-bold uppercase tracking-widest">Upload Photo</span>
                      <input 
                        type="file" 
                        multiple 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleImageUpload}
                      />
                    </label>
                  </div>
                </div>

                <div className="col-span-1 space-y-2 md:col-span-2">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Description</label>
                    <button
                      onClick={generateAIDescription}
                      disabled={isGeneratingDescription || !productForm.name}
                      className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-olive hover:text-stone-800 disabled:opacity-30 transition-colors"
                    >
                      {isGeneratingDescription ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={14} />}
                      <span>Auto Describe</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    className="w-full rounded-2xl border border-warm bg-white p-4 outline-none focus:border-olive transition-all italic font-light text-stone-600 leading-relaxed"
                    value={productForm.description}
                    placeholder="Describe your product for customers..."
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="mt-12 flex justify-end gap-6">
                 <button
                  onClick={() => setIsAddingProduct(false)}
                  className="text-[10px] font-bold uppercase tracking-widest text-stone-400 hover:text-stone-600 transition-colors px-6"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddProduct}
                  className="rounded-full bg-olive px-8 py-3 text-[10px] font-bold uppercase tracking-widest text-white shadow-xl hover:bg-stone-800 transition-all active:scale-95"
                >
                  Save Product
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <div key={product.id} className="group relative overflow-hidden rounded-[32px] bg-paper/20 p-4 border border-warm/50 transition-all hover:bg-white hover:card-shadow">
                <div className="mb-6 aspect-square w-full overflow-hidden rounded-[24px] bg-paper shadow-inner border border-warm/30">
                  <img
                    src={product.imageUrls?.[0] || "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=2070&auto=format&fit=crop"}
                    alt={product.name}
                    className="h-full w-full object-cover grayscale-[0.2] group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-start justify-between px-2 mb-2">
                  <div>
                    <h3 className="serif text-xl font-semibold text-ink group-hover:text-olive transition-colors leading-tight">{product.name}</h3>
                    <p className="text-[9px] text-stone-400 font-bold uppercase tracking-[0.2em] mt-1">{product.category}</p>
                  </div>
                  <p className="serif text-lg font-semibold text-olive">₹{product.price}</p>
                </div>
                <p className="mt-3 px-2 line-clamp-2 text-xs text-stone-500 italic font-light leading-relaxed">{product.description}</p>
                <div className="mt-6 flex items-center justify-between border-t border-warm/30 pt-4 px-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Stock: <span className="text-ink">{product.stock} Units</span></span>
                    {product.sizes && product.sizes.length > 0 && (
                      <div className="flex gap-1">
                        {product.sizes.map(s => (
                          <span key={s} className="text-[8px] bg-paper px-1.5 py-0.5 rounded border border-warm text-stone-500 font-bold uppercase">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button onClick={() => handleDeleteProduct(product.id)} className="text-stone-300 hover:text-red-500 transition-colors p-1">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {activeTab === "orders" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-12">
          <div className="flex items-center justify-between">
            <h2 className="serif text-3xl font-semibold text-ink">Recent Orders</h2>
            {saveSuccess && (
              <div className="flex items-center gap-2 text-green-600 font-bold uppercase tracking-widest text-[10px] animate-in fade-in slide-in-from-right-4">
                <Check size={14} />
                <span>Order Updated</span>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="rounded-2xl bg-red-50 p-4 text-xs text-red-600 border border-red-100 flex items-center gap-3">
              <div className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <X size={14} />
              </div>
              <p className="line-clamp-2">{errorMessage}</p>
            </div>
          )}
          
          <div className="space-y-8">
            {orders.length === 0 ? (
              <div className="rounded-[40px] border-2 border-dashed border-warm py-24 text-center bg-paper/10">
                <p className="serif text-xl italic text-stone-400">No orders yet. They will appear here once customers start buying...</p>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="rounded-[40px] bg-white p-10 border border-warm card-shadow transition-all hover:ring-1 hover:ring-olive/10 group">
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-6 border-b border-warm/30 pb-8">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400">Order ID: {order.id.slice(-8)}</span>
                      <h3 className="serif text-3xl font-semibold text-ink group-hover:text-olive transition-colors">{order.customerName}</h3>
                      <p className="text-xs text-stone-500 italic mt-1">{order.customerAddress}</p>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-4">
                           <div className="flex flex-col">
                              <p className="text-[8px] font-bold uppercase tracking-widest text-stone-400 mb-1">Status</p>
                              <div className="relative">
                                <select
                                  className={cn(
                                    "appearance-none rounded-full px-8 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white outline-none ring-4 shadow-lg cursor-pointer transition-all",
                                    order.status === "pending" && "bg-amber-500 ring-amber-100",
                                    order.status === "accepted" && "bg-blue-500 ring-blue-100",
                                    order.status === "ready" && "bg-yellow-600 ring-yellow-100",
                                    order.status === "shipped" && "bg-purple-500 ring-purple-100",
                                    order.status === "completed" && "bg-green-600 ring-green-100",
                                    order.status === "cancelled" && "bg-stone-800 ring-stone-100"
                                  )}
                                  value={order.status}
                                  onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                                >
                                  <option value="pending">Pending</option>
                                  <option value="accepted">Accepted</option>
                                  <option value="ready">Ready to Ship</option>
                                  <option value="shipped">On the Way</option>
                                  <option value="completed">Delivered</option>
                                  <option value="cancelled">Cancelled</option>
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white opacity-50">
                                   <Edit2 size={10} />
                                </div>
                              </div>
                           </div>
                           
                           <div className="flex flex-col">
                              <p className="text-[8px] font-bold uppercase tracking-widest text-stone-400 mb-1">Payment</p>
                              <button
                                onClick={() => updateOrderDetails(order.id, { paymentStatus: order.paymentStatus === "paid" ? "unpaid" : "paid" })}
                                className={cn(
                                  "rounded-full px-6 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white transition-all shadow-md",
                                  order.paymentStatus === "paid" ? "bg-green-500 hover:bg-green-600" : "bg-red-500 hover:bg-red-600"
                                )}
                              >
                                {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                              </button>
                           </div>
                        </div>
                        <div className="flex items-center justify-between gap-4 mt-2">
                           <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest">
                             Method: <span className="text-ink">{order.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment"}</span>
                           </p>
                           <input
                             type="date"
                             className="rounded-full border border-warm px-4 py-1 text-[9px] font-bold text-stone-600 outline-none focus:border-olive"
                             value={order.deliveryDate || ""}
                             onChange={(e) => updateOrderStatus(order.id, order.status, e.target.value)}
                           />
                        </div>
                      </div>
                      <p className="serif text-4xl font-semibold text-olive">₹{order.total.toFixed(2)}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-4">Ordered Items</p>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center group/item p-2 rounded-xl hover:bg-paper/30 transition-colors">
                        <div className="flex items-center gap-4">
                           <div className="h-10 w-10 bg-paper rounded-lg border border-warm/30 overflow-hidden">
                              <img src={item.imageUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${item.name}`} className="h-full w-full object-cover" />
                           </div>
                           <span className="serif text-lg font-medium text-ink">
                             {item.name} 
                             <span className="text-stone-400 font-sans text-[10px] italic ml-2">
                               ({item.quantity} units{item.selectedSize && ` • Size: ${item.selectedSize}`})
                             </span>
                           </span>
                        </div>
                        <span className="serif text-lg font-semibold text-stone-500">₹{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-10 flex border-t border-warm/20 pt-8 gap-4 overflow-x-auto scrollbar-hide">
                     <div className="flex items-center gap-3 bg-paper/50 px-4 py-2 rounded-full border border-warm/50 whitespace-nowrap">
                        <Package size={14} className="text-olive" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-stone-500">Packing List Checked</span>
                     </div>
                     <div className="flex items-center gap-3 bg-paper/50 px-4 py-2 rounded-full border border-warm/50 whitespace-nowrap">
                        <Truck size={14} className="text-olive" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-stone-500">Delivery Ready</span>
                     </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
