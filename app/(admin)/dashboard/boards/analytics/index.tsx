import { Link, useNavigate } from "@tanstack/react-router";
import {
  CalendarDays,
  Folder,
  MessageCircle,
  Newspaper,
  Shield,
  Star,
  Users,
} from "lucide-react";
import type { ElementType, ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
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
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";

type AnalyticsData = Extract<DashboardBoardData, { kind: "analytics" }>;

const contentGrowthConfig = {
  users: { label: "New users", color: "var(--chart-1)" },
  projects: { label: "New projects", color: "var(--chart-2)" },
  posts: { label: "New posts", color: "var(--chart-3)" },
} satisfies ChartConfig;

const engagementConfig = {
  views: { label: "Views", color: "var(--chart-1)" },
  likes: { label: "Likes", color: "var(--chart-2)" },
  comments: { label: "Comments", color: "var(--chart-3)" },
} satisfies ChartConfig;

const categoryChartConfig = {
  count: { label: "Projects", color: "var(--chart-1)" },
} satisfies ChartConfig;

const roleChartConfig = {
  count: { label: "Users", color: "var(--chart-2)" },
} satisfies ChartConfig;

const statusChartConfig = {
  count: { label: "Posts", color: "var(--chart-3)" },
} satisfies ChartConfig;

export default function Analytics({ data }: { data: AnalyticsData }) {
  const navigate = useNavigate();
  const { days, error, periodStats, categories, roles, postStatuses, health } =
    data;
  const contentGrowth = data.contentGrowth.map((point) => ({
    ...point,
    date: formatChartDate(point.date),
  }));
  const engagement = data.engagement.map((point) => ({
    ...point,
    date: formatChartDate(point.date),
  }));

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <p className="text-destructive text-lg font-medium">
            Error loading analytics
          </p>
          <p className="text-muted-foreground text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Platform analytics</h2>
          <p className="text-muted-foreground text-sm">
            Growth, engagement, and community breakdown from live data.
          </p>
        </div>
        <Select
          onValueChange={(value) =>
            navigate({
              to: "/dashboard",
              search: (prev) => ({ ...prev, days: toDayRange(value) }),
            })
          }
          value={days.toString()}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            {DASHBOARD_DAY_RANGES.map((range) => (
              <SelectItem key={range} value={range.toString()}>
                Last {range} days
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <PeriodStatCard
          icon={Users}
          title="New signups"
          value={periodStats.new_users}
        />
        <PeriodStatCard
          icon={Folder}
          title="New projects"
          value={periodStats.new_projects}
        />
        <PeriodStatCard
          icon={Newspaper}
          title="New blog posts"
          value={periodStats.new_posts}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          description={`New users, projects, and posts in the last ${days} days`}
          title="Content growth"
        >
          <ChartContainer
            className="h-[280px] w-full"
            config={contentGrowthConfig}
          >
            <LineChart data={contentGrowth}>
              <CartesianGrid vertical={false} />
              <XAxis
                axisLine={false}
                dataKey="date"
                minTickGap={24}
                tickLine={false}
                tickMargin={8}
              />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey="users"
                dot={false}
                stroke="var(--color-users)"
                strokeWidth={2}
                type="monotone"
              />
              <Line
                dataKey="projects"
                dot={false}
                stroke="var(--color-projects)"
                strokeWidth={2}
                type="monotone"
              />
              <Line
                dataKey="posts"
                dot={false}
                stroke="var(--color-posts)"
                strokeWidth={2}
                type="monotone"
              />
            </LineChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard
          description={`Views, likes, and comments in the last ${days} days`}
          title="Engagement activity"
        >
          <ChartContainer
            className="h-[280px] w-full"
            config={engagementConfig}
          >
            <LineChart data={engagement}>
              <CartesianGrid vertical={false} />
              <XAxis
                axisLine={false}
                dataKey="date"
                minTickGap={24}
                tickLine={false}
                tickMargin={8}
              />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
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
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          description="Distribution of submitted projects"
          title="Projects by category"
        >
          <ChartContainer
            className="h-[240px] w-full"
            config={categoryChartConfig}
          >
            <BarChart
              data={categories}
              layout="vertical"
              margin={{ left: 8, right: 8 }}
            >
              <CartesianGrid horizontal={false} />
              <XAxis allowDecimals={false} type="number" />
              <YAxis
                axisLine={false}
                dataKey="category"
                tickLine={false}
                type="category"
                width={100}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={4} />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard
          description="Admin, moderator, and member accounts"
          title="Users by role"
        >
          <ChartContainer className="h-[240px] w-full" config={roleChartConfig}>
            <BarChart data={roles}>
              <CartesianGrid vertical={false} />
              <XAxis axisLine={false} dataKey="label" tickLine={false} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={4} />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard
          description="Draft, published, and archived posts"
          title="Blog posts by status"
        >
          <ChartContainer
            className="h-[240px] w-full"
            config={statusChartConfig}
          >
            <BarChart data={postStatuses}>
              <CartesianGrid vertical={false} />
              <XAxis axisLine={false} dataKey="label" tickLine={false} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={4} />
            </BarChart>
          </ChartContainer>
        </ChartCard>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-medium">Community health</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <HealthCard
            highlight={!!health && health.pending_events > 0}
            icon={CalendarDays}
            tab="events-approval"
            title="Pending events"
            value={health?.pending_events}
          />
          <HealthCard
            highlight={!!health && health.pending_reports > 0}
            icon={MessageCircle}
            tab="comments"
            title="Pending reports"
            value={health?.pending_reports}
          />
          <HealthCard
            icon={Shield}
            tab="users"
            title="Suspended users"
            value={health?.suspended_users}
          />
          <HealthCard
            icon={Star}
            tab="projects"
            title="Featured projects"
            value={health?.featured_projects}
          />
          <HealthCard
            icon={Star}
            tab="blog"
            title="Featured posts"
            value={health?.featured_posts}
          />
          <HealthCard
            icon={CalendarDays}
            tab="events-approval"
            title="Live events"
            value={health?.approved_events}
          />
        </div>
      </div>
    </div>
  );
}

/** "2026-12-03" → "Dec 3". UTC, so server and client render the same day. */
function formatChartDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function PeriodStatCard({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: number;
  icon: ElementType;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="text-muted-foreground h-4 w-4" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function HealthCard({
  title,
  value,
  icon: Icon,
  tab,
  highlight = false,
}: {
  title: string;
  value?: number;
  icon: ElementType;
  tab: DashboardTabValue;
  highlight?: boolean;
}) {
  return (
    <Link search={{ tab }} to="/dashboard">
      <Card
        className={
          highlight
            ? "border-amber-500/50 bg-amber-500/5 transition-colors hover:bg-amber-500/10"
            : "hover:bg-muted/50 transition-colors"
        }
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <Icon className="text-muted-foreground h-4 w-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {(value ?? 0).toLocaleString()}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
