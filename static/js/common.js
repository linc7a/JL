/**
 * 剑来·修仙录 - 通用JavaScript
 */

// API 请求封装
const api = {
    async request(url, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'same-origin',
        };
        
        try {
            const response = await fetch(url, { ...defaultOptions, ...options });
            
            if (!response.ok) {
                console.error('HTTP错误:', response.status, response.statusText);
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('API请求失败:', url, error);
            throw error;
        }
    },
    
    async get(url) {
        return this.request(url);
    },
    
    async post(url, data = {}) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }
};

// 消息显示函数
function showMessage(message, type = 'info') {
    const msgEl = document.getElementById('message');
    if (msgEl) {
        msgEl.textContent = message;
        msgEl.className = `message show ${type}`;
        
        setTimeout(() => {
            msgEl.classList.remove('show');
        }, 3000);
    }
}

// 格式化数字
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

// 获取品质对应的图标
function getTypeIcon(type) {
    const icons = {
        'weapon': '⚔️',
        'armor': '🛡️',
        'accessory': '💍',
    };
    return icons[type] || '📦';
}
