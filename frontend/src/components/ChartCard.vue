<template>
  <div class="chart-card bg-white dark:bg-gray-800 rounded-lg shadow p-6">
    <div class="flex justify-between items-center mb-4">
      <h2 class="text-xl font-semibold">排放趋势图</h2>
      <div>
        <n-button @click="exportChart('png')" size="small" class="mr-2">PNG</n-button>
        <n-button @click="exportChart('pdf')" size="small" class="mr-2">PDF</n-button>
        <n-button @click="exportChart('svg')" size="small">SVG</n-button>
      </div>
    </div>
    <div ref="chartContainer" v-html="chartHtml"></div>
  </div>
</template>

<script>
import { defineComponent, ref } from 'vue'
import { Button as NButton } from 'naive-ui'

export default defineComponent({
  components: {
    NButton
  },
  props: {
    chartHtml: {
      type: String,
      required: true
    }
  },
  setup(props) {
    const chartContainer = ref(null)

    const exportChart = (format) => {
      // In a real implementation, this would export the chart in the specified format
      console.log(`Exporting chart as ${format}`)
      // This would typically involve calling a backend endpoint or using a client-side library
    }

    return {
      chartContainer,
      exportChart
    }
  }
})