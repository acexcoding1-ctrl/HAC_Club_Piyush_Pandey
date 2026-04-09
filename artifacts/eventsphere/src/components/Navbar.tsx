import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Moon, Sun, Menu, X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavbarProps {
  dark: boolean;
  toggleDark: () => void;
}

export function Navbar({ dark, toggleDark }: NavbarProps) {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const dashboardLink = user?.role === "admin" ? "/admin" : user?.role === "organizer" ? "/organizer" : "/dashboard";

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 group" data-testid="link-logo">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-xl gradient-text">EventSphere</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/events" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-events">
              Discover
            </Link>
            {user && (
              <Link href={dashboardLink} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-dashboard">
                {user.role === "admin" ? "Admin" : user.role === "organizer" ? "My Events" : "My Tickets"}
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={toggleDark} data-testid="button-toggle-dark" className="rounded-full">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="rounded-full p-0 h-9 w-9" data-testid="button-user-menu">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                        {user.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={dashboardLink} data-testid="link-dashboard-menu">Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive" data-testid="button-logout">
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild data-testid="link-login">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button size="sm" asChild data-testid="link-register">
                  <Link href="/register">Get started</Link>
                </Button>
              </div>
            )}

            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)} data-testid="button-mobile-menu">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border py-4 space-y-3">
            <Link href="/events" className="block text-sm font-medium px-2 py-2 rounded-md hover:bg-muted" onClick={() => setMobileOpen(false)}>
              Discover Events
            </Link>
            {user ? (
              <>
                <Link href={dashboardLink} className="block text-sm font-medium px-2 py-2 rounded-md hover:bg-muted" onClick={() => setMobileOpen(false)}>
                  Dashboard
                </Link>
                <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="block w-full text-left text-sm font-medium px-2 py-2 rounded-md hover:bg-muted text-destructive">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="block text-sm font-medium px-2 py-2 rounded-md hover:bg-muted" onClick={() => setMobileOpen(false)}>
                  Sign in
                </Link>
                <Link href="/register" className="block text-sm font-medium px-2 py-2 rounded-md bg-primary text-primary-foreground" onClick={() => setMobileOpen(false)}>
                  Get started
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

interface EventCardProps {
  event: {
    id: string;
    title: string;
    category: string;
    date: string;
    location: string;
    ticketPrice: number;
    seatsAvailable: number;
    totalSeats: number;
    imageUrl?: string | null;
    organizerName: string;
    status: string;
  };
  index?: number;
}

export function EventCard({ event, index = 0 }: EventCardProps) {
  const staggerClass = `stagger-${Math.min(index + 1, 6)}`;
  const { getCategoryColor, formatDate, formatCurrency } = {
    getCategoryColor: (c: string) => {
      const colors: Record<string, string> = {
        Music: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
        Tech: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
        Workshop: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
        Food: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
        Art: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
        Sports: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
        College: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
        Community: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
        Festival: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
        Business: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
      };
      return colors[c] || "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    },
    formatDate: (d: string | Date) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    formatCurrency: (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n),
  };

  const soldPercent = Math.round(((event.totalSeats - event.seatsAvailable) / event.totalSeats) * 100);

  return (
    <Link href={`/events/${event.id}`} data-testid={`card-event-${event.id}`}>
      <div className={cn("group bg-card border border-card-border rounded-xl overflow-hidden card-hover animate-fade-in-up opacity-0", staggerClass)}>
        <div className="relative h-44 bg-muted overflow-hidden">
          {event.imageUrl ? (
            <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
              <span className="text-4xl font-bold text-primary/30">{event.title.charAt(0)}</span>
            </div>
          )}
          <div className="absolute top-3 left-3">
            <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", getCategoryColor(event.category))}>
              {event.category}
            </span>
          </div>
          {event.ticketPrice === 0 && (
            <div className="absolute top-3 right-3">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-green-500 text-white">Free</span>
            </div>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-serif font-semibold text-base leading-tight mb-1 group-hover:text-primary transition-colors line-clamp-2">
            {event.title}
          </h3>
          <p className="text-xs text-muted-foreground mb-3">{event.organizerName}</p>
          <div className="space-y-1.5 text-xs text-muted-foreground mb-3">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 shrink-0">📅</span>
              <span>{formatDate(event.date)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 shrink-0">📍</span>
              <span className="line-clamp-1">{event.location}</span>
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-border">
            <span className="font-semibold text-sm text-primary">
              {event.ticketPrice === 0 ? "Free" : formatCurrency(event.ticketPrice)}
            </span>
            <div className="text-right">
              <span className={cn("text-xs font-medium", event.seatsAvailable < 10 ? "text-red-500" : "text-muted-foreground")}>
                {event.seatsAvailable} seats left
              </span>
              <div className="mt-1 w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all", soldPercent > 80 ? "bg-red-400" : soldPercent > 50 ? "bg-amber-400" : "bg-green-400")}
                  style={{ width: `${soldPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
