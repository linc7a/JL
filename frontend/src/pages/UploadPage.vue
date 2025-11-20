<template>
  <div class="upload-page">
    <h1 class="text-2xl font-bold mb-6">碳排放数据分析</h1>
    
    <!-- File Upload Card -->
    <div class="upload-card bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
      <h2 class="text-xl font-semibold mb-4">上传碳排放数据</h2>
      <n-upload
        multiple
        directory-dnd
        :max="1"
        @change="handleFileUpload"
      >
        <n-upload-dragger>
          <div style="margin-bottom: 12px">
            <n-icon size="48" :depth="3">
              <archive-icon />
            </n-icon>
          </div>
          <n-text style="font-size: 16px">
            点击或拖拽文件到该区域上传
          </n-text>
          <n-p depth="3" style="margin: 8px 0 0 0">
            支持 CSV, XLSX 格式，文件大小不超过 50MB
          </n-p>
        </n-upload-dragger>
      </n-upload>
    </div>

    <!-- Results Section -->
    <div v-if="analysisResult" class="results-section">
      <!-- Compliance Score Card -->
      <div class="score-card bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4">合规性评分</h2>
        <div class="score-display flex items-center justify-center">
          <n-progress
            type="circle"
            :percentage="analysisResult.compliance_score"
            :color="getScoreColor(analysisResult.compliance_score)"
          />
          <div class="ml-6">
            <p class="text-lg">您的合规性评分为:</p>
            <p class="text-3xl font-bold">{{ analysisResult.compliance_score }}/100</p>
          </div>
        </div>
      </div>

      <!-- Chart Card -->
      <div class="chart-card bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4">排放趋势图</h2>
        <div v-html="analysisResult.chart"></div>
      </div>

      <!-- Recommendations Card -->
      <div class="recommendations-card bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 class="text-xl font-semibold mb-4">减排建议</h2>
        <ul class="list-disc pl-5">
          <li v-for="(rec, index) in analysisResult.recommendations" :key="index" class="mb-2">
            {{ rec }}
          </li>
        </ul>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-state flex justify-center items-center h-64">
      <n-spin size="large" />
    </div>
  </div>
</template>

<script>
import { defineComponent, ref } from 'vue'
import { Upload as NUpload, UploadDragger as NUploadDragger, 
         Icon as NIcon, Text as NText, P as NP, 
         Progress as NProgress, Spin as NSpin } from 'naive-ui'
import { ArchiveOutline as ArchiveIcon } from '@vicons/ionicons5'

export default defineComponent({
  components: {
    NUpload,
    NUploadDragger,
    NIcon,
    NText,
    NP,
    NProgress,
    NSpin,
    ArchiveIcon
  },
  setup() {
    const loading = ref(false)
    const analysisResult = ref(null)

    const handleFileUpload = async ({ file }) => {
      loading.value = true
      analysisResult.value = null

      try {
        const formData = new FormData()
        formData.append('file', file.file)

        const response = await fetch('/api/upload/carbon-data', {
          method: 'POST',
          body: formData
        })

        if (!response.ok) {
          throw new Error('Upload failed')
        }

        const result = await response.json()
        analysisResult.value = result
      } catch (error) {
        console.error('Upload error:', error)
        // In a real app, you would show an error message to the user
      } finally {
        loading.value = false
      }
    }

    const getScoreColor = (score) => {
      if (score >= 80) return '#10b981' // green
      if (score >= 60) return '#f59e0b' // yellow
      return '#ef4444' // red
    }

    return {
      loading,
      analysisResult,
      handleFileUpload,
      getScoreColor
    }
  }
})