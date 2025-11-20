<template>
  <div class="admin-dashboard">
    <h1 class="text-2xl font-bold mb-6">管理员仪表板</h1>
    
    <!-- User Management Section -->
    <div class="user-management bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
      <h2 class="text-xl font-semibold mb-4">用户管理</h2>
      
      <!-- User List -->
      <div class="user-list">
        <n-data-table
          :columns="userColumns"
          :data="users"
          :loading="loadingUsers"
          :pagination="userPagination"
        />
      </div>
    </div>
    
    <!-- Audit Log Section -->
    <div class="audit-log bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 class="text-xl font-semibold mb-4">审计日志</h2>
      
      <!-- Audit Log Filters -->
      <div class="audit-filters mb-4">
        <n-form inline>
          <n-form-item label="操作员">
            <n-input v-model:value="auditFilters.operator" placeholder="操作员" />
          </n-form-item>
          <n-form-item label="操作">
            <n-input v-model:value="auditFilters.action" placeholder="操作" />
          </n-form-item>
          <n-form-item>
            <n-button @click="loadAuditLog">筛选</n-button>
          </n-form-item>
        </n-form>
      </div>
      
      <!-- Audit Log List -->
      <div class="audit-list">
        <n-data-table
          :columns="auditColumns"
          :data="auditLogs"
          :loading="loadingAudit"
          :pagination="auditPagination"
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
  DataTable as NDataTable 
} from 'naive-ui'

export default defineComponent({
  components: {
    NForm,
    NFormItem,
    NInput,
    NButton,
    NDataTable
  },
  setup() {
    const loadingUsers = ref(false)
    const loadingAudit = ref(false)
    const users = ref([])
    const auditLogs = ref([])
    const auditFilters = ref({
      operator: '',
      action: ''
    })
    
    // Pagination for users table
    const userPagination = ref({
      page: 1,
      pageSize: 10,
      itemCount: 0,
      showSizePicker: true,
      pageSizes: [10, 20, 50]
    })
    
    // Pagination for audit log table
    const auditPagination = ref({
      page: 1,
      pageSize: 10,
      itemCount: 0,
      showSizePicker: true,
      pageSizes: [10, 20, 50],
      onChange: (page) => {
        auditPagination.value.page = page
        loadAuditLog()
      }
    })
    
    // Columns for users table
    const userColumns = [
      {
        title: 'ID',
        key: 'id'
      },
      {
        title: '用户名',
        key: 'username'
      },
      {
        title: '邮箱',
        key: 'email'
      },
      {
        title: '角色',
        key: 'role'
      },
      {
        title: '组ID',
        key: 'group_id'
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
              type: 'primary',
              class: 'mr-2',
              onClick: () => approveUser(row.id)
            }, { default: () => '审核' }),
            h(NButton, {
              size: 'small',
              type: 'warning',
              class: 'mr-2',
              onClick: () => changeRole(row.id)
            }, { default: () => '改角色' }),
            h(NButton, {
              size: 'small',
              type: 'error',
              onClick: () => resetPassword(row.id)
            }, { default: () => '重置密码' })
          ])
        }
      }
    ]
    
    // Columns for audit log table
    const auditColumns = [
      {
        title: 'ID',
        key: 'id'
      },
      {
        title: '操作员',
        key: 'operator'
      },
      {
        title: '操作',
        key: 'action'
      },
      {
        title: '目标',
        key: 'target'
      },
      {
        title: 'IP地址',
        key: 'ip'
      },
      {
        title: '时间戳',
        key: 'timestamp'
      }
    ]
    
    // Load users
    const loadUsers = async () => {
      loadingUsers.value = true
      try {
        const response = await fetch('/api/admin/users')
        if (!response.ok) throw new Error('Failed to load users')
        
        const data = await response.json()
        users.value = data.users
        userPagination.value.itemCount = data.users.length
      } catch (error) {
        console.error('Failed to load users:', error)
      } finally {
        loadingUsers.value = false
      }
    }
    
    // Load audit log
    const loadAuditLog = async () => {
      loadingAudit.value = true
      try {
        const params = new URLSearchParams({
          page: auditPagination.value.page,
          per_page: auditPagination.value.pageSize,
          operator: auditFilters.value.operator,
          action: auditFilters.value.action
        })
        
        const response = await fetch(`/api/admin/audit-log?${params}`)
        if (!response.ok) throw new Error('Failed to load audit log')
        
        const data = await response.json()
        auditLogs.value = data.logs
        auditPagination.value.itemCount = data.total
        auditPagination.value.pageCount = data.pages
      } catch (error) {
        console.error('Failed to load audit log:', error)
      } finally {
        loadingAudit.value = false
      }
    }
    
    // Approve user
    const approveUser = async (userId) => {
      try {
        const response = await fetch(`/api/admin/users/${userId}/approve`, {
          method: 'POST'
        })
        
        if (!response.ok) throw new Error('Failed to approve user')
        
        const data = await response.json()
        // Reload users
        loadUsers()
      } catch (error) {
        console.error('Failed to approve user:', error)
      }
    }
    
    // Change user role
    const changeRole = async (userId) => {
      // In a real implementation, you would show a modal to select the new role
      // For now, we'll just show an alert
      alert(`Change role for user ${userId} - Implementation needed`)
    }
    
    // Reset user password
    const resetPassword = async (userId) => {
      try {
        const response = await fetch(`/api/admin/users/${userId}/reset-password`, {
          method: 'POST'
        })
        
        if (!response.ok) throw new Error('Failed to reset password')
        
        const data = await response.json()
        // In a real implementation, you would show the new password to the admin
        // who would then communicate it to the user through a secure channel
        alert(`Password reset for user. New password: ${data.new_password}`)
      } catch (error) {
        console.error('Failed to reset password:', error)
      }
    }
    
    // Load data on mount
    onMounted(() => {
      loadUsers()
      loadAuditLog()
    })
    
    return {
      loadingUsers,
      loadingAudit,
      users,
      auditLogs,
      auditFilters,
      userPagination,
      auditPagination,
      userColumns,
      auditColumns,
      loadUsers,
      loadAuditLog,
      approveUser,
      changeRole,
      resetPassword
    }
  }
})