<template>
  <div class="dashboard">
    <el-row :gutter="16" class="stat-cards">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-label">用户总数</div>
          <div class="stat-value">{{ stats?.totals.users ?? '-' }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-label">今日 DAU</div>
          <div class="stat-value">{{ stats?.totals.todayDau ?? '-' }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-label">今日新增</div>
          <div class="stat-value">{{ stats?.totals.todayNewUsers ?? '-' }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-label">累计转盘次数</div>
          <div class="stat-value">{{ stats?.totals.totalSpins ?? '-' }}</div>
        </el-card>
      </el-col>
    </el-row>

    <div class="toolbar">
      <el-radio-group v-model="days" @change="loadStats">
        <el-radio-button :value="7">近 7 天</el-radio-button>
        <el-radio-button :value="30">近 30 天</el-radio-button>
      </el-radio-group>
    </div>

    <div v-loading="loading" class="charts">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-card shadow="never">
            <template #header>日活跃用户（DAU）</template>
            <div ref="dauChartRef" class="chart"></div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card shadow="never">
            <template #header>新增用户与转盘次数</template>
            <div ref="trendChartRef" class="chart"></div>
          </el-card>
        </el-col>
      </el-row>
      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="24">
          <el-card shadow="never">
            <template #header>菜系 Top 10</template>
            <div ref="cuisineChartRef" class="chart chart-tall"></div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import client from '../api/client'

interface CountByDate {
  date: string
  count: number
}

interface CuisineCount {
  cuisine: string
  count: number
}

interface StatsResponse {
  totals: {
    users: number
    todayDau: number
    totalSpins: number
    todayNewUsers: number
  }
  dau: CountByDate[]
  newUsers: CountByDate[]
  spins: CountByDate[]
  cuisineTop: CuisineCount[]
}

const days = ref(30)
const loading = ref(false)
const stats = ref<StatsResponse | null>(null)

const dauChartRef = ref<HTMLDivElement>()
const trendChartRef = ref<HTMLDivElement>()
const cuisineChartRef = ref<HTMLDivElement>()

const charts = shallowRef<echarts.ECharts[]>([])

function buildLineOption(title: string, xData: string[], seriesData: number[], color: string): echarts.EChartsOption {
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, top: 30, bottom: 40 },
    xAxis: { type: 'category', data: xData, axisLabel: { rotate: 45 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        name: title,
        type: 'line',
        data: seriesData,
        smooth: true,
        areaStyle: { opacity: 0.15 },
        itemStyle: { color }
      }
    ]
  }
}

function renderCharts(data: StatsResponse) {
  charts.value.forEach((c) => c.dispose())
  charts.value = []

  if (dauChartRef.value) {
    const chart = echarts.init(dauChartRef.value)
    chart.setOption(
      buildLineOption(
        'DAU',
        data.dau.map((d) => d.date),
        data.dau.map((d) => d.count),
        '#1890ff'
      )
    )
    charts.value.push(chart)
  }

  if (trendChartRef.value) {
    const chart = echarts.init(trendChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['新增用户', '转盘次数'], top: 0 },
      grid: { left: 40, right: 20, top: 40, bottom: 40 },
      xAxis: {
        type: 'category',
        data: data.newUsers.map((d) => d.date),
        axisLabel: { rotate: 45 }
      },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          name: '新增用户',
          type: 'line',
          smooth: true,
          data: data.newUsers.map((d) => d.count),
          itemStyle: { color: '#52c41a' }
        },
        {
          name: '转盘次数',
          type: 'line',
          smooth: true,
          data: data.spins.map((d) => d.count),
          itemStyle: { color: '#fa8c16' }
        }
      ]
    } as echarts.EChartsOption)
    charts.value.push(chart)
  }

  if (cuisineChartRef.value) {
    const top = data.cuisineTop.slice(0, 10).reverse()
    const chart = echarts.init(cuisineChartRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 10, right: 40, top: 10, bottom: 10, containLabel: true },
      xAxis: { type: 'value', minInterval: 1 },
      yAxis: { type: 'category', data: top.map((c) => c.cuisine) },
      series: [
        {
          name: '次数',
          type: 'bar',
          data: top.map((c) => c.count),
          itemStyle: { color: '#722ed1', borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: 'right' }
        }
      ]
    } as echarts.EChartsOption)
    charts.value.push(chart)
  }
}

async function loadStats() {
  loading.value = true
  try {
    const { data } = await client.get<StatsResponse>('/admin/stats', {
      params: { days: days.value }
    })
    stats.value = data
    renderCharts(data)
  } catch (e: any) {
    ElMessage.error('加载统计数据失败')
  } finally {
    loading.value = false
  }
}

function onResize() {
  charts.value.forEach((c) => c.resize())
}

onMounted(() => {
  loadStats()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  charts.value.forEach((c) => c.dispose())
})
</script>

<style scoped>
.stat-cards {
  margin-bottom: 16px;
}
.stat-label {
  color: #909399;
  font-size: 13px;
  margin-bottom: 8px;
}
.stat-value {
  font-size: 28px;
  font-weight: 600;
}
.toolbar {
  margin-bottom: 16px;
}
.chart {
  height: 300px;
}
.chart-tall {
  height: 340px;
}
</style>
