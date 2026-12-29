"use client"; // Keep this! We need it for useState and useTheme

import PaletteSwitch from "./palette-switch";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Menu, X, User, Moon, Sun, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// 1. Define the props to accept the user from the layout
interface HeaderProps {
  user: { userId: string; userName: string } | null;
}



const navigation = [
  { name: "Wall art", href: "/wallpaper" },
  { name: "Signage", href: "/category/outdoor-signage" },
  { name: "Corporate", href: "/category/corporate-stationery" },
  { name: "Premium", href: "/category/premium-acrylic" },
  { name: "Decor", href: "/category/interior-decor" },
  { name: "Awards", href: "/category/recognition-events" },
];

// 2. Accept the user prop here! DO NOT call getUserSession() inside this file.
export function Header() {
  const [user,setUser] = useState<HeaderProps["user"]>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter(); 

  useEffect(() => {
    setMounted(true);
    const refresh = () => fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(setUser).catch(()=>setUser(null))
    refresh()
    window.addEventListener('session-updated',refresh)
    return ()=>window.removeEventListener('session-updated',refresh)
  }, []);

  const effectiveTheme = mounted ? resolvedTheme : "light";
  const isDark = effectiveTheme === "dark";

  // 3. Create the logout function
  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });

      if (response.ok) {
        // Send them to the login page (or home page)
        setUser(null); router.push('/login'); 
        // Force the server to re-render the layout and hide the user's name
        router.refresh(); 
      }
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="brand"><img src="/princorr/mark.svg" alt="" width="31" height="31"/>Princorr</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex lg:gap-x-5">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors relative group"
            >
              {item.name}
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full" />
            </Link>
          ))}
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          <PaletteSwitch />
          {/* Search */}
          <div className="relative hidden xl:block">
            <div className={cn("flex items-center transition-all duration-300", searchOpen ? "w-64" : "w-10")}>
              {searchOpen && (
                <Input
                  type="text"
                  placeholder="Search wall art…" onKeyDown={e=>{if(e.key==="Enter"){const path="/wallpaper?q="+encodeURIComponent(e.currentTarget.value); if(location.pathname==="/wallpaper"){history.replaceState(null,"",path);window.dispatchEvent(new Event("wall-search"))}else router.push(path);setMobileMenuOpen(false);setSearchOpen(false)}}}
                  className="pr-10 bg-secondary border-0"
                  autoFocus
                  onBlur={() => setSearchOpen(false)}
                />
              )}
              <button
                aria-label="Search wall art" onClick={() => setSearchOpen(!searchOpen)}
                className={cn("p-2 rounded-full hover:bg-secondary transition-colors", searchOpen && "absolute right-0")}
              >
                <Search className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Theme toggle */}
          <Button
            variant="ghost"
            size="sm"
            className="inline-flex p-2 rounded-full hover:bg-secondary transition-colors"
            aria-label="Toggle dark mode" onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {/* DESKTOP LOGIN/USER STATE */}
          <div className="hidden sm:flex">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">{user.userName}</span>
                <Button variant="outline" size="sm" className="gap-2" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button asChild variant="ghost" size="sm" className="gap-2">
                <Link href="/login" className="inline-flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <span>Login</span>
                </Link>
              </Button>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 rounded-full hover:bg-secondary transition-colors"
            aria-label="Menu" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div className={cn("lg:hidden overflow-hidden transition-all duration-300", mobileMenuOpen ? "max-h-[82vh] overflow-y-auto" : "max-h-0 invisible")}>
        <div className="px-4 py-4 space-y-2 bg-background border-t border-border">
          {/* Mobile search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input type="text" placeholder="Search wall art…" onKeyDown={e=>{if(e.key==="Enter"){const path="/wallpaper?q="+encodeURIComponent(e.currentTarget.value); if(location.pathname==="/wallpaper"){history.replaceState(null,"",path);window.dispatchEvent(new Event("wall-search"))}else router.push(path);setMobileMenuOpen(false);setSearchOpen(false)}}} className="pl-10 bg-secondary border-0" />
          </div>

          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="block px-4 py-3 text-base font-medium text-foreground hover:bg-secondary rounded-lg transition-colors"
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.name}
            </Link>
          ))}

          {/* MOBILE LOGIN/USER STATE */}
          <div className="pt-4 border-t border-border w-full">
            {user ? (
              <div className="flex items-center justify-between gap-4 w-full px-2">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="truncate">Welcome, {user.userName}</span>
                </div>
                <Button variant="outline" size="sm" className="gap-2" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </Button>
              </div>
            ) : (
              <Button asChild variant="outline" className="w-full justify-center gap-2">
                <Link href="/login" className="inline-flex items-center justify-center gap-2 w-full">
                  <User className="h-4 w-4" />
                  <span>Login / Sign up</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}