<template>
  <div class="chat-card bg-white dark:bg-gray-800 rounded-lg shadow p-6">
    <h2 class="text-xl font-semibold mb-4">与AI对话</h2>
    
    <!-- Chat History -->
    <div class="chat-history h-64 overflow-y-auto mb-4 p-2 bg-gray-50 dark:bg-gray-700 rounded">
      <div 
        v-for="message in messages" 
        :key="message.id"
        :class="[
          'mb-3 p-3 rounded',
          message.type === 'user' 
            ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100 self-end ml-auto max-w-xs' 
            : 'bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-gray-100 self-start mr-auto max-w-xs'
        ]"
      >
        <div class="font-semibold" v-if="message.type === 'ai'">AI助手</div>
        <div class="font-semibold" v-if="message.type === 'user'">您</div>
        <div class="mt-1">{{ message.text }}</div>
        <div class="text-xs mt-1 opacity-70" v-if="message.timestamp">
          {{ formatTime(message.timestamp) }}
        </div>
      </div>
    </div>
    
    <!-- Chat Input -->
    <div class="chat-input flex">
      <n-input 
        v-model:value="inputMessage" 
        type="text" 
        placeholder="询问关于您的碳排放数据..." 
        class="flex-grow mr-2"
        @keyup.enter="sendMessage"
      />
      <n-button 
        type="primary" 
        @click="sendMessage"
        :disabled="!inputMessage.trim() || loading"
      >
        发送
      </n-button>
    </div>
    
    <!-- Loading Indicator -->
    <div v-if="loading" class="mt-2 text-center">
      <n-spin size="small" />
      <span class="ml-2">AI正在思考...</span>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted } from 'vue'
import { Input as NInput, Button as NButton, Spin as NSpin } from 'naive-ui'

export default defineComponent({
  components: {
    NInput,
    NButton,
    NSpin
  },
  setup() {
    const inputMessage = ref('')
    const messages = ref([])
    const loading = ref(false)
    
    // Format timestamp
    const formatTime = (timestamp) => {
      return new Date(timestamp).toLocaleTimeString('zh-CN')
    }
    
    // Send message to AI
    const sendMessage = async () => {
      if (!inputMessage.value.trim() || loading.value) return
      
      // Add user message to chat
      const userMessage = {
        id: Date.now(),
        type: 'user',
        text: inputMessage.value,
        timestamp: new Date()
      }
      messages.value.push(userMessage)
      
      // Clear input
      const messageToSend = inputMessage.value
      inputMessage.value = ''
      
      // Show loading
      loading.value = true
      
      try {
        // Send to backend
        const response = await fetch('/api/chat/message', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ message: messageToSend })
        })
        
        if (!response.ok) {
          throw new Error('Failed to send message')
        }
        
        const data = await response.json()
        
        // Add AI response to chat
        const aiMessage = {
          id: Date.now() + 1,
          type: 'ai',
          text: data.response,
          timestamp: new Date()
        }
        messages.value.push(aiMessage)
      } catch (error) {
        console.error('Chat error:', error)
        // Add error message
        const errorMessage = {
          id: Date.now() + 1,
          type: 'ai',
          text: '抱歉，我无法处理您的请求。请稍后再试。',
          timestamp: new Date()
        }
        messages.value.push(errorMessage)
      } finally {
        loading.value = false
      }
    }
    
    // Load chat history
    const loadChatHistory = async () => {
      try {
        const response = await fetch('/api/chat/history')
        if (!response.ok) {
          throw new Error('Failed to load chat history')
        }
        
        const data = await response.json()
        
        // Format history for display
        messages.value = data.history.map(entry => [
          {
            id: entry.id + '_user',
            type: 'user',
            text: entry.message,
            timestamp: entry.timestamp
          },
          {
            id: entry.id + '_ai',
            type: 'ai',
            text: entry.response,
            timestamp: entry.timestamp
          }
        ]).flat()
      } catch (error) {
        console.error('Failed to load chat history:', error)
      }
    }
    
    // Load chat history on mount
    onMounted(() => {
      loadChatHistory()
    })
    
    return {
      inputMessage,
      messages,
      loading,
      formatTime,
      sendMessage
    }
  }
})