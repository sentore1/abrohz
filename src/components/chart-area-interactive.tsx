"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, BarChart, Bar, PieChart, Pie, Cell } from "recharts"
import { BarChart3Icon, LineChartIcon, PieChartIcon } from "lucide-react"

import { useIsMobile } from "@/hooks/use-mobile"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
const chartData = [
  { date: "2024-04-01", analyses: 12, variants: 8450 },
  { date: "2024-04-02", analyses: 8, variants: 6720 },
  { date: "2024-04-03", analyses: 15, variants: 12600 },
  { date: "2024-04-04", analyses: 22, variants: 18480 },
  { date: "2024-04-05", analyses: 28, variants: 23520 },
  { date: "2024-04-06", analyses: 35, variants: 29400 },
  { date: "2024-04-07", analyses: 18, variants: 15120 },
  { date: "2024-04-08", analyses: 42, variants: 35280 },
  { date: "2024-04-09", analyses: 6, variants: 5040 },
  { date: "2024-04-10", analyses: 25, variants: 21000 },
  { date: "2024-04-11", analyses: 19, variants: 15960 },
  { date: "2024-04-12", analyses: 17, variants: 14280 },
  { date: "2024-04-13", analyses: 21, variants: 17640 },
  { date: "2024-04-14", analyses: 8, variants: 6720 },
  { date: "2024-04-15", analyses: 7, variants: 5880 },
  { date: "2024-04-16", analyses: 8, variants: 6720 },
  { date: "2024-04-17", analyses: 26, variants: 21840 },
  { date: "2024-04-18", analyses: 22, variants: 18480 },
  { date: "2024-04-19", analyses: 14, variants: 11760 },
  { date: "2024-04-20", analyses: 5, variants: 4200 },
  { date: "2024-04-21", analyses: 8, variants: 6720 },
  { date: "2024-04-22", analyses: 13, variants: 10920 },
  { date: "2024-04-23", analyses: 8, variants: 6720 },
  { date: "2024-04-24", analyses: 23, variants: 19320 },
  { date: "2024-04-25", analyses: 12, variants: 10080 },
  { date: "2024-04-26", analyses: 4, variants: 3360 },
  { date: "2024-04-27", analyses: 22, variants: 18480 },
  { date: "2024-04-28", analyses: 7, variants: 5880 },
  { date: "2024-04-29", analyses: 18, variants: 15120 },
  { date: "2024-04-30", analyses: 27, variants: 22680 },
  { date: "2024-05-01", analyses: 9, variants: 7560 },
  { date: "2024-05-02", analyses: 17, variants: 14280 },
  { date: "2024-05-03", analyses: 14, variants: 11760 },
  { date: "2024-05-04", analyses: 22, variants: 18480 },
  { date: "2024-05-05", analyses: 28, variants: 23520 },
  { date: "2024-05-06", analyses: 29, variants: 24360 },
  { date: "2024-05-07", analyses: 22, variants: 18480 },
  { date: "2024-05-08", analyses: 8, variants: 6720 },
  { date: "2024-05-09", analyses: 13, variants: 10920 },
  { date: "2024-05-10", analyses: 17, variants: 14280 },
  { date: "2024-05-11", analyses: 19, variants: 15960 },
  { date: "2024-05-12", analyses: 11, variants: 9240 },
  { date: "2024-05-13", analyses: 11, variants: 9240 },
  { date: "2024-05-14", analyses: 26, variants: 21840 },
  { date: "2024-05-15", analyses: 28, variants: 23520 },
  { date: "2024-05-16", analyses: 19, variants: 15960 },
  { date: "2024-05-17", analyses: 29, variants: 24360 },
  { date: "2024-05-18", analyses: 18, variants: 15120 },
  { date: "2024-05-19", analyses: 13, variants: 10920 },
  { date: "2024-05-20", analyses: 10, variants: 8400 },
  { date: "2024-05-21", analyses: 4, variants: 3360 },
  { date: "2024-05-22", analyses: 4, variants: 3360 },
  { date: "2024-05-23", analyses: 14, variants: 11760 },
  { date: "2024-05-24", analyses: 17, variants: 14280 },
  { date: "2024-05-25", analyses: 11, variants: 9240 },
  { date: "2024-05-26", analyses: 12, variants: 10080 },
  { date: "2024-05-27", analyses: 24, variants: 20160 },
  { date: "2024-05-28", analyses: 13, variants: 10920 },
  { date: "2024-05-29", analyses: 4, variants: 3360 },
  { date: "2024-05-30", analyses: 19, variants: 15960 },
  { date: "2024-05-31", analyses: 10, variants: 8400 },
  { date: "2024-06-01", analyses: 10, variants: 8400 },
  { date: "2024-06-02", analyses: 27, variants: 22680 },
  { date: "2024-06-03", analyses: 6, variants: 5040 },
  { date: "2024-06-04", analyses: 25, variants: 21000 },
  { date: "2024-06-05", analyses: 5, variants: 4200 },
  { date: "2024-06-06", analyses: 17, variants: 14280 },
  { date: "2024-06-07", analyses: 18, variants: 15120 },
  { date: "2024-06-08", analyses: 22, variants: 18480 },
  { date: "2024-06-09", analyses: 25, variants: 21000 },
  { date: "2024-06-10", analyses: 9, variants: 7560 },
  { date: "2024-06-11", analyses: 5, variants: 4200 },
  { date: "2024-06-12", analyses: 29, variants: 24360 },
  { date: "2024-06-13", analyses: 4, variants: 3360 },
  { date: "2024-06-14", analyses: 24, variants: 20160 },
  { date: "2024-06-15", analyses: 18, variants: 15120 },
  { date: "2024-06-16", analyses: 21, variants: 17640 },
  { date: "2024-06-17", analyses: 28, variants: 23520 },
  { date: "2024-06-18", analyses: 6, variants: 5040 },
  { date: "2024-06-19", analyses: 19, variants: 15960 },
  { date: "2024-06-20", analyses: 23, variants: 19320 },
  { date: "2024-06-21", analyses: 9, variants: 7560 },
  { date: "2024-06-22", analyses: 18, variants: 15120 },
  { date: "2024-06-23", analyses: 28, variants: 23520 },
  { date: "2024-06-24", analyses: 7, variants: 5880 },
  { date: "2024-06-25", analyses: 8, variants: 6720 },
  { date: "2024-06-26", analyses: 25, variants: 21000 },
  { date: "2024-06-27", analyses: 26, variants: 21840 },
  { date: "2024-06-28", analyses: 8, variants: 6720 },
  { date: "2024-06-29", analyses: 6, variants: 5040 },
  { date: "2024-06-30", analyses: 26, variants: 21840 },
]

const chartConfig = {
  dnaData: {
    label: "DNA Data",
  },
  analyses: {
    label: "DNA Analyses",
    color: "hsl(var(--chart-1))",
  },
  variants: {
    label: "Variants Processed",
    color: "hsl(var(--chart-2))",
  },
} satisfies ChartConfig

export function ChartAreaInteractive() {
  const isMobile = useIsMobile()
  const [loading, setLoading] = React.useState(true)
  const [timeRange, setTimeRange] = React.useState("7d")
  const [chartType, setChartType] = React.useState("area")
  const [activityData, setActivityData] = React.useState(chartData)

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  React.useEffect(() => {
    const fetchActivityData = async () => {
      setLoading(true)
      try {
        const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90
        const response = await fetch(`/api/analytics/dna-activity?days=${days}`)
        
        if (response.ok) {
          const result = await response.json()
          if (result.data && result.data.length > 0) {
            setActivityData(result.data)
          } else {
            // Use fallback data if no real data exists
            setActivityData(chartData)
          }
        } else {
          // Use fallback data on error
          setActivityData(chartData)
        }
      } catch (error) {
        console.error("Error fetching DNA activity:", error)
        // Use fallback data on error
        setActivityData(chartData)
      } finally {
        setLoading(false)
      }
    }

    fetchActivityData()
  }, [timeRange])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[250px] w-full" />
        </CardContent>
      </Card>
    )
  }

  const filteredData = activityData.filter((item) => {
    const date = new Date(item.date)
    const referenceDate = new Date()
    let daysToSubtract = 90
    if (timeRange === "30d") {
      daysToSubtract = 30
    } else if (timeRange === "7d") {
      daysToSubtract = 7
    }
    const startDate = new Date(referenceDate)
    startDate.setDate(startDate.getDate() - daysToSubtract)
    return date >= startDate
  })

  return (
    <Card className="@container/card">
      <CardHeader className="relative">
        <CardTitle className="text-sm hidden sm:block">DNA Analysis Activity</CardTitle>
        <CardDescription className="hidden sm:block">
          <span className="@[540px]/card:block hidden">
            Analysis and variant processing over time
          </span>
          <span className="@[540px]/card:hidden">DNA Activity</span>
        </CardDescription>
        <div className="absolute right-4 top-4 flex gap-2">
          <ButtonGroup>
            <Button
              onClick={() => setChartType("area")}
              size="sm"
              variant={chartType === "area" ? "default" : "outline"}
              style={chartType === "area" ? { backgroundColor: '#0085FF', borderColor: '#0085FF', color: 'white' } : {}}
            >
              <LineChartIcon className="h-3 w-3" />
            </Button>
            <Button
              onClick={() => setChartType("bar")}
              size="sm"
              variant={chartType === "bar" ? "default" : "outline"}
              style={chartType === "bar" ? { backgroundColor: '#0085FF', borderColor: '#0085FF', color: 'white' } : {}}
            >
              <BarChart3Icon className="h-3 w-3" />
            </Button>
            <Button
              onClick={() => setChartType("pie")}
              size="sm"
              variant={chartType === "pie" ? "default" : "outline"}
              style={chartType === "pie" ? { backgroundColor: '#0085FF', borderColor: '#0085FF', color: 'white' } : {}}
            >
              <PieChartIcon className="h-3 w-3" />
            </Button>
          </ButtonGroup>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
            variant="outline"
            className="@[767px]/card:flex hidden"
          >
            <ToggleGroupItem value="90d" className="h-8 px-2.5">
              Last 3 months
            </ToggleGroupItem>
            <ToggleGroupItem value="30d" className="h-8 px-2.5">
              Last 30 days
            </ToggleGroupItem>
            <ToggleGroupItem value="7d" className="h-8 px-2.5">
              Last 7 days
            </ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="@[767px]/card:hidden flex w-40"
              aria-label="Select a value"
            >
              <SelectValue placeholder="Last 3 months" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                Last 3 months
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                Last 30 days
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                Last 7 days
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          {chartType === "area" ? (
            <AreaChart data={filteredData}>
              <defs>
                <linearGradient id="fillDesktop" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-analyses)"
                    stopOpacity={1.0}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-analyses)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
                <linearGradient id="fillMobile" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-variants)"
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-variants)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = new Date(value)
                  return date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                }}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => {
                      return new Date(value).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    }}
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="variants"
                type="natural"
                fill="url(#fillMobile)"
                stroke="var(--color-variants)"
                stackId="a"
              />
              <Area
                dataKey="analyses"
                type="natural"
                fill="url(#fillDesktop)"
                stroke="var(--color-analyses)"
                stackId="a"
              />
            </AreaChart>
          ) : chartType === "bar" ? (
            <BarChart data={filteredData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = new Date(value)
                  return date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                }}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => {
                      return new Date(value).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    }}
                    indicator="dot"
                  />
                }
              />
              <Bar dataKey="analyses" fill="var(--color-analyses)" />
              <Bar dataKey="variants" fill="var(--color-variants)" />
            </BarChart>
          ) : (
            <PieChart>
              <Pie
                data={[
                  { name: "Analyses", value: filteredData.reduce((sum, item) => sum + (item.analyses || 0), 0), fill: "var(--color-analyses)" },
                  { name: "Variants", value: filteredData.reduce((sum, item) => sum + (item.variants || 0), 0), fill: "var(--color-variants)" }
                ]}
                cx="50%"
                cy="50%"
                outerRadius={80}
                dataKey="value"
                label
              />
              <ChartTooltip />
            </PieChart>
          )}
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
