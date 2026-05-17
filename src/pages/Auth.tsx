import React, { useState } from "react";
import { auth, db } from "../lib/firebase";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Phone, Lock, User, MapPin, Loader2, ShoppingBag, Truck } from "lucide-react";
import { cn } from "../lib/utils";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Form states
  const [formData, setFormData] = useState({
    phone: "",
    password: "",
    name: "",
    address: "",
    role: "customer" as "customer" | "owner",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const phoneDigits = formData.phone.replace(/\D/g, "");
      if (phoneDigits.length < 10) {
        setError("Please enter a valid 10-digit phone number");
        setLoading(false);
        return;
      }

      const loginEmail = `${phoneDigits}@sanaethnic.com`;
      
      if (isLogin) {
        const { user } = await signInWithEmailAndPassword(auth, loginEmail, formData.password);
        // Check if profile exists, if not, we might need to prompt
        const profileDoc = await getDoc(doc(db, "users", user.uid));
        if (!profileDoc.exists()) {
          setError("Profile data missing. Please register again with the same number.");
          setLoading(false);
          return;
        }
      } else {
        if (formData.password.length < 6) {
          setError("Password must be at least 6 characters");
          setLoading(false);
          return;
        }
        if (!formData.name.trim()) {
           setError("Please enter your name");
           setLoading(false);
           return;
        }
        const { user } = await createUserWithEmailAndPassword(auth, loginEmail, formData.password);
        
        // Create user profile
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          name: formData.name,
          phone: formData.phone,
          address: formData.address,
          role: formData.role,
          createdAt: serverTimestamp(),
        });
      }
      
      // Smart redirect: if they were at cart, go back to cart
      const searchParams = new URLSearchParams(window.location.search);
      const redirect = searchParams.get("redirect") || "/";
      navigate(redirect);
    } catch (err: any) {
      console.error("Auth Error:", err.code, err.message);
      let message = "An error occurred during authentication";
      
      if (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        message = "Invalid phone number or password";
      } else if (err.code === "auth/email-already-in-use") {
        message = "This phone number is already registered";
      } else if (err.code === "auth/weak-password") {
        message = "Password must be at least 6 characters";
      } else if (err.code === "auth/operation-not-allowed") {
        message = "Email/Password sign-in is not enabled in Firebase Console. Please enable it in Authentication > Sign-in method.";
      } else if (err.code === "auth/network-request-failed") {
        message = "Connection failed. Please check your internet.";
      }
      
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-[48px] bg-white card-shadow border border-warm/30">
        <div className="bg-olive p-12 text-center text-white relative">
           <div className="absolute top-0 right-0 p-8 opacity-10">
              <ShoppingBag size={120} />
           </div>
          <h1 className="serif text-4xl font-semibold">Welcome</h1>
          <p className="mt-2 text-paper/70 font-light italic text-sm">Sign in to Sana's Ethnic</p>
        </div>

        <div className="p-12">
          <div className="mb-10 flex rounded-[24px] bg-paper/50 p-1.5 border border-warm/50 backdrop-blur-sm">
            <button
              onClick={() => setIsLogin(true)}
              className={cn(
                "flex-1 rounded-[20px] py-3 text-[10px] font-bold uppercase tracking-[0.2em] transition-all",
                isLogin ? "bg-white text-olive shadow-md ring-1 ring-warm/20" : "text-stone-400 hover:text-stone-600"
              )}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={cn(
                "flex-1 rounded-[20px] py-3 text-[10px] font-bold uppercase tracking-[0.2em] transition-all",
                !isLogin ? "bg-white text-olive shadow-md ring-1 ring-warm/20" : "text-stone-400 hover:text-stone-600"
              )}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="rounded-2xl bg-red-50 p-4 text-[10px] font-bold uppercase tracking-widest text-red-600 border border-red-100 flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-red-600"></div>
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 ml-1">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="tel"
                  name="phone"
                  required
                  placeholder="Enter your phone number"
                  className="w-full rounded-2xl border border-warm bg-paper/20 p-4 pl-12 outline-none focus:border-olive focus:bg-white transition-all text-sm placeholder:text-stone-300"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 ml-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="Enter your password"
                  className="w-full rounded-2xl border border-warm bg-paper/20 p-4 pl-12 outline-none focus:border-olive focus:bg-white transition-all text-sm placeholder:text-stone-300"
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
            </div>

            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-6 pt-4 border-t border-warm/30"
              >
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 ml-1">
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="Your full name"
                      className="w-full rounded-2xl border border-warm bg-paper/20 p-4 pl-12 outline-none focus:border-olive focus:bg-white transition-all serif text-lg placeholder:text-stone-300"
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 ml-1 text-center block">
                    Account Type
                  </label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, role: "customer" })}
                      className={cn(
                        "flex-1 rounded-2xl border-2 p-4 text-center transition-all",
                        formData.role === "customer" 
                          ? "border-olive bg-olive/5 text-olive shadow-inner" 
                          : "border-warm bg-white text-stone-400 grayscale hover:grayscale-0"
                      )}
                    >
                      <ShoppingBag className="mx-auto mb-2" size={24} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Buyer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, role: "owner" })}
                      className={cn(
                        "flex-1 rounded-2xl border-2 p-4 text-center transition-all",
                        formData.role === "owner" 
                          ? "border-olive bg-olive/5 text-olive shadow-inner" 
                          : "border-warm bg-white text-stone-400 grayscale hover:grayscale-0"
                      )}
                    >
                      <Truck className="mx-auto mb-2" size={24} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Seller</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 ml-1">
                    Address
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                    <input
                      type="text"
                      name="address"
                      required
                      placeholder="Full delivery address"
                      className="w-full rounded-2xl border border-warm bg-paper/20 p-4 pl-12 outline-none focus:border-olive focus:bg-white transition-all text-sm placeholder:text-stone-300"
                      value={formData.address}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group relative w-full overflow-hidden rounded-full bg-olive py-5 text-[10px] font-bold uppercase tracking-[0.25em] text-white shadow-xl transition-all hover:bg-stone-800 active:scale-95 disabled:bg-stone-300"
            >
              {loading ? (
                <Loader2 className="mx-auto animate-spin" size={20} />
              ) : (
                <span className="flex items-center justify-center gap-3">
                   {isLogin ? "Sign In" : "Register"}
                   <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                </span>
              )}
            </button>

            <p className="text-center text-[10px] font-bold uppercase tracking-widest text-stone-400">
               Secure Connection
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
