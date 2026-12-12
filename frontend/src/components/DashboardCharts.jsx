import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "../context/ThemeContext";
import {
  buildCategorySplit,
  buildPrioritySplit,
  buildVolumeSeries,
} from "../utils/formatters";

export default function DashboardCharts({ emails = [], tickets = [] }) {
  const { isDark } = useTheme();
  const volumeData = buildVolumeSeries(emails, tickets);
  const categoryData = buildCategorySplit(emails);
  const priorityData = buildPrioritySplit(emails);

  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "#1e293b" : "#e2e8f0";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    borderRadius: "0.75rem",
    color: isDark ? "#f8fafc" : "#0f172a",
    fontSize: "12px",
  };

  return (
    <section
      aria-label="Triage Analytics Charts"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Volume Over Time
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            7-day incoming email flow vs. resolved tickets
          </p>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={volumeData}
              margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
            >
              <defs>
                <linearGradient id="emailGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="day" stroke={axisColor} fontSize={12} tickLine={false} />
              <YAxis
                stroke={axisColor}
                fontSize={12}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="emails"
                name="Incoming Emails"
                stroke="#0d9488"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#emailGrad)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#6366f1"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#resolvedGrad)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Category Split
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Emails classified by AI triage category
          </p>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                horizontal={false}
              />
              <XAxis
                type="number"
                stroke={axisColor}
                fontSize={12}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                stroke={axisColor}
                fontSize={11}
                width={82}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar
                dataKey="count"
                name="Emails"
                fill="#0d9488"
                radius={[0, 6, 6, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Priority Split
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribution by urgency tier
          </p>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={priorityData}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={3}
                isAnimationActive={false}
              >
                {priorityData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
