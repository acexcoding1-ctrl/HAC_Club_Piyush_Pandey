import { useState } from "react";
import { useLocation } from "wouter";
import { useGetUserBookings, useCancelBooking, getGetUserBookingsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Ticket, Calendar, Download, X, ArrowRight } from "lucide-react";
import { formatDateTime, formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const bookings = useGetUserBookings();
  const cancelBooking = useCancelBooking();
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [expandedQR, setExpandedQR] = useState<string | null>(null);

  if (!user) {
    setLocation("/login");
    return null;
  }

  const now = new Date();
  const upcoming = bookings.data?.filter(b => b.status === "active" && new Date(b.event.date) > now) || [];
  const past = bookings.data?.filter(b => b.status === "active" && new Date(b.event.date) <= now) || [];
  const cancelled = bookings.data?.filter(b => b.status === "cancelled") || [];

  const handleCancel = (bookingId: string) => {
    setCancellingId(bookingId);
    cancelBooking.mutate({ id: bookingId }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetUserBookingsQueryKey() });
        toast({ title: "Booking cancelled", description: "Your refund will be processed shortly." });
        setCancellingId(null);
      },
      onError: () => {
        toast({ title: "Error", description: "Could not cancel booking", variant: "destructive" });
        setCancellingId(null);
      },
    });
  };

  const downloadQR = (qrCode: string, bookingId: string) => {
    const a = document.createElement("a");
    a.href = qrCode;
    a.download = `ticket-${bookingId}.png`;
    a.click();
  };

  const BookingCard = ({ b, showCancel = true }: { b: typeof upcoming[0]; showCancel?: boolean }) => (
    <div className="bg-card border border-card-border rounded-xl overflow-hidden" data-testid={`card-booking-${b.id}`}>
      <div className="flex gap-4 p-5">
        <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-muted">
          {b.event.imageUrl ? (
            <img src={b.event.imageUrl} alt={b.event.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
              <span className="font-bold text-lg text-primary/30">{b.event.title.charAt(0)}</span>
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm leading-tight">{b.event.title}</h3>
            <Badge variant={b.status === "cancelled" ? "secondary" : "default"} className="shrink-0 text-xs">
              {b.status === "active" ? "Active" : "Cancelled"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" /> {formatDateTime(b.event.date)}
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
            <Ticket className="w-3 h-3" /> {b.ticketCount} ticket{b.ticketCount > 1 ? "s" : ""}
            {b.event.ticketPrice > 0 && ` · ${formatCurrency(b.totalAmount)}`}
          </p>
        </div>
      </div>

      {b.qrCode && b.status === "active" && (
        <div className="border-t border-border px-5 py-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setExpandedQR(expandedQR === b.id ? null : b.id)}
              data-testid={`button-show-qr-${b.id}`}
            >
              <Ticket className="w-3 h-3" />
              {expandedQR === b.id ? "Hide QR" : "Show QR"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => downloadQR(b.qrCode!, b.id)}
              data-testid={`button-download-qr-${b.id}`}
            >
              <Download className="w-3 h-3" /> Download
            </Button>
            {showCancel && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs text-destructive hover:text-destructive ml-auto"
                onClick={() => handleCancel(b.id)}
                disabled={cancellingId === b.id}
                data-testid={`button-cancel-booking-${b.id}`}
              >
                <X className="w-3 h-3" />
                {cancellingId === b.id ? "Cancelling..." : "Cancel"}
              </Button>
            )}
          </div>
          {expandedQR === b.id && b.qrCode && (
            <div className="mt-3 flex justify-center">
              <div className="bg-white rounded-xl p-3">
                <img src={b.qrCode} alt="QR Code" className="w-36 h-36" data-testid={`img-qr-${b.id}`} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="font-serif text-2xl font-bold">My tickets</h1>
            <p className="text-muted-foreground text-sm mt-1">Welcome back, {user.name}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setLocation("/events")} className="gap-1.5" data-testid="button-discover-more">
            Discover more <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Upcoming", value: upcoming.length, color: "text-primary" },
            { label: "Attended", value: past.length, color: "text-green-600" },
            { label: "Cancelled", value: cancelled.length, color: "text-muted-foreground" },
          ].map(s => (
            <div key={s.label} className="bg-card border border-card-border rounded-xl p-4 text-center">
              <div className={cn("font-serif text-2xl font-bold", s.color)}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {bookings.isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-xl p-5 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-16 h-16 bg-muted rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : bookings.data && bookings.data.length > 0 ? (
          <Tabs defaultValue="upcoming">
            <TabsList className="mb-6">
              <TabsTrigger value="upcoming" data-testid="tab-upcoming">Upcoming ({upcoming.length})</TabsTrigger>
              <TabsTrigger value="past" data-testid="tab-past">Past ({past.length})</TabsTrigger>
              <TabsTrigger value="cancelled" data-testid="tab-cancelled">Cancelled ({cancelled.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-4">
              {upcoming.length > 0 ? upcoming.map(b => <BookingCard key={b.id} b={b} />) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Ticket className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p>No upcoming events</p>
                  <Button size="sm" className="mt-3" onClick={() => setLocation("/events")} data-testid="button-find-events">Find events</Button>
                </div>
              )}
            </TabsContent>

            <TabsContent value="past" className="space-y-4">
              {past.length > 0 ? past.map(b => <BookingCard key={b.id} b={b} showCancel={false} />) : (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No past events yet</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="cancelled" className="space-y-4">
              {cancelled.length > 0 ? cancelled.map(b => <BookingCard key={b.id} b={b} showCancel={false} />) : (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No cancelled bookings</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center py-20">
            <Ticket className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
            <h3 className="font-semibold text-lg mb-2">No tickets yet</h3>
            <p className="text-muted-foreground text-sm mb-6">Start exploring events near you</p>
            <Button onClick={() => setLocation("/events")} data-testid="button-browse-events-empty">Browse events</Button>
          </div>
        )}
      </div>
    </div>
  );
}
