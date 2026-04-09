import { useState } from "react";
import { useLocation } from "wouter";
import {
  useGetOrganizerEvents, useGetOrganizerStats, useDeleteEvent,
  useCreateEvent, useUpdateEvent,
  getGetOrganizerEventsQueryKey, getGetOrganizerStatsQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Plus, Edit, Trash2, Ticket, TrendingUp, Calendar, DollarSign } from "lucide-react";
import { formatDate, formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["Music", "Tech", "Workshop", "Food", "Art", "Sports", "College", "Community", "Festival", "Business"];

const eventSchema = z.object({
  title: z.string().min(3, "Title required"),
  description: z.string().min(10, "Description required"),
  category: z.string().min(1, "Category required"),
  date: z.string().min(1, "Date required"),
  location: z.string().min(3, "Location required"),
  ticketPrice: z.coerce.number().min(0, "Price must be 0 or more"),
  totalSeats: z.coerce.number().int().min(1, "At least 1 seat"),
  imageUrl: z.string().url("Enter a valid image URL").or(z.literal("")).optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
});

type EventForm = z.infer<typeof eventSchema>;

function StatusBadge({ status }: { status: string }) {
  const cls = status === "approved" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
    : status === "rejected" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
    : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
  return <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", cls)}>{status}</span>;
}

export default function OrganizerPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const events = useGetOrganizerEvents();
  const stats = useGetOrganizerStats();
  const deleteEvent = useDeleteEvent();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const form = useForm<EventForm>({
    resolver: zodResolver(eventSchema),
    defaultValues: { title: "", description: "", category: "", date: "", location: "", ticketPrice: 0, totalSeats: 50, imageUrl: "" },
  });

  if (!user || (user.role !== "organizer" && user.role !== "admin")) {
    setLocation("/login");
    return null;
  }

  const openCreate = () => {
    form.reset({ title: "", description: "", category: "", date: "", location: "", ticketPrice: 0, totalSeats: 50, imageUrl: "" });
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (event: NonNullable<typeof events.data>[0]) => {
    const dateStr = new Date(event.date).toISOString().slice(0, 16);
    form.reset({
      title: event.title,
      description: event.description,
      category: event.category,
      date: dateStr,
      location: event.location,
      ticketPrice: event.ticketPrice,
      totalSeats: event.totalSeats,
      imageUrl: event.imageUrl || "",
      latitude: event.latitude ?? undefined,
      longitude: event.longitude ?? undefined,
    });
    setEditingId(event.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (!confirm("Delete this event?")) return;
    deleteEvent.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetOrganizerEventsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetOrganizerStatsQueryKey() });
        toast({ title: "Event deleted" });
      },
      onError: () => toast({ title: "Error", description: "Could not delete event", variant: "destructive" }),
    });
  };

  const onSubmit = (values: EventForm) => {
    const data = {
      ...values,
      date: new Date(values.date).toISOString(),
      imageUrl: values.imageUrl || null,
      latitude: values.latitude || null,
      longitude: values.longitude || null,
    };

    if (editingId) {
      updateEvent.mutate({ id: editingId, data }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetOrganizerEventsQueryKey() });
          toast({ title: "Event updated" });
          setShowForm(false);
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to update event";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      });
    } else {
      createEvent.mutate({ data }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetOrganizerEventsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetOrganizerStatsQueryKey() });
          toast({ title: "Event submitted", description: "Waiting for admin approval." });
          setShowForm(false);
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to create event";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      });
    }
  };

  const chartData = stats.data?.recentBookings?.slice(0, 7).map((b, i) => ({
    name: `Booking ${i + 1}`,
    amount: b.totalAmount,
  })) || [];

  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-2xl font-bold">Organizer dashboard</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage your events</p>
          </div>
          <Button onClick={openCreate} className="gap-2" data-testid="button-create-event">
            <Plus className="w-4 h-4" /> Create event
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total events", value: stats.data?.totalEvents ?? 0, icon: <Calendar className="w-5 h-5" />, color: "text-primary" },
            { label: "Tickets sold", value: stats.data?.totalTicketsSold ?? 0, icon: <Ticket className="w-5 h-5" />, color: "text-secondary" },
            { label: "Revenue", value: formatCurrency(stats.data?.totalRevenue ?? 0), icon: <DollarSign className="w-5 h-5" />, color: "text-green-600", isStr: true },
            { label: "Upcoming", value: stats.data?.upcomingEvents ?? 0, icon: <TrendingUp className="w-5 h-5" />, color: "text-amber-600" },
          ].map(s => (
            <div key={s.label} className="bg-card border border-card-border rounded-xl p-5" data-testid={`stat-${s.label.replace(/\s/g, "-").toLowerCase()}`}>
              <div className={cn("mb-3", s.color)}>{s.icon}</div>
              <div className={cn("font-serif text-2xl font-bold", s.color)}>{s.isStr ? s.value : s.value.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Revenue chart */}
        {chartData.length > 0 && (
          <div className="bg-card border border-card-border rounded-xl p-6 mb-8">
            <h2 className="font-semibold mb-4">Recent bookings revenue</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [formatCurrency(Number(v)), "Revenue"]} />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Events list */}
        <div>
          <h2 className="font-semibold mb-4">My events ({events.data?.length ?? 0})</h2>
          {events.isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-xl p-5 animate-pulse h-24" />
              ))}
            </div>
          ) : events.data && events.data.length > 0 ? (
            <div className="space-y-3">
              {events.data.map(event => (
                <div key={event.id} className="bg-card border border-card-border rounded-xl p-5 flex items-start gap-4" data-testid={`row-event-${event.id}`}>
                  <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-muted">
                    {event.imageUrl ? (
                      <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                        <span className="font-bold text-sm text-primary/30">{event.title.charAt(0)}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-sm">{event.title}</h3>
                      <StatusBadge status={event.status} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {formatDate(event.date)} · {event.location} · {formatCurrency(event.ticketPrice)} · {event.seatsAvailable}/{event.totalSeats} seats
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(event)} data-testid={`button-edit-event-${event.id}`}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDelete(event.id)} data-testid={`button-delete-event-${event.id}`}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border-2 border-dashed border-border rounded-xl">
              <Calendar className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              <h3 className="font-semibold mb-2">No events yet</h3>
              <p className="text-muted-foreground text-sm mb-4">Create your first event and start selling tickets</p>
              <Button onClick={openCreate} data-testid="button-create-first-event">Create event</Button>
            </div>
          )}
        </div>
      </div>

      {/* Event Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{editingId ? "Edit event" : "Create new event"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="title" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Event title</FormLabel>
                    <FormControl><Input placeholder="Summer Tech Fest 2025" {...field} data-testid="input-event-title" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea placeholder="Describe your event..." rows={3} {...field} data-testid="input-event-description" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-event-category"><SelectValue placeholder="Select category" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="date" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date & Time</FormLabel>
                    <FormControl><Input type="datetime-local" {...field} data-testid="input-event-date" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="location" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Location</FormLabel>
                    <FormControl><Input placeholder="Venue name, City" {...field} data-testid="input-event-location" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="ticketPrice" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ticket price (₹, 0 for free)</FormLabel>
                    <FormControl><Input type="number" min={0} step={10} {...field} data-testid="input-event-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="totalSeats" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total seats</FormLabel>
                    <FormControl><Input type="number" min={1} {...field} data-testid="input-event-seats" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="imageUrl" render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Image URL (optional)</FormLabel>
                    <FormControl><Input placeholder="https://..." {...field} data-testid="input-event-image" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1" disabled={createEvent.isPending || updateEvent.isPending} data-testid="button-save-event">
                  {createEvent.isPending || updateEvent.isPending ? "Saving..." : editingId ? "Update event" : "Submit for review"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
