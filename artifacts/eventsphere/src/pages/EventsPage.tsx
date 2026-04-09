import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useListEvents, useGetEventCategories } from "@workspace/api-client-react";
import { EventCard } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, SlidersHorizontal, X, MapPin } from "lucide-react";

const CATEGORIES = ["Music", "Tech", "Workshop", "Food", "Art", "Sports", "College", "Community", "Festival", "Business"];

function parseSearch(search: string) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return {
    search: params.get("search") || "",
    category: params.get("category") || "",
  };
}

export default function EventsPage() {
  const [location] = useLocation();
  const initial = parseSearch(window.location.search);

  const [search, setSearch] = useState(initial.search);
  const [category, setCategory] = useState(initial.category);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState(initial.search);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const params: Record<string, string | number | undefined> = {};
  if (debouncedSearch) params.search = debouncedSearch;
  if (category) params.category = category;
  if (minPrice) params.minPrice = Number(minPrice);
  if (maxPrice) params.maxPrice = Number(maxPrice);

  const events = useListEvents(params);
  const categoryCounts = useGetEventCategories();

  const activeFilters = [
    category && { label: category, clear: () => setCategory("") },
    minPrice && { label: `Min ₹${minPrice}`, clear: () => setMinPrice("") },
    maxPrice && { label: `Max ₹${maxPrice}`, clear: () => setMaxPrice("") },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  return (
    <div className="min-h-screen">
      {/* HEADER */}
      <div className="border-b border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="font-serif text-3xl font-bold mb-6">Discover events</h1>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search events..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
                data-testid="input-search-events"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
              data-testid="button-toggle-filters"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilters.length > 0 && (
                <Badge variant="secondary" className="h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {activeFilters.length}
                </Badge>
              )}
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 p-4 bg-background border border-border rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</label>
                <Select value={category || "_all"} onValueChange={v => setCategory(v === "_all" ? "" : v)}>
                  <SelectTrigger data-testid="select-category">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_all">All categories</SelectItem>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Min price (₹)</label>
                <Input type="number" placeholder="0" value={minPrice} onChange={e => setMinPrice(e.target.value)} data-testid="input-min-price" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Max price (₹)</label>
                <Input type="number" placeholder="Any" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} data-testid="input-max-price" />
              </div>
            </div>
          )}

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {activeFilters.map(f => (
                <Badge key={f.label} variant="secondary" className="gap-1 cursor-pointer" onClick={f.clear}>
                  {f.label} <X className="w-3 h-3" />
                </Badge>
              ))}
              <button
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => { setCategory(""); setMinPrice(""); setMaxPrice(""); }}
              >
                Clear all
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => setCategory("")}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all ${!category ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-muted-foreground/50"}`}
              data-testid="button-cat-all"
            >
              All
            </button>
            {categoryCounts.data?.map(c => (
              <button
                key={c.category}
                onClick={() => setCategory(prev => prev === c.category ? "" : c.category)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${category === c.category ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-muted-foreground/50"}`}
                data-testid={`button-cat-${c.category}`}
              >
                {c.category} <span className="opacity-60">({c.count})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* GRID */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {events.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-xl overflow-hidden animate-pulse">
                <div className="h-44 bg-muted" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : events.data && events.data.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground mb-5">{events.data.length} event{events.data.length !== 1 ? "s" : ""} found</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {events.data.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-24">
            <MapPin className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
            <h3 className="font-semibold text-lg mb-2">No events found</h3>
            <p className="text-muted-foreground text-sm">Try adjusting your filters or search terms</p>
            <Button variant="outline" className="mt-4" onClick={() => { setSearch(""); setCategory(""); setMinPrice(""); setMaxPrice(""); }}>
              Clear filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
