<template>
  <div class="policy-management">
    <h1 class="text-2xl font-bold mb-6">政策管理</h1>
    
    <!-- Policy URLs Management -->
    <div class="policy-urls bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
      <h2 class="text-xl font-semibold mb-4">政策网址管理</h2>
      
      <!-- Add Policy URL Form -->
      <div class="add-policy-form mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded">
        <n-form :model="newPolicy" @submit.prevent="addPolicyUrl">
          <n-form-item label="政策网址" path="url">
            <n-input v-model:value="newPolicy.url" placeholder="https://example.com/policy" />
          </n-form-item>
          <n-form-item label="政策名称" path="name">
            <n-input v-model:value="newPolicy.name" placeholder="政策名称" />
          </n-form-item>
          <n-button type="primary" @click="addPolicyUrl">添加政策网址</n-button>
        </n-form>
      </div>
      
      <!-- Policy URLs List -->
      <div class="policy-list">
        <n-data-table
          :columns="policyColumns"
          :data="policies"
          :loading="loadingPolicies"
          :pagination="pagination"
        />
      </div>
      
      <!-- Sync All Button -->
      <div class="mt-4">
        <n-button type="primary" @click="syncAllPolicies" :loading="syncingAll">
          一键同步所有政策
        </n-button>
      </div>
    </div>
    
    <!-- Policy Documents Management -->
    <div class="policy-documents bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 class="text-xl font-semibold mb-4">知识库管理</h2>
      
      <!-- Upload Policy Document -->
      <div class="upload-policy mb-6">
        <n-upload
          :max="1"
          @change="handlePolicyUpload"
        >
          <n-upload-dragger>
            <div style="margin-bottom: 12px">
              <n-icon size="48" :depth="3">
                <archive-icon />
              </n-icon>
            </div>
            <n-text style="font-size: 16px">
              点击或拖拽文件到该区域上传政策文档
            </n-text>
            <n-p depth="3" style="margin: 8px 0 0 0">
              支持 PDF, DOCX, TXT 格式，文件大小不超过 50MB
            </n-p>
          </n-upload-dragger>
        </n-upload>
      </div>
      
      <!-- Policy Documents List -->
      <div class="documents-list">
        <n-data-table
          :columns="documentColumns"
          :data="policyDocuments"
          :loading="loadingDocuments"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted } from 'vue'
import { 
  Form as NForm, 
  FormItem as NFormItem, 
  Input as NInput, 
  Button as NButton, 
  DataTable as NDataTable, 
  Upload as NUpload, 
  UploadDragger as NUploadDragger, 
  Icon as NIcon, 
  Text as NText, 
  P as NP, 
  Message as NMessage 
} from 'naive-ui'
import { ArchiveOutline as ArchiveIcon } from '@vicons/ionicons5'

export default defineComponent({
  components: {
    NForm,
    NFormItem,
    NInput,
    NButton,
    NDataTable,
    NUpload,
    NUploadDragger,
    NIcon,
    NText,
    NP,
    ArchiveIcon
  },
  setup() {
    const loadingPolicies = ref(false)
    const loadingDocuments = ref(false)
    const syncingAll = ref(false)
    const policies = ref([])
    const policyDocuments = ref([])
    const newPolicy = ref({
      url: '',
      name: ''
    })
    
    // Pagination for policies table
    const pagination = ref({
      page: 1,
      pageSize: 10,
      itemCount: 0,
      showSizePicker: true,
      pageSizes: [10, 20, 50]
    })
    
    // Columns for policies table
    const policyColumns = [
      {
        title: 'ID',
        key: 'id'
      },
      {
        title: '政策名称',
        key: 'name'
      },
      {
        title: '网址',
        key: 'url'
      },
      {
        title: '最后爬取时间',
        key: 'last_crawled'
      },
      {
        title: '创建时间',
        key: 'created_at'
      },
      {
        title: '操作',
        key: 'actions',
        render(row) {
          return h('div', [
            h(NButton, {
              size: 'small',
              onClick: () => syncPolicy(row.id)
            }, { default: () => '同步' }),
            h(NButton, {
              size: 'small',
              type: 'error',
              class: 'ml-2',
              onClick: () => deletePolicy(row.id)
            }, { default: () => '删除' })
          ])
        }
      }
    ]
    
    // Columns for documents table
    const documentColumns = [
      {
        title: 'ID',
        key: 'id'
      },
      {
        title: '文件名',
        key: 'file_name'
      },
      {
        title: '文件路径',
        key: 'file_path'
      },
      {
        title: '创建时间',
        key: 'created_at'
      },
      {
        title: '操作',
        key: 'actions',
        render(row) {
          return h('div', [
            h(NButton, {
              size: 'small',
              onClick: () => revectorizeDocument(row.id)
            }, { default: () => '重新向量化' }),
            h(NButton, {
              size: 'small',
              type: 'error',
              class: 'ml-2',
              onClick: () => deleteDocument(row.id)
            }, { default: () => '删除' })
          ])
        }
      }
    ]
    
    // Load policies
    const loadPolicies = async () => {
      loadingPolicies.value = true
      try {
        const response = await fetch('/api/policy/urls')
        if (!response.ok) throw new Error('Failed to load policies')
        
        const data = await response.json()
        policies.value = data.policies
        pagination.value.itemCount = data.policies.length
      } catch (error) {
        console.error('Failed to load policies:', error)
      } finally {
        loadingPolicies.value = false
      }
    }
    
    // Load policy documents
    const loadPolicyDocuments = async () => {
      loadingDocuments.value = true
      try {
        const response = await fetch('/api/policy/documents')
        if (!response.ok) throw new Error('Failed to load policy documents')
        
        const data = await response.json()
        policyDocuments.value = data.documents
      } catch (error) {
        console.error('Failed to load policy documents:', error)
      } finally {
        loadingDocuments.value = false
      }
    }
    
    // Add policy URL
    const addPolicyUrl = async () => {
      if (!newPolicy.value.url) {
        NMessage.warning('请输入政策网址')
        return
      }
      
      try {
        const response = await fetch('/api/policy/urls', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newPolicy.value)
        })
        
        if (!response.ok) throw new Error('Failed to add policy URL')
        
        const data = await response.json()
        policies.value.push(data)
        newPolicy.value = { url: '', name: '' }
        NMessage.success('政策网址添加成功')
      } catch (error) {
        console.error('Failed to add policy URL:', error)
        NMessage.error('添加政策网址失败')
      }
    }
    
    // Delete policy
    const deletePolicy = async (policyId) => {
      try {
        const response = await fetch(`/api/policy/urls/${policyId}`, {
          method: 'DELETE'
        })
        
        if (!response.ok) throw new Error('Failed to delete policy')
        
        policies.value = policies.value.filter(p => p.id !== policyId)
        NMessage.success('政策删除成功')
      } catch (error) {
        console.error('Failed to delete policy:', error)
        NMessage.error('删除政策失败')
      }
    }
    
    // Sync policy
    const syncPolicy = async (policyId) => {
      try {
        const response = await fetch(`/api/policy/crawl/${policyId}`, {
          method: 'POST'
        })
        
        if (!response.ok) throw new Error('Failed to sync policy')
        
        const data = await response.json()
        NMessage.success('政策同步成功')
        // Reload policies to update last_crawled time
        loadPolicies()
      } catch (error) {
        console.error('Failed to sync policy:', error)
        NMessage.error('政策同步失败')
      }
    }
    
    // Sync all policies
    const syncAllPolicies = async () => {
      syncingAll.value = true
      try {
        const response = await fetch('/api/policy/crawl-all', {
          method: 'POST'
        })
        
        if (!response.ok) throw new Error('Failed to sync all policies')
        
        const data = await response.json()
        NMessage.success('所有政策同步完成')
        // Reload policies
        loadPolicies()
      } catch (error) {
        console.error('Failed to sync all policies:', error)
        NMessage.error('批量同步政策失败')
      } finally {
        syncingAll.value = false
      }
    }
    
    // Handle policy document upload
    const handlePolicyUpload = async ({ file }) => {
      try {
        const formData = new FormData()
        formData.append('file', file.file)
        
        const response = await fetch('/api/policy/documents', {
          method: 'POST',
          body: formData
        })
        
        if (!response.ok) throw new Error('Failed to upload policy document')
        
        const data = await response.json()
        NMessage.success('政策文档上传成功')
        // Reload documents
        loadPolicyDocuments()
      } catch (error) {
        console.error('Failed to upload policy document:', error)
        NMessage.error('政策文档上传失败')
      }
    }
    
    // Delete policy document
    const deleteDocument = async (docId) => {
      try {
        const response = await fetch(`/api/policy/documents/${docId}`, {
          method: 'DELETE'
        })
        
        if (!response.ok) throw new Error('Failed to delete policy document')
        
        const data = await response.json()
        policyDocuments.value = policyDocuments.value.filter(d => d.id !== docId)
        NMessage.success('政策文档删除成功')
      } catch (error) {
        console.error('Failed to delete policy document:', error)
        NMessage.error('删除政策文档失败')
      }
    }
    
    // Re-vectorize policy document
    const revectorizeDocument = async (docId) => {
      try {
        const response = await fetch(`/api/policy/documents/${docId}/revectorize`, {
          method: 'POST'
        })
        
        if (!response.ok) throw new Error('Failed to re-vectorize policy document')
        
        const data = await response.json()
        NMessage.success('政策文档重新向量化成功')
      } catch (error) {
        console.error('Failed to re-vectorize policy document:', error)
        NMessage.error('重新向量化政策文档失败')
      }
    }
    
    // Load data on mount
    onMounted(() => {
      loadPolicies()
      loadPolicyDocuments()
    })
    
    return {
      loadingPolicies,
      loadingDocuments,
      syncingAll,
      policies,
      policyDocuments,
      newPolicy,
      pagination,
      policyColumns,
      documentColumns,
      loadPolicies,
      loadPolicyDocuments,
      addPolicyUrl,
      deletePolicy,
      syncPolicy,
      syncAllPolicies,
      handlePolicyUpload,
      deleteDocument,
      revectorizeDocument
    }
  }
})