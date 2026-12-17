"use client";

import {
  IconCalendarEvent,
  IconFolder,
  IconMessageCircle,
  IconNews,
  IconShield,
  IconStar,
  IconUsers,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import type { ElementType, ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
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
import { Skeleton } from "@/components/ui/skeleton";
import type {
  CategoryCount,
  CommunityHealthCounts,
  ContentGrowthPoint,
  RoleCount,
  StatusCount,
} from "@/lib/actions/analytics";
import {
  getAnalyticsTimeSeriesFn,
  getCommunityHealthCountsFn,
  getContentGrowthTimeSeriesFn,
  getPeriodSignupStatsFn,
  getPostsByStatusFn,
  getProjectsByCategoryFn,
  getUsersByRoleFn,
} from "@/lib/actions/analytics.functions";
import type { DashboardTabValue } from "@/lib/admin/dashboard-tabs";

interface EngagementPoint {
  comments: number;
  date: string;
  likes: number;
  views: number;
}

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

/** Fetches every analytics series and throws on the first failed result. */
async function loadAnalyticsResults(days: number) {
  const [
    periodResult,
    growthResult,
    engagementResult,
    categoryResult,
    roleResult,
    statusResult,
    healthResult,
  ] = await Promise.all([
    getPeriodSignupStatsFn({ data: { days } }),
    getContentGrowthTimeSeriesFn({ data: { days } }),
    getAnalyticsTimeSeriesFn({ data: { days } }),
    getProjectsByCategoryFn({ data: { limit: 8 } }),
    getUsersByRoleFn(),
    getPostsByStatusFn(),
    getCommunityHealthCountsFn(),
  ]);

  if (!periodResult.success) {
    throw new Error(periodResult.error);
  }
  if (!growthResult.success) {
    throw new Error(growthResult.error);
  }
  if (!engagementResult.success) {
    throw new Error(engagementResult.error);
  }
  if (!categoryResult.success) {
    throw new Error(categoryResult.error);
  }
  if (!roleResult.success) {
    throw new Error(roleResult.error);
  }
  if (!statusResult.success) {
    throw new Error(statusResult.error);
  }
  if (!healthResult.success) {
    throw new Error(healthResult.error);
  }

  return {
    periodResult,
    growthResult,
    engagementResult,
    categoryResult,
    roleResult,
    statusResult,
    healthResult,
  };
}

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [periodStats, setPeriodStats] = useState({
    new_users: 0,
    new_projects: 0,
    new_posts: 0,
  });
  const [contentGrowth, setContentGrowth] = useState<ContentGrowthPoint[]>([]);
  const [engagement, setEngagement] = useState<EngagementPoint[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [roles, setRoles] = useState<RoleCount[]>([]);
  const [postStatuses, setPostStatuses] = useState<StatusCount[]>([]);
  const [health, setHealth] = useState<CommunityHealthCounts | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);

      try {
        const {
          periodResult,
          growthResult,
          engagementResult,
          categoryResult,
          roleResult,
          statusResult,
          healthResult,
        } = await loadAnalyticsResults(days);

        setPeriodStats({
          new_users: periodResult.new_users || 0,
          new_projects: periodResult.new_projects || 0,
          new_posts: periodResult.new_posts || 0,
        });
        setContentGrowth(
          (growthResult.data || []).map((point) => ({
            ...point,
            date: formatChartDate(point.date),
          }))
        );

        if (engagementResult.data) {
          setEngagement(
            engagementResult.data.dates.map((date, i) => ({
              date: formatChartDate(date),
              views: engagementResult.data?.views[i] || 0,
              likes: engagementResult.data?.likes[i] || 0,
              comments: engagementResult.data?.comments[i] || 0,
            }))
          );
        }

        setCategories(categoryResult.categories || []);
        setRoles(roleResult.roles || []);
        setPostStatuses(statusResult.statuses || []);
        setHealth(healthResult.counts || null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load analytics"
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [days]);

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
          onValueChange={(value) => setDays(Number(value))}
          value={days.toString()}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <PeriodStatCard
          icon={IconUsers}
          loading={loading}
          title="New signups"
          value={periodStats.new_users}
        />
        <PeriodStatCard
          icon={IconFolder}
          loading={loading}
          title="New projects"
          value={periodStats.new_projects}
        />
        <PeriodStatCard
          icon={IconNews}
          loading={loading}
          title="New blog posts"
          value={periodStats.new_posts}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          description={`New users, projects, and posts in the last ${days} days`}
          loading={loading}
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
          loading={loading}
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
          loading={loading}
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
          loading={loading}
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
          loading={loading}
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
            icon={IconCalendarEvent}
            loading={loading}
            tab="events-approval"
            title="Pending events"
            value={health?.pending_events}
          />
          <HealthCard
            highlight={!!health && health.pending_reports > 0}
            icon={IconMessageCircle}
            loading={loading}
            tab="comments"
            title="Pending reports"
            value={health?.pending_reports}
          />
          <HealthCard
            icon={IconShield}
            loading={loading}
            tab="users"
            title="Suspended users"
            value={health?.suspended_users}
          />
          <HealthCard
            icon={IconStar}
            loading={loading}
            tab="projects"
            title="Featured projects"
            value={health?.featured_projects}
          />
          <HealthCard
            icon={IconStar}
            loading={loading}
            tab="blog"
            title="Featured posts"
            value={health?.featured_posts}
          />
          <HealthCard
            icon={IconCalendarEvent}
            loading={loading}
            tab="events-approval"
            title="Live events"
            value={health?.approved_events}
          />
        </div>
      </div>
    </div>
  );
}

function formatChartDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function PeriodStatCard({
  title,
  value,
  icon: Icon,
  loading,
}: {
  title: string;
  value: number;
  icon: ElementType;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="text-muted-foreground h-4 w-4" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className="text-2xl font-bold">{value.toLocaleString()}</div>
        )}
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  description,
  loading,
  children,
}: {
  title: string;
  description: string;
  loading: boolean;
  children: ReactNode;
}) {
  const content = loading ? (
    <Skeleton className="h-[280px] w-full" />
  ) : (
    children
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
}

function HealthCard({
  title,
  value,
  icon: Icon,
  tab,
  loading,
  highlight = false,
}: {
  title: string;
  value?: number;
  icon: ElementType;
  tab: DashboardTabValue;
  loading: boolean;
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
          {loading ? (
            <Skeleton className="h-8 w-12" />
          ) : (
            <div className="text-2xl font-bold">
              {(value ?? 0).toLocaleString()}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
