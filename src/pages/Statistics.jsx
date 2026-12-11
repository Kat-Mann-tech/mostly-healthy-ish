import { useEffect, useState } from "react";

import {
  Scale,
  CalendarDays,
  TrendingUp,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

import StatCard from "../components/StatCard";

import { getToday, getWeekStart, addDays } from "../utils/dates";

import { formatWeight } from "../utils/measurements";

import {
  calculateAverage,
  getStatisticsRange,
  moveStatisticsPeriod,
  getWeeklyWeightAverages,
  formatWeightChange,
  formatWeightAxis,
  formatShortDate,
} from "../utils/statistics";

import styles from "./Statistics.module.css";

const periods = [
  { key: "month", label: "Month" },
  { key: "threeMonths", label: "3 months" },
  { key: "year", label: "Year" },
  { key: "all", label: "All time" },
];

function Statistics() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [logs, setLogs] = useState([]);

  const [period, setPeriod] = useState("threeMonths");

  const [anchorDate, setAnchorDate] = useState(getToday);

  const [chartMode, setChartMode] = useState("weekly");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const today = getToday();

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    async function loadStatistics() {
      setLoading(true);
      setError("");

      try {
        const profileResult = await supabase
          .from("profiles")
          .select("weight_unit, distance_unit")
          .eq("id", user.id)
          .single();

        if (profileResult.error) {
          throw profileResult.error;
        }

        // Fetch historical logs in batches.

        const allLogs = [];
        const pageSize = 500;

        let from = 0;

        while (true) {
          const { data, error } = await supabase
            .from("daily_logs")
            .select("*")
            .eq("user_id", user.id)
            .lte("log_date", today)
            .order("log_date", {
              ascending: true,
            })
            .range(from, from + pageSize - 1);

          if (error) throw error;

          allLogs.push(...(data || []));

          if (!data || data.length < pageSize) {
            break;
          }

          from += pageSize;
        }

        if (active) {
          setProfile(profileResult.data);
          setLogs(allLogs);
        }
      } catch (error) {
        if (active) {
          setError(error.message || "Unable to load your statistics.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStatistics();

    return () => {
      active = false;
    };
  }, [user?.id, today]);

  function changePeriod(nextPeriod) {
    setPeriod(nextPeriod);
    setAnchorDate(getToday());
  }

  function navigatePeriod(direction) {
    const nextDate = moveStatisticsPeriod(period, anchorDate, direction);

    const nextRange = getStatisticsRange(period, nextDate);

    if (direction > 0 && nextRange.start && nextRange.start > today) {
      return;
    }

    setAnchorDate(nextDate > today ? today : nextDate);
  }

  if (loading) {
    return (
      <section className={styles.statistics}>
        <p role="status">Loading your statistics...</p>
      </section>
    );
  }

  if (error || !profile) {
    return (
      <section className={styles.statistics}>
        <div className={styles.error} role="alert">
          {error || "Unable to load statistics."}
        </div>
      </section>
    );
  }

  const unit = profile.weight_unit || "st";

  const range = getStatisticsRange(period, anchorDate);

  const filteredLogs = logs.filter(
    (log) =>
      (!range.start || log.log_date >= range.start) &&
      log.log_date <= range.end,
  );

  // All recorded weights, regardless of
  // whether the diary day is complete.

  const allWeights = logs.filter((log) => log.weight_kg != null);

  const latestWeight = allWeights[allWeights.length - 1];

  // Only finished calendar weeks contribute
  // to weekly weight averages.

  const thisWeekStart = getWeekStart(today);

  const lastWeekStart = addDays(thisWeekStart, -7);

  const previousWeekStart = addDays(thisWeekStart, -14);

  const completedWeekWeights = allWeights.filter(
    (log) => log.log_date < thisWeekStart,
  );

  const allWeeklyAverages = getWeeklyWeightAverages(completedWeekWeights);

  // Last week's recorded weights.

  const lastWeekWeights = completedWeekWeights.filter(
    (log) => log.log_date >= lastWeekStart && log.log_date < thisWeekStart,
  );

  // The week before last.

  const previousWeekWeights = completedWeekWeights.filter(
    (log) => log.log_date >= previousWeekStart && log.log_date < lastWeekStart,
  );

  const lastWeekAverage = calculateAverage(
    lastWeekWeights.map((log) => log.weight_kg),
  );

  const previousWeekAverage = calculateAverage(
    previousWeekWeights.map((log) => log.weight_kg),
  );

  // Compare the last two finished weeks.

  const weeklyChange =
    lastWeekAverage != null && previousWeekAverage != null
      ? lastWeekAverage - previousWeekAverage
      : null;

  // Overall change uses the first and latest
  // finished weekly averages.

  const overallChange =
    allWeeklyAverages.length > 1
      ? allWeeklyAverages[allWeeklyAverages.length - 1].weight -
        allWeeklyAverages[0].weight
      : null;

  // Weight data within the selected period.

  const selectedWeights = filteredLogs.filter((log) => log.weight_kg != null);

  // Use full Monday-Sunday averages.
  // Include finished weeks that overlap
  // the selected date range.

  const weeklyAverages = allWeeklyAverages.filter(
    (week) =>
      (!range.start || addDays(week.date, 6) >= range.start) &&
      week.date <= range.end,
  );

  // Daily weigh-ins remain available,
  // including the current week.

  const dailyChartData = selectedWeights.map((log) => ({
    date: log.log_date,
    weight: Number(log.weight_kg),
    count: 1,
  }));

  const chartData = chartMode === "weekly" ? weeklyAverages : dailyChartData;

  // For the weekly view, use the recorded
  // weigh-ins from the displayed full weeks.

  const displayedWeekDates = new Set(weeklyAverages.map((week) => week.date));

  const periodWeights =
    chartMode === "weekly"
      ? completedWeekWeights.filter((log) =>
          displayedWeekDates.has(getWeekStart(log.log_date)),
        )
      : selectedWeights;

  const periodAverage = calculateAverage(
    periodWeights.map((log) => log.weight_kg),
  );

  // Weekly mode compares finished averages.
  // Daily mode compares recorded weigh-ins.

  const periodChange =
    chartData.length > 1
      ? chartData[chartData.length - 1].weight - chartData[0].weight
      : null;

  const currentRange = getStatisticsRange(period, today);

  const isCurrentPeriod =
    period === "all" || range.start === currentRange.start;

  const rangeLabel =
    period === "all"
      ? "Since tracking began"
      : `${formatShortDate(range.start)} ${range.start.slice(
          0,
          4,
        )} – ${formatShortDate(range.end)} ${range.end.slice(0, 4)}`;

  return (
    <section className={styles.statistics}>
      {/* Page heading */}

      <header className={styles.pageHeader}>
        <h1>My statistics</h1>
        <p>You're doing amazing sweetie!</p>
      </header>

      {/* Date filters */}

      <div className={styles.filterCard}>
        <div className={styles.periodFilters}>
          {periods.map((item) => (
            <button
              type="button"
              key={item.key}
              aria-pressed={period === item.key}
              className={
                period === item.key ? styles.activeFilter : styles.filterButton
              }
              onClick={() => changePeriod(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className={styles.dateNavigation}>
          <button
            type="button"
            aria-label="Previous period"
            className={styles.dateArrow}
            disabled={period === "all"}
            onClick={() => navigatePeriod(-1)}
          >
            <ChevronLeft size={22} />
          </button>

          <div className={styles.dateLabel}>
            <CalendarDays size={17} />
            <span>{rangeLabel}</span>
          </div>

          <button
            type="button"
            aria-label="Next period"
            className={styles.dateArrow}
            disabled={isCurrentPeriod}
            onClick={() => navigatePeriod(1)}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </div>

      {/* Current weight overview */}

      <div className={styles.sectionHeading}>
        <h2>Weight overview</h2>
        <p>Your latest recorded progress.</p>
      </div>

      <div className={styles.statsGrid}>
        <StatCard
          title="Latest weight"
          value={formatWeight(latestWeight?.weight_kg, unit)}
          description={
            latestWeight
              ? `Recorded ${formatShortDate(latestWeight.log_date)}`
              : "No weigh-ins yet"
          }
          icon={Scale}
          variant="blush"
        />

        <StatCard
          title="Last week's average"
          value={formatWeight(lastWeekAverage, unit)}
          description={`${lastWeekWeights.length} weigh-ins`}
          icon={CalendarDays}
          variant="matcha"
        />

        <StatCard
          title="Weekly change"
          value={formatWeightChange(weeklyChange, unit)}
          description="Last two finished weeks"
          icon={TrendingUp}
          variant="white"
        />

        <StatCard
          title="Overall change"
          value={formatWeightChange(overallChange, unit)}
          description="Since your first weekly average"
          icon={ChartNoAxesCombined}
          variant="forest"
        />
      </div>

      {/* Weight chart */}

      <article className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <h2>Weight trend</h2>
          <p>Look at the bigger picture.</p>
        </div>
        <div className={styles.chartFilters}>
          <button
            type="button"
            aria-pressed={chartMode === "weekly"}
            className={
              chartMode === "weekly" ? styles.activeFilter : styles.filterButton
            }
            onClick={() => setChartMode("weekly")}
          >
            Weekly averages
          </button>

          <button
            type="button"
            aria-pressed={chartMode === "daily"}
            className={
              chartMode === "daily" ? styles.activeFilter : styles.filterButton
            }
            onClick={() => setChartMode("daily")}
          >
            Daily weight
          </button>
        </div>
        <div className={styles.periodSummary}>
          <div>
            <span>Period average</span>
            <strong>{formatWeight(periodAverage, unit)}</strong>
          </div>

          <div>
            <span>Period change</span>
            <strong>{formatWeightChange(periodChange, unit)}</strong>
          </div>

          <div>
            <span>Weigh-ins</span>
            <strong>{periodWeights.length}</strong>
          </div>
        </div>
        {chartData.length === 0 ? (
          <div className={styles.emptyState}>
            <Scale size={30} />

            <h3>
              {chartMode === "weekly"
                ? "No finished weekly averages"
                : "No weight data yet"}
            </h3>

            <p>
              {chartMode === "weekly"
                ? "Your weekly averages appear once the week has ended."
                : "Record your weight in your diary to see your trends."}
            </p>
          </div>
        ) : (
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{
                  top: 15,
                  right: 15,
                  left: 0,
                  bottom: 10,
                }}
              >
                <defs>
                  <linearGradient
                    id="weightGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#C7D49A" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#C7D49A" stopOpacity={0.05} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E5E7DC"
                />

                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={25}
                  tick={{
                    fill: "#697762",
                    fontSize: 11,
                  }}
                />

                <YAxis
                  domain={[(min) => Math.max(0, min - 0.5), (max) => max + 0.5]}
                  tick={({ y, payload }) => {
                    const label = formatWeightAxis(payload.value, unit);

                    const parts = label.match(/^(\d+)\s*st\s*([\d.]+)\s*lb$/);

                    return (
                      <text
                        x={2}
                        y={y}
                        textAnchor="start"
                        fill="#697762"
                        fontSize={11}
                      >
                        {unit === "st" && parts ? (
                          <>
                            <tspan x={2} dy="-0.2em">
                              {parts[1]}st
                            </tspan>
                            <tspan x={2} dy="1.2em">
                              {parts[2]}lb
                            </tspan>
                          </>
                        ) : (
                          <tspan dy="0.32em">{label}</tspan>
                        )}
                      </text>
                    );
                  }}
                  width={unit === "st" ? 42 : 58}
                  tickMargin={0}
                  axisLine={false}
                  tickLine={false}
                  tickCount={5}
                />

                <Tooltip
                  labelFormatter={(date) =>
                    chartMode === "weekly"
                      ? `Week beginning ${formatShortDate(date)}`
                      : formatShortDate(date)
                  }
                  formatter={(value) => [
                    formatWeight(value, unit),
                    chartMode === "weekly" ? "Average weight" : "Weight",
                  ]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E5E7DC",
                  }}
                />

                <Area
                  type="linear"
                  dataKey="weight"
                  stroke="#40543A"
                  strokeWidth={2.5}
                  fill="url(#weightGradient)"
                  dot={{
                    r: 4,
                    fill: "#40543A",
                    stroke: "#FFFFFF",
                    strokeWidth: 1.5,
                  }}
                  activeDot={{ r: 6 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className={styles.chartNote}>
          {chartMode === "weekly"
            ? "Weekly averages update every Monday, using recorded weigh-ins from the previous week."
            : "Only recorded daily weigh-ins are shown."}
        </p>
      </article>

      {/* Weekly weight table */}

      <article className={styles.tableCard}>
        <h2>Weekly weight averages</h2>

        {weeklyAverages.length === 0 ? (
          <p className={styles.chartNote}>
            No finished weekly averages are available for this period. New
            weekly averages become available every Monday.
          </p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.weightTable}>
              <thead>
                <tr>
                  <th>Week beginning</th>
                  <th>Average</th>
                  <th>Weigh-ins</th>
                  <th>Change</th>
                </tr>
              </thead>

              <tbody>
                {[...weeklyAverages].reverse().map((week) => {
                  const previousWeekDate = addDays(week.date, -7);

                  const previousWeek = allWeeklyAverages.find(
                    (item) => item.date === previousWeekDate,
                  );

                  const change = previousWeek
                    ? week.weight - previousWeek.weight
                    : null;

                  return (
                    <tr key={week.date}>
                      <td>
                        {formatShortDate(week.date)} {week.date.slice(0, 4)}
                      </td>

                      <td>
                        <strong>{formatWeight(week.weight, unit)}</strong>
                      </td>

                      <td>{week.count}</td>

                      <td>{formatWeightChange(change, unit)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className={styles.chartNote}>
          Only finished weeks with recorded weights are shown. Changes are
          compared with the previous calendar week.
        </p>
      </article>
    </section>
  );
}

export default Statistics;
