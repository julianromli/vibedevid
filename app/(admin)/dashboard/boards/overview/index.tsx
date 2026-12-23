import { useNavigate } from "@tanstack/react-router";
import {
  Calendar,
  Eye,
  Folder,
  Heart,
  MessageCircle,
  Newspaper,
  Users,
} from "lucide-react";
import { Line, LineChart, XAxis, YAxis } from "recharts";
import type { DashboardBoardData } from "@/app/(admin)/dashboard/dashboard-data";
import {
  DASHBOARD_DAY_RANGES,
  toDayRange,
} from "@/app/(admin)/dashboard/dashboard-search";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ChartConfig } from "@/components/ui/chart";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TrendingItem } from "@/lib/actions/analytics";

type OverviewData = Extract<DashboardBoardData, { kind: "overview" }>;

export default function Overview({ data }: { data: OverviewData }) {
  const navigate = useNavigate();
  const { days, stats } = data;
  const timeSeries = data.timeSeries.map((point) => ({
    ...point,
    date: formatDate(point.date),
  }));

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          newToday={stats?.new_users_today || 0}
          title="Total Users"
          value={stats?.total_users || 0}
        />
        <StatCard
          icon={Folder}
          newToday={stats?.new_projects_today || 0}
          title="Total Projects"
          value={stats?.total_projects || 0}
        />
        <StatCard
          icon={Newspaper}
          newToday={stats?.new_posts_today || 0}
          title="Total Posts"
          value={stats?.total_posts || 0}
        />
        <StatCard
          icon={MessageCircle}
          title="Total Comments"
          value={stats?.total_comments || 0}
        />
      </div>

      {/* Engagement Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={Heart}
          title="Total Likes"
          value={stats?.total_likes || 0}
          variant="secondary"
        />
        <StatCard
          icon={Eye}
          title="Total Views"
          value={stats?.total_views || 0}
          variant="secondary"
        />
        <Card className="flex flex-col justify-center">
          <CardHeader className="pb-2">
            <CardDescription>Date Range</CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              onValueChange={(value) =>
                navigate({
                  to: "/dashboard",
                  search: (prev) => ({ ...prev, days: toDayRange(value) }),
                })
              }
              value={days.toString()}
            >
              <SelectTrigger className="w-[180px]">
                <Calendar className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                {DASHBOARD_DAY_RANGES.map((range) => (
                  <SelectItem key={range} value={range.toString()}>
                    Last {range} days
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      {/* Time Series Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Trends</CardTitle>
          <CardDescription>
            Views, likes, and comments over the last {days} days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer className="h-[300px] w-full" config={chartConfig}>
            <LineChart data={timeSeries}>
              <XAxis
                axisLine={false}
                dataKey="date"
                minTickGap={32}
                tickLine={false}
                tickMargin={8}
              />
              <YAxis axisLine={false} tickLine={false} tickMargin={8} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey="views"
                dot={false}
                stroke="var(--color-views)"
                strokeWidth={2}
                type="monotone"
              />
              <Line
                dataKey="likes"
                dot={false}
                stroke="var(--color-likes)"
                strokeWidth={2}
                type="monotone"
              />
              <Line
                dataKey="comments"
                dot={false}
                stroke="var(--color-comments)"
                strokeWidth={2}
                type="monotone"
              />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Top Content */}
      <div className="grid gap-6 lg:grid-cols-2">
        <TopItemsCard
          description="Most viewed projects"
          items={data.topProjects}
          title="Top Projects"
        />
        <TopItemsCard
          description="Most viewed blog posts"
          items={data.topPosts}
          title="Top Blog Posts"
        />
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ElementType;
  newToday?: number;
  title: string;
  value: number;
  variant?: "default" | "secondary";
}

function StatCard({
  title,
  value,
  newToday,
  icon: Icon,
  variant = "default",
}: StatCardProps) {
  return (
    <Card className={variant === "secondary" ? "bg-muted/50" : undefined}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="text-muted-foreground h-4 w-4" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
        {newToday !== undefined && newToday > 0 && (
          <p className="text-muted-foreground text-xs">+{newToday} today</p>
        )}
      </CardContent>
    </Card>
  );
}

interface TopItemsCardProps {
  description: string;
  items: TrendingItem[];
  title: string;
}

function TopItemsCard({ title, description, items }: TopItemsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <TopItemsContent items={items} />
      </CardContent>
    </Card>
  );
}

function TopItemsContent({ items }: Pick<TopItemsCardProps, "items">) {
  if (items.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center">No items yet</p>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead className="text-right">Views</TableHead>
          <TableHead className="text-right">Likes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>
              <div className="font-medium">{item.title}</div>
              <div className="text-muted-foreground text-sm">
                by {item.author}
              </div>
            </TableCell>
            <TableCell className="text-right">
              {item.views.toLocaleString()}
            </TableCell>
            <TableCell className="text-right">
              {item.likes.toLocaleString()}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const chartConfig = {
  views: {
    label: "Views",
    color: "var(--chart-1)",
  },
  likes: {
    label: "Likes",
    color: "var(--chart-2)",
  },
  comments: {
    label: "Comments",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

/** "2026-12-03" → "Dec 3". UTC, so server and client render the same day. */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
