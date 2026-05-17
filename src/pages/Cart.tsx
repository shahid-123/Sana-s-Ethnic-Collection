import { useNavigate, Link } from "react-router-dom";
import { Trash2, ShoppingBag, ArrowRight, Minus, Plus, CreditCard, Loader2 } from "lucide-react";
import { OrderItem, UserProfile, cn } from "../lib/utils";
import { motion } from "motion/react";
import { useState } from "react";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

interface CartProps {
  cart: OrderItem[];
  userProfile: UserProfile | null;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onClearCart: () => void;
}

export default function Cart({ cart, userProfile, onUpdateQuantity, onRemove, onClearCart }: CartProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shipping = cart.length > 0 ? 10 : 0;
  const total = subtotal + shipping;

  const handleCheckout = async () => {
    if (!userProfile) {
      navigate("/auth?redirect=/cart");
      return;
    }

    setLoading(true);
    try {
      // Create separate orders for each store in the cart
      // For simplicity in this demo, we'll assume one store at a time or group by store
      const stores = Array.from(new Set(cart.map(i => i.id.split("_")[0]))); 
      
      const firstItemStoreId = (cart[0] as any).storeId;

      const orderData = {
        customerId: userProfile.uid,
        storeId: firstItemStoreId || "sanas-ethnic-v1",
        customerName: userProfile.name,
        customerAddress: userProfile.address,
        customerPhone: userProfile.phone,
        items: cart.map(i => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          imageUrl: i.imageUrl || "",
          selectedSize: i.selectedSize || null
        })),
        total: total,
        status: "pending",
        paymentMethod: paymentMethod,
        paymentStatus: "unpaid",
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, "orders"), orderData);
      onClearCart();
      
      // Success Feedback
      const toast = document.createElement("div");
      toast.className = "fixed top-24 left-1/2 -translate-x-1/2 z-[60] bg-olive text-white px-8 py-4 rounded-full shadow-2xl serif text-sm italic animate-in fade-in slide-in-from-top-4";
      toast.innerText = "Order placed successfully! Redirecting...";
      document.body.appendChild(toast);
      
      setTimeout(() => {
        toast.remove();
        navigate("/orders");
      }, 2000);
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Failed to place order. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center px-4">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-paper text-olive border border-warm shadow-inner">
          <ShoppingBag size={48} />
        </div>
        <h2 className="serif text-3xl font-semibold text-ink">Your cart is empty</h2>
        <p className="mt-2 text-stone-500 italic max-w-xs">Looks like you haven't added any elegant pieces to your cart yet.</p>
        <Link
          to="/"
          className="mt-12 rounded-full bg-olive px-8 py-4 text-xs font-bold uppercase tracking-widest text-white shadow-xl transition-all hover:bg-stone-800 active:scale-95"
        >
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-12">
        <div className="flex flex-col md:flex-row items-end justify-between border-b border-warm pb-12 gap-4">
          <div>
            <h1 className="serif text-5xl font-semibold text-ink">My Cart</h1>
            <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-stone-400 font-bold">Review your items before checkout</p>
          </div>
          <div className="text-right">
             <p className="text-[10px] uppercase font-bold text-stone-400 tracking-widest mb-1">Total Items</p>
             <p className="serif text-4xl text-olive">{cart.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-16 lg:grid-cols-3">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-8">
            {cart.map((item) => (
              <motion.div
                key={item.id}
                layout
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-8 rounded-[40px] bg-paper/20 p-6 border border-warm/50 transition-all hover:bg-white hover:card-shadow group"
              >
                <div className="h-32 w-32 shrink-0 overflow-hidden rounded-[24px] bg-paper shadow-sm">
                  <img
                    src={item.imageUrl || "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=2070&auto=format&fit=crop"}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    alt={item.name}
                  />
                </div>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="serif text-2xl font-semibold text-ink leading-tight">{item.name}</h3>
                    <p className="serif text-xl font-semibold text-olive">₹{(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                  <p className="text-[10px] text-stone-400 font-bold uppercase tracking-[0.2em] mb-4">
                    Selected Item {item.selectedSize && `• Size: ${item.selectedSize}`}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 rounded-full border border-warm bg-white p-1 shadow-sm">
                      <button
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-paper hover:text-olive"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-ink">{item.quantity}</span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-stone-300 transition-colors hover:bg-paper hover:text-olive"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => onRemove(item.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-stone-200 transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="space-y-8">
            <div className="rounded-[40px] bg-paper/50 p-10 border border-warm card-shadow backdrop-blur-sm">
              <h2 className="serif text-3xl font-semibold text-ink mb-8">Summary</h2>
              <div className="space-y-4 border-b border-warm/50 pb-8 text-xs text-stone-500 font-light italic">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-ink not-italic tracking-wider">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-bold text-ink not-italic tracking-wider">₹{shipping.toFixed(2)}</span>
                </div>
              </div>
              <div className="mt-8 flex justify-between">
                <span className="serif text-2xl font-semibold text-ink">Total</span>
                <span className="serif text-3xl font-semibold text-olive">₹{total.toFixed(2)}</span>
              </div>

              <div className="mt-8 space-y-4">
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Payment Method</p>
                <div className="grid grid-cols-2 gap-3">
                   <button
                    onClick={() => setPaymentMethod("cod")}
                    className={cn(
                      "rounded-2xl border p-4 text-center transition-all",
                      paymentMethod === "cod" 
                        ? "border-olive bg-olive/5 text-olive ring-1 ring-olive/20" 
                        : "border-warm bg-white text-stone-400 hover:border-olive/30"
                    )}
                   >
                     <p className="text-[10px] font-bold uppercase tracking-widest">Cash on Delivery</p>
                   </button>
                   <button
                    onClick={() => setPaymentMethod("online")}
                    className={cn(
                      "rounded-2xl border p-4 text-center transition-all",
                      paymentMethod === "online" 
                        ? "border-olive bg-olive/5 text-olive ring-1 ring-olive/20" 
                        : "border-warm bg-white text-stone-400 hover:border-olive/30"
                    )}
                   >
                     <p className="text-[10px] font-bold uppercase tracking-widest">Online Payment</p>
                   </button>
                </div>
              </div>

              <div className="mt-8 space-y-6">
                 {userProfile ? (
                    <div className="rounded-[24px] bg-white/60 p-6 border border-warm/30 shadow-inner">
                      <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-3">Delivery Address</p>
                      <p className="text-sm font-semibold text-ink mb-1 truncate">{userProfile.name}</p>
                      <p className="text-xs text-stone-500 italic line-clamp-2 leading-relaxed">{userProfile.address}</p>
                    </div>
                 ) : (
                    <div className="rounded-[24px] bg-amber-50/50 p-6 border border-amber-200 shadow-inner">
                       <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-2">Login Required</p>
                       <p className="text-xs text-stone-500 italic leading-relaxed">
                          Please sign in or register to complete your order and provide delivery details.
                       </p>
                    </div>
                 )}
                 
                 <button
                    onClick={handleCheckout}
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-3 rounded-2xl bg-olive py-5 text-sm font-bold uppercase tracking-[0.2em] text-white shadow-xl transition-all hover:bg-stone-800 active:scale-95 disabled:bg-stone-300"
                 >
                   {loading ? <Loader2 className="animate-spin" size={20} /> : <><CreditCard size={20} /> {userProfile ? "Place Order" : "Login to Checkout"}</>}
                 </button>
                 <p className="text-center text-[10px] font-bold uppercase tracking-widest text-stone-400">Secure Checkout Process</p>
              </div>
            </div>

            <div className="rounded-[32px] bg-olive text-white p-8 card-shadow relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10 transition-transform group-hover:scale-110">
                  <ShoppingBag size={80} />
               </div>
               <p className="serif text-xl mb-2 italic">Our Guarantee</p>
               <p className="text-xs text-white/70 font-light leading-relaxed">
                  We ensure high quality and fast delivery for all your purchases.
               </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
