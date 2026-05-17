import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, ShoppingCart, User, LogOut, Store as StoreIcon } from "lucide-react";
import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";
import { UserProfile } from "../lib/utils";

interface NavbarProps {
  userProfile: UserProfile | null;
  cartCount: number;
}

export function Navbar({ userProfile, cartCount }: NavbarProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-warm bg-heritage/80 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <h1 className="serif text-3xl font-semibold tracking-tight text-olive">
            Sana's <span className="text-stone-400 font-light">Ethnic</span>
          </h1>
        </Link>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex gap-6 text-[10px] uppercase tracking-[0.2em] font-bold text-stone-500 mr-4">
             <Link to="/" className="hover:text-olive transition-colors">Shop</Link>
             {userProfile && userProfile.role !== "owner" && (
                <Link to="/orders" className="hover:text-olive transition-colors">My Orders</Link>
             )}
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/cart"
              className="group relative flex h-10 w-10 items-center justify-center rounded-full border border-warm transition-all hover:bg-paper"
              title="My Cart"
            >
              <ShoppingCart size={18} className="text-stone-400 group-hover:text-olive" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-olive text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>

          {userProfile && userProfile.role === "owner" && (
             <Link
               to="/owner/dashboard"
               className="flex items-center gap-2 rounded-full border border-olive bg-white px-4 py-2 cursor-pointer hover:bg-olive hover:text-white transition-all shadow-sm"
             >
               <div className="w-2 h-2 rounded-full bg-olive animate-pulse group-hover:bg-white"></div>
               <span className="text-[10px] uppercase font-bold tracking-widest text-olive group-hover:text-white">Manager Dashboard</span>
             </Link>
          )}

          {userProfile ? (
            <>
              <div className="h-8 w-px bg-warm mx-1 hidden sm:block" />
              
              <div className="flex items-center gap-3">
                <div className="hidden flex-col items-end sm:flex">
                  <span className="text-xs font-semibold text-ink">{userProfile.name}</span>
                  <span className="text-[10px] text-stone-400 uppercase tracking-widest leading-none">{userProfile.role}</span>
                </div>
                <div className="w-10 h-10 rounded-full border border-warm bg-stone-100 overflow-hidden ring-4 ring-paper group relative">
                   <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${userProfile.uid}`} alt="avatar" />
                   <button
                    onClick={handleLogout}
                    className="absolute inset-0 flex items-center justify-center bg-olive/80 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <Link
              to="/auth"
              className="rounded-full bg-paper border border-warm px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-olive hover:bg-olive hover:text-white transition-all active:scale-95 shadow-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
