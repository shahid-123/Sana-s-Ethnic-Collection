import { useState, useEffect } from "react";
import { db } from "../lib/firebase";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { Order, UserProfile, cn } from "../lib/utils";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Package, Truck, CheckCircle, Clock, XCircle, ShoppingBag, Loader2, Calendar } from "lucide-react";

export default function CustomerOrders({ userProfile }: { userProfile: UserProfile }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const q = query(
          collection(db, "orders"),
          where("customerId", "==", userProfile.uid),
          orderBy("createdAt", "desc")
        );
        const querySnapshot = await getDocs(q);
        setOrders(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Order));
      } catch (error) {
        console.error("Error fetching customer orders:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [userProfile.uid]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="animate-spin text-amber-600" size={48} />
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending": return <Clock className="text-amber-500" size={18} />;
      case "accepted": return <Package className="text-blue-500" size={18} />;
      case "ready": return <CheckCircle className="text-yellow-600" size={18} />;
      case "shipped": return <Truck className="text-purple-500" size={18} />;
      case "completed": return <CheckCircle className="text-green-500" size={18} />;
      case "cancelled": return <XCircle className="text-red-500" size={18} />;
      default: return <Clock size={18} />;
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-16">
        <h1 className="serif text-5xl font-semibold text-ink">My Orders</h1>
        <p className="text-stone-400 italic font-light mt-2 tracking-wide uppercase text-[10px] font-bold">Track all your orders here.</p>
      </div>

      <div className="space-y-12">
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center rounded-[40px] border-2 border-dashed border-warm bg-paper/20">
             <div className="h-20 w-20 bg-paper rounded-full flex items-center justify-center text-stone-200 mb-6 shadow-inner">
                <ShoppingBag size={32} />
             </div>
             <p className="text-stone-400 serif text-2xl italic">No orders found yet.</p>
             <Link to="/" className="mt-8 inline-block rounded-full border border-warm bg-white px-8 py-3 text-[10px] font-bold uppercase tracking-widest text-olive hover:bg-paper transition-all">
                Browse Shops
             </Link>
          </div>
        ) : (
          orders.map((order, idx) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="overflow-hidden rounded-[40px] bg-paper/20 border border-warm/50 card-shadow transition-all hover:bg-white"
            >
              <div className="bg-paper/50 px-10 py-6 flex flex-wrap items-center justify-between gap-6 border-b border-warm/30">
                <div className="flex items-center gap-6">
                   <div className="h-12 w-12 flex items-center justify-center bg-white rounded-2xl shadow-sm border border-warm/50">
                      {getStatusIcon(order.status)}
                   </div>
                   <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400">Order ID: {order.id.slice(-8)}</span>
                      <p className="serif text-xl font-semibold text-ink capitalize flex items-center gap-2">
                        {order.status}
                        <div className="w-1.5 h-1.5 rounded-full bg-olive animate-pulse"></div>
                      </p>
                   </div>
                </div>
                <div className="text-right">
                   <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-1">Order Total</p>
                   <p className="serif text-3xl font-semibold text-olive">₹{order.total.toFixed(2)}</p>
                </div>
              </div>
              
              <div className="p-10">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div>
                        <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-6 pb-2 border-b border-warm/30">Items Ordered</h4>
                        <div className="space-y-4">
                           {order.items.map((item, id) => (
                             <div key={id} className="flex justify-between items-center text-sm group">
                                <div className="flex items-center gap-4">
                                   <div className="h-10 w-10 bg-paper rounded-xl overflow-hidden border border-warm/30">
                                      <img src={item.imageUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${item.name}`} className="h-full w-full object-cover grayscale-[0.2] transition-all group-hover:grayscale-0" />
                                   </div>
                                   <div className="flex flex-col">
                                      <span className="text-ink font-semibold serif text-lg">{item.name}</span>
                                      <span className="text-[10px] text-stone-400 uppercase font-bold tracking-widest">Qty: {item.quantity} {item.selectedSize && `• Size: ${item.selectedSize}`}</span>
                                   </div>
                                </div>
                                <span className="serif text-lg font-semibold text-stone-500">₹{(item.price * item.quantity).toFixed(2)}</span>
                             </div>
                           ))}
                        </div>
                    </div>
                    <div className="md:border-l md:pl-12 border-warm/30">
                        <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-6 pb-2 border-b border-warm/30">Delivery Details</h4>
                        <p className="text-lg serif font-semibold text-ink mb-1">{order.customerName}</p>
                        <p className="text-sm text-stone-500 font-light italic leading-relaxed mb-4">{order.customerAddress}</p>
                        <p className="text-xs text-stone-400 font-bold tracking-widest uppercase">{order.customerPhone}</p>
                        
                        {order.deliveryDate && (
                          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-paper/30 p-4 border border-warm/30">
                            <Calendar size={14} className="text-olive" />
                            <div>
                               <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Estimated Delivery</p>
                               <p className="text-sm font-semibold text-ink">{new Date(order.deliveryDate).toLocaleDateString()}</p>
                            </div>
                          </div>
                        )}
                        
                        <div className="mt-8 flex flex-wrap gap-3">
                           <span className={cn(
                             "px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-[0.2em] shadow-sm border",
                             order.status === "completed" ? "bg-green-50 text-green-700 border-green-100" : "bg-paper text-olive border-warm shadow-inner"
                           )}>
                              {order.status === "completed" ? "Delivered" : "In Progress"}
                           </span>
                           <span className="px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-[0.2em] bg-white text-stone-400 border border-warm shadow-sm">
                              Fast Shipping
                           </span>
                        </div>
                    </div>
                 </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
