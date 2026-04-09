import { useLocation } from "wouter";
import {
  useAdminListEvents, useAdminListUsers, useGetAnalytics,
  useApproveEvent,
  getAdminListEventsQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { CheckCircle, XCircle, Users, CalendarDays, Ticket, DollarSign } from "lucide-react";
import { formatDate, formatCurrency, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const PIE_COLORS = ["hsl(262,83%,58%)", "hsl(340,82%,52%)", "hsl(199,89%,48%)", "hsl(142,71%,45%)", "hsl(38,92%,50%)", "#8b5cf6", "#ec4899"];

function StatusBadge({ status }: { status: string }) {
  const cls = status === "approved" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
    : status === "rejected" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
    : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
  return <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full capitalize", cls)}>{status}</span>;
}

export default function AdminPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const allEvents = useAdminListEvents();
  const allUsers = useAdminListUsers();
  const analytics = useGetAnalytics();
  const approveEvent = useApproveEvent();

  if (!user || user.role !== "admin") {
    setLocation("/login");
    return null;
  }

  const handleApprove = (id: string, status: "approved" | "rejected") => {
    approveEvent.mutate({ id, data: { status } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getAdminListEventsQueryKey() });
        toast({ title: `Event ${status}`, description: `The event has been ${status}.` });
      },
      onError: () => toast({ title: "Error", description: "Action failed", variant: "destructive" }),
    });
  };

  const pendingEvents = allEvents.data?.filter(e => e.status === "pending") || [];

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="font-serif text-2xl font-bold">Admin panel</h1>
          <p className="text-muted-foreground text-sm mt-1">Platform oversight and management</p>
        </div>

        {/* Analytics overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total users", value: analytics.data?.totalUsers ?? 0, icon: <Users className="w-5 h-5" />, color: "text-primary" },
            { label: "Total events", value: analytics.data?.totalEvents ?? 0, icon: <CalendarDays className="w-5 h-5" />, color: "text-secondary" },
            { label: "Total bookings", value: analytics.data?.totalBookings ?? 0, icon: <Ticket className="w-5 h-5" />, color: "text-blue-600" },
            { label: "Platform revenue", value: formatCurrency(analytics.data?.totalRevenue ?? 0), icon: <DollarSign className="w-5 h-5" />, color: "text-green-600", isStr: true },
          ].map(s => (
            <div key={s.label} className="bg-card border border-card-border rounded-xl p-5">
              <div className={cn("mb-3", s.color)}>{s.icon}</div>
              <div className={cn("font-serif text-2xl font-bold", s.color)}>{s.isStr ? s.value : Number(s.value).toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        <Tabs defaultValue="events">
          <TabsList className="mb-6">
            <TabsTrigger value="events" data-testid="tab-admin-events">
              Events
              {pendingEvents.length > 0 && (
                <span className="ml-2 bg-amber-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {pendingEvents.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-admin-users">Users</TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-admin-analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="events">
            <div className="space-y-3">
              {allEvents.isLoading ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="bg-card border border-card-border rounded-xl p-5 animate-pulse h-20" />
                ))
              ) : allEvents.data?.map(event => (
                <div key={event.id} className="bg-card border border-card-border rounded-xl p-5 flex items-center gap-4" data-testid={`row-admin-event-${event.id}`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-sm">{event.title}</h3>
                      <StatusBadge status={event.status} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      by {event.organizerName} · {event.category} · {formatDate(event.date)} · {formatCurrency(event.ticketPrice)}
                    </div>
                  </div>
                  {event.status === "pending" && (
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-green-600 border-green-200 hover:bg-green-50 dark:hover:bg-green-900/20"
                        onClick={() => handleApprove(event.id, "approved")}
                        disabled={approveEvent.isPending}
                        data-testid={`button-approve-event-${event.id}`}
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={() => handleApprove(event.id, "rejected")}
                        disabled={approveEvent.isPending}
                        data-testid={`button-reject-event-${event.id}`}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {!allEvents.isLoading && (!allEvents.data || allEvents.data.length === 0) && (
                <div className="text-center py-12 text-muted-foreground">No events yet</div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="users">
            <div className="bg-card border border-card-border rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Name</th>
                    <th className="text-left px-5 py-3 font-medium">Email</th>
                    <th className="text-left px-5 py-3 font-medium">Role</th>
                    <th className="text-left px-5 py-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers.isLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="border-b border-border animate-pulse">
                        <td className="px-5 py-3"><div className="h-4 bg-muted rounded w-28" /></td>
                        <td className="px-5 py-3"><div className="h-4 bg-muted rounded w-40" /></td>
                        <td className="px-5 py-3"><div className="h-4 bg-muted rounded w-16" /></td>
                        <td className="px-5 py-3"><div className="h-4 bg-muted rounded w-20" /></td>
                      </tr>
                    ))
                  ) : allUsers.data?.map(u => (
                    <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/30" data-testid={`row-user-${u.id}`}>
                      <td className="px-5 py-3 font-medium">{u.name}</td>
                      <td className="px-5 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-5 py-3">
                        <Badge variant="secondary" className="capitalize">{u.role}</Badge>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Monthly bookings chart */}
              {analytics.data?.monthlyBookings && analytics.data.monthlyBookings.length > 0 && (
                <div className="bg-card border border-card-border rounded-xl p-6">
                  <h3 className="font-semibold mb-4">Monthly bookings</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={analytics.data.monthlyBookings}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Bookings" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Categories pie chart */}
              {analytics.data?.eventsByCategory && analytics.data.eventsByCategory.length > 0 && (
                <div className="bg-card border border-card-border rounded-xl p-6">
                  <h3 className="font-semibold mb-4">Events by category</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={analytics.data.eventsByCategory}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {analytics.data.eventsByCategory.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Recent activity */}
              {analytics.data?.recentActivity && analytics.data.recentActivity.length > 0 && (
                <div className="bg-card border border-card-border rounded-xl p-6 lg:col-span-2">
                  <h3 className="font-semibold mb-4">Recent activity</h3>
                  <div className="space-y-3">
                    {analytics.data.recentActivity.map((a, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        <span className="flex-1">{a.description}</span>
                        <span className="text-muted-foreground text-xs">{formatDate(a.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
