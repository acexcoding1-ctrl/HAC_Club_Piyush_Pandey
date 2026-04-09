import { useState } from "react";
import { useLocation } from "wouter";
import { useGetTrendingEvents, useGetEventCategories } from "@workspace/api-client-react";
import { EventCard } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ArrowRight, MapPin, Calendar, Ticket, Star } from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, string> = {
  Music: "🎵", Tech: "💻", Workshop: "🔧", Food: "🍜",
  Art: "🎨", Sports: "⚽", College: "🎓", Community: "🤝",
  Festival: "🎉", Business: "💼",
};

const HERO_CATEGORIES = ["Music", "Tech", "Workshop", "Food", "Art", "Sports", "College", "Community", "Festival", "Business"];

export default function HomePage() {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  const trending = useGetTrendingEvents();
  const categories = useGetEventCategories();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      setLocation(`/events?search=${encodeURIComponent(search)}`);
    } else {
      setLocation("/events");
    }
  };

  return (
    <div className="min-h-screen">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-accent/30 to-background py-20 md:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.12),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(var(--secondary)/0.10),transparent_70%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-accent text-accent-foreground rounded-full px-4 py-1.5 text-sm font-medium mb-6 animate-fade-in-up opacity-0">
            <Star className="w-3.5 h-3.5" />
            Discover events near you
          </div>
          <h1 className="font-serif text-5xl md:text-7xl font-bold leading-tight mb-6 animate-fade-in-up opacity-0 stagger-1">
            Your city's pulse,
            <br />
            <span className="gradient-text">one ticket away</span>
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-10 animate-fade-in-up opacity-0 stagger-2">
            Discover college fests, pop-up markets, workshops, and community events happening around you. Book tickets instantly.
          </p>

          <form onSubmit={handleSearch} className="flex max-w-2xl mx-auto gap-3 animate-fade-in-up opacity-0 stagger-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search events, artists, colleges..."
                className="pl-10 h-12 text-base"
                value={search}
                onChange={e => setSearch(e.target.value)}
                data-testid="input-search-hero"
              />
            </div>
            <Button type="submit" size="lg" className="h-12 px-6" data-testid="button-search-hero">
              <Search className="w-4 h-4 mr-2" />
              Search
            </Button>
          </form>

          <div className="flex flex-wrap justify-center gap-2 mt-6 animate-fade-in-up opacity-0 stagger-4">
            {HERO_CATEGORIES.slice(0, 6).map(cat => (
              <button
                key={cat}
                onClick={() => setLocation(`/events?category=${cat}`)}
                className="flex items-center gap-1.5 bg-background border border-border hover:border-primary hover:text-primary rounded-full px-3 py-1.5 text-sm transition-all"
                data-testid={`button-category-${cat}`}
              >
                <span>{CATEGORY_ICONS[cat]}</span>
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-3 gap-6 md:gap-12 text-center">
            {[
              { icon: <MapPin className="w-5 h-5" />, label: "Cities", value: "50+" },
              { icon: <Ticket className="w-5 h-5" />, label: "Events Monthly", value: "1,000+" },
              { icon: <Calendar className="w-5 h-5" />, label: "Happy Attendees", value: "10k+" },
            ].map(stat => (
              <div key={stat.label} className="flex flex-col items-center gap-1">
                <div className="text-primary mb-1">{stat.icon}</div>
                <div className="font-serif font-bold text-2xl md:text-3xl">{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRENDING EVENTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold">Trending now</h2>
            <p className="text-muted-foreground text-sm mt-1">Events everyone's talking about</p>
          </div>
          <Button variant="ghost" onClick={() => setLocation("/events")} className="gap-1" data-testid="link-view-all-events">
            View all <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        {trending.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-xl overflow-hidden animate-pulse">
                <div className="h-44 bg-muted" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : trending.data && trending.data.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {trending.data.map((event, i) => (
              <EventCard key={event.id} event={event} index={i} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Ticket className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No events yet</p>
            <p className="text-sm mt-1">Check back soon for upcoming events</p>
          </div>
        )}
      </section>

      {/* CATEGORIES */}
      {categories.data && categories.data.length > 0 && (
        <section className="bg-muted/40 border-y border-border py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold mb-8 text-center">Browse by category</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {categories.data.map(cat => (
                <button
                  key={cat.category}
                  onClick={() => setLocation(`/events?category=${cat.category}`)}
                  className="group bg-card border border-card-border hover:border-primary rounded-xl p-4 text-center transition-all hover:-translate-y-0.5"
                  data-testid={`button-browse-category-${cat.category}`}
                >
                  <div className="text-3xl mb-2">{CATEGORY_ICONS[cat.category] || "🎪"}</div>
                  <div className="font-medium text-sm">{cat.category}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{cat.count} events</div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-gradient-to-br from-primary/10 via-secondary/10 to-primary/5 border border-primary/20 rounded-2xl p-10 md:p-16 text-center">
          <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">Host your own event</h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8">
            Create and manage events, sell tickets, and reach thousands of attendees in your city.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" onClick={() => setLocation("/register")} data-testid="button-cta-register">
              Get started for free
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => setLocation("/events")} data-testid="button-cta-discover">
              Explore events
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
