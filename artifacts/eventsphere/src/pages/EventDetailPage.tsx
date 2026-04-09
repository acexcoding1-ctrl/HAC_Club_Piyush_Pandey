import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetEvent, getGetEventQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MapPin, Calendar, Users, Ticket, ArrowLeft, Share2, Clock } from "lucide-react";
import { formatDateTime, formatCurrency, getCategoryColor, cn } from "@/lib/utils";

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const event = useGetEvent(id, { query: { enabled: !!id, queryKey: getGetEventQueryKey(id) } });

  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (event.isLoading) {
    return (
      <div className="min-h-screen">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-72 bg-muted rounded-2xl" />
            <div className="h-8 bg-muted rounded w-2/3" />
            <div className="h-4 bg-muted rounded w-1/2" />
            <div className="h-24 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!event.data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-serif text-2xl font-bold mb-2">Event not found</h2>
          <Button onClick={() => setLocation("/events")}>Browse events</Button>
        </div>
      </div>
    );
  }

  const e = event.data;
  const soldPercent = Math.round(((e.totalSeats - e.seatsAvailable) / e.totalSeats) * 100);
  const isSoldOut = e.seatsAvailable === 0;

  return (
    <div className="min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/events")} className="gap-1.5" data-testid="button-back-events">
            <ArrowLeft className="w-4 h-4" /> Events
          </Button>
          <Button variant="ghost" size="sm" onClick={handleShare} className="ml-auto gap-1.5" data-testid="button-share-event">
            <Share2 className="w-4 h-4" />
            {copied ? "Copied!" : "Share"}
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* LEFT */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image */}
            <div className="relative h-72 md:h-96 rounded-2xl overflow-hidden bg-muted">
              {e.imageUrl ? (
                <img src={e.imageUrl} alt={e.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                  <span className="text-7xl font-bold text-primary/20">{e.title.charAt(0)}</span>
                </div>
              )}
              <div className="absolute top-4 left-4 flex gap-2">
                <Badge className={cn("text-xs font-semibold", getCategoryColor(e.category))}>{e.category}</Badge>
                {e.ticketPrice === 0 && <Badge className="bg-green-500 text-white">Free</Badge>}
              </div>
            </div>

            {/* Title & meta */}
            <div>
              <h1 className="font-serif text-3xl md:text-4xl font-bold mb-3">{e.title}</h1>
              <p className="text-muted-foreground text-sm">Organized by <span className="font-medium text-foreground">{e.organizerName}</span></p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 bg-card border border-card-border rounded-xl p-4">
                <Calendar className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Date & Time</p>
                  <p className="font-medium text-sm">{formatDateTime(e.date)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-card border border-card-border rounded-xl p-4">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Location</p>
                  <p className="font-medium text-sm">{e.location}</p>
                </div>
              </div>
            </div>

            <Separator />

            <div>
              <h2 className="font-serif text-xl font-semibold mb-3">About this event</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{e.description}</p>
            </div>

            {e.latitude && e.longitude && (
              <div>
                <h2 className="font-serif text-xl font-semibold mb-3">Location</h2>
                <div className="bg-muted rounded-xl p-4 text-sm text-muted-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Coordinates: {e.latitude.toFixed(4)}, {e.longitude.toFixed(4)}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${e.latitude}&mlon=${e.longitude}&zoom=15`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto text-primary hover:underline text-xs"
                  >
                    Open in map
                  </a>
                </div>
              </div>
            )}

            <div>
              <h2 className="font-serif text-xl font-semibold mb-3">Organizer</h2>
              <div className="flex items-center gap-3 bg-card border border-card-border rounded-xl p-4">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold">
                  {e.organizerName.charAt(0)}
                </div>
                <div>
                  <p className="font-medium">{e.organizerName}</p>
                  <p className="text-xs text-muted-foreground">Event Organizer</p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT — booking widget */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-card border border-card-border rounded-2xl p-6 shadow-lg">
              <div className="mb-5">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-serif text-3xl font-bold text-primary">
                    {e.ticketPrice === 0 ? "Free" : formatCurrency(e.ticketPrice)}
                  </span>
                  {e.ticketPrice > 0 && <span className="text-sm text-muted-foreground">per ticket</span>}
                </div>
              </div>

              <div className="space-y-3 mb-5 text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>Availability</span>
                  </div>
                  <span className={cn("font-medium", isSoldOut ? "text-red-500" : e.seatsAvailable < 20 ? "text-amber-500" : "text-green-600")}>
                    {isSoldOut ? "Sold out" : `${e.seatsAvailable} / ${e.totalSeats} left`}
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all", soldPercent > 80 ? "bg-red-400" : soldPercent > 50 ? "bg-amber-400" : "bg-green-400")}
                    style={{ width: `${soldPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>Event date</span>
                  </div>
                  <span className="font-medium text-foreground text-xs">{formatDateTime(e.date)}</span>
                </div>
              </div>

              {!isSoldOut && e.status === "approved" ? (
                user ? (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => setLocation(`/book/${e.id}`)}
                    data-testid="button-book-ticket"
                  >
                    <Ticket className="w-4 h-4 mr-2" />
                    Book tickets
                  </Button>
                ) : (
                  <Button className="w-full" size="lg" onClick={() => setLocation("/login")} data-testid="button-login-to-book">
                    Sign in to book
                  </Button>
                )
              ) : (
                <Button className="w-full" size="lg" disabled data-testid="button-sold-out">
                  {isSoldOut ? "Sold out" : "Not available"}
                </Button>
              )}

              <p className="text-xs text-muted-foreground text-center mt-3">No hidden fees. Instant confirmation.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
