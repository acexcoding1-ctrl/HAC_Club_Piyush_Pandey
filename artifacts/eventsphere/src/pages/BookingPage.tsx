import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetEvent, getGetEventQueryKey, useCreateBooking } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Minus, Plus, Ticket, Download, CheckCircle } from "lucide-react";
import { formatDateTime, formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const event = useGetEvent(id, { query: { enabled: !!id, queryKey: getGetEventQueryKey(id) } });
  const createBooking = useCreateBooking();

  const [ticketCount, setTicketCount] = useState(1);
  const [booking, setBooking] = useState<{ id: string; qrCode: string | null; totalAmount: number } | null>(null);

  if (!user) {
    setLocation("/login");
    return null;
  }

  if (event.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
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
  const total = e.ticketPrice * ticketCount;

  const handleBook = () => {
    createBooking.mutate(
      { data: { eventId: id, ticketCount } },
      {
        onSuccess: (data) => {
          setBooking({ id: data.id, qrCode: data.qrCode ?? null, totalAmount: data.totalAmount });
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { message?: string } })?.data?.message || "Booking failed";
          toast({ title: "Booking failed", description: msg, variant: "destructive" });
        },
      }
    );
  };

  const downloadQR = () => {
    if (!booking?.qrCode) return;
    const a = document.createElement("a");
    a.href = booking.qrCode;
    a.download = `ticket-${booking.id}.png`;
    a.click();
  };

  if (booking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="font-serif text-2xl font-bold mb-2">Booking confirmed!</h1>
          <p className="text-muted-foreground mb-6">
            Your ticket for <strong>{e.title}</strong> is ready.
          </p>

          {booking.qrCode && (
            <div className="bg-white rounded-2xl p-6 shadow-lg mb-6 inline-block">
              <img src={booking.qrCode} alt="QR Code" className="w-48 h-48 mx-auto" data-testid="img-qr-code" />
              <p className="text-xs text-gray-500 mt-3">Scan this at the venue</p>
            </div>
          )}

          <div className="bg-card border border-card-border rounded-xl p-4 text-left mb-6 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Event</span>
              <span className="font-medium">{e.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span className="font-medium">{formatDateTime(e.date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tickets</span>
              <span className="font-medium">{ticketCount}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Total paid</span>
              <span className="text-primary">{e.ticketPrice === 0 ? "Free" : formatCurrency(booking.totalAmount)}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 gap-2" onClick={downloadQR} data-testid="button-download-qr">
              <Download className="w-4 h-4" /> Download ticket
            </Button>
            <Button className="flex-1" onClick={() => setLocation("/dashboard")} data-testid="button-go-dashboard">
              My tickets
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${id}`)} className="gap-1.5 mb-6" data-testid="button-back-event">
          <ArrowLeft className="w-4 h-4" /> Back to event
        </Button>

        <h1 className="font-serif text-2xl font-bold mb-6">Complete your booking</h1>

        {/* Event summary */}
        <div className="bg-card border border-card-border rounded-xl p-5 mb-6 flex gap-4">
          {e.imageUrl ? (
            <img src={e.imageUrl} alt={e.title} className="w-20 h-20 rounded-lg object-cover shrink-0" />
          ) : (
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20 shrink-0 flex items-center justify-center">
              <span className="text-2xl font-bold text-primary/30">{e.title.charAt(0)}</span>
            </div>
          )}
          <div>
            <h2 className="font-semibold">{e.title}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{formatDateTime(e.date)}</p>
            <p className="text-sm text-muted-foreground">{e.location}</p>
          </div>
        </div>

        {/* Ticket count */}
        <div className="bg-card border border-card-border rounded-xl p-5 mb-6">
          <h2 className="font-semibold mb-4">Select tickets</h2>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setTicketCount(Math.max(1, ticketCount - 1))}
              disabled={ticketCount <= 1}
              data-testid="button-decrease-tickets"
            >
              <Minus className="w-4 h-4" />
            </Button>
            <div className="w-16 text-center">
              <span className="font-serif text-2xl font-bold">{ticketCount}</span>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setTicketCount(Math.min(e.seatsAvailable, ticketCount + 1))}
              disabled={ticketCount >= e.seatsAvailable}
              data-testid="button-increase-tickets"
            >
              <Plus className="w-4 h-4" />
            </Button>
            <span className="text-sm text-muted-foreground ml-2">{e.seatsAvailable} available</span>
          </div>
        </div>

        {/* Price summary */}
        <div className="bg-card border border-card-border rounded-xl p-5 mb-6">
          <h2 className="font-semibold mb-4">Price summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {e.ticketPrice === 0 ? "Free ticket" : `${formatCurrency(e.ticketPrice)} x ${ticketCount}`}
              </span>
              <span>{e.ticketPrice === 0 ? "Free" : formatCurrency(e.ticketPrice * ticketCount)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Platform fee</span>
              <span>Free</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold text-base">
              <span>Total</span>
              <span className="text-primary">{e.ticketPrice === 0 ? "Free" : formatCurrency(total)}</span>
            </div>
          </div>
        </div>

        {/* Payment note */}
        {e.ticketPrice > 0 && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-6 text-sm text-amber-800 dark:text-amber-200">
            This is a sandbox environment. No real payment will be processed.
          </div>
        )}

        <Button
          className="w-full"
          size="lg"
          onClick={handleBook}
          disabled={createBooking.isPending}
          data-testid="button-confirm-booking"
        >
          <Ticket className="w-4 h-4 mr-2" />
          {createBooking.isPending ? "Processing..." : e.ticketPrice === 0 ? "Reserve free ticket" : `Pay ${formatCurrency(total)}`}
        </Button>
      </div>
    </div>
  );
}
