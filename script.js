// 用户端功能 - 纯前端验证系统
document.addEventListener('DOMContentLoaded', function() {
    // 管理员密码（可修改）
    const ADMIN_PASSWORD = "MCkali123456ccnb";
    
    // DOM元素
    const form = document.getElementById('verificationForm');
    const submitBtn = document.getElementById('submitBtn');
    const successMessage = document.getElementById('successMessage');
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    const verificationIdDisplay = document.getElementById('verificationIdDisplay');
    const countdownElement = document.getElementById('countdown');
    const verificationsList = document.getElementById('verificationsList');
    const refreshListBtn = document.getElementById('refreshListBtn');
    
    let countdownInterval;
    let countdownTime = 24 * 60 * 60; // 24小时

    // 初始化
    loadVerifications();
    checkLastSubmission();
    
    // 表单提交
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const playerName = document.getElementById('playerName').value.trim();
        const playerEmail = document.getElementById('playerEmail').value.trim();
        
        // 验证输入
        if (!playerName || !playerEmail) {
            showError('请填写所有必填字段');
            return;
        }
        
        if (!isValidEmail(playerEmail)) {
            showError('请输入有效的邮箱地址');
            return;
        }
        
        if (playerName.length > 50) {
            showError('玩家名不能超过50个字符');
            return;
        }
        
        // 检查是否重复提交（24小时内）
        const existingData = getVerificationData();
        const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
        const recentSubmission = existingData.find(item => 
            item.playerEmail.toLowerCase() === playerEmail.toLowerCase() &&
            new Date(item.submissionTime).getTime() > twentyFourHoursAgo
        );
        
        if (recentSubmission) {
            showError('该邮箱在24小时内已提交过验证请求');
            return;
        }
        
        // 提交处理
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 提交中...';
        
        setTimeout(() => {
            // 创建验证记录
            const verification = {
                id: generateVerificationId(),
                playerName,
                playerEmail: playerEmail.toLowerCase(),
                submissionTime: new Date().toISOString(),
                status: 'pending',
                processed: false,
                estimatedCompletion: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                ipAddress: 'local',
                userAgent: navigator.userAgent,
                domain: window.location.hostname
            };
            
            // 保存到本地存储
            saveVerification(verification);
            
            // 显示成功消息
            successMessage.style.display = 'block';
            errorMessage.style.display = 'none';
            form.style.display = 'none';
            
            // 显示验证ID
            verificationIdDisplay.textContent = verification.id;
            
            // 开始倒计时
            startCountdown();
            
            // 保存最后提交记录
            saveLastSubmission(verification);
            
            // 刷新列表
            loadVerifications();
            
            // 重置表单状态
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> 提交验证';
            
        }, 1000); // 模拟网络延迟
    });
    
    // 生成验证ID
    function generateVerificationId() {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `VER${timestamp}${random}`;
    }
    
    // 验证邮箱格式
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    // 获取验证数据
    function getVerificationData() {
        try {
            const data = localStorage.getItem('playerVerifications');
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('读取数据失败:', error);
            return [];
        }
    }
    
    // 保存验证数据
    function saveVerification(verification) {
        try {
            const existingData = getVerificationData();
            existingData.push(verification);
            localStorage.setItem('playerVerifications', JSON.stringify(existingData));
            return true;
        } catch (error) {
            console.error('保存数据失败:', error);
            return false;
        }
    }
    
    // 加载验证列表
    function loadVerifications() {
        const data = getVerificationData();
        
        if (data.length === 0) {
            verificationsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>暂无验证请求</p>
                </div>
            `;
            return;
        }
        
        // 按时间倒序排列，显示最近10条
        const sortedData = data.sort((a, b) => 
            new Date(b.submissionTime) - new Date(a.submissionTime)
        ).slice(0, 10);
        
        let html = '';
        sortedData.forEach(item => {
            const submissionTime = new Date(item.submissionTime).toLocaleString('zh-CN');
            const statusText = getStatusText(item.status);
            const statusClass = item.status;
            
            html += `
                <div class="verification-item ${statusClass}">
                    <div class="verification-id">${item.id}</div>
                    <div class="verification-details">
                        <div class="detail-item">
                            <span class="detail-label">玩家名:</span>
                            <span class="detail-value">${item.playerName}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">状态:</span>
                            <span class="detail-value">${statusText}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">提交时间:</span>
                            <span class="detail-value">${submissionTime}</span>
                        </div>
                    </div>
                </div>
            `;
        });
        
        verificationsList.innerHTML = html;
    }
    
    // 获取状态文本
    function getStatusText(status) {
        const statusMap = {
            'pending': '待处理',
            'processing': '处理中',
            'completed': '已完成',
            'rejected': '已拒绝'
        };
        return statusMap[status] || status;
    }
    
    // 显示错误消息
    function showError(message) {
        errorText.textContent = message;
        errorMessage.style.display = 'block';
        successMessage.style.display = 'none';
        
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }
    
    // 开始倒计时
    function startCountdown() {
        clearInterval(countdownInterval);
        countdownTime = 24 * 60 * 60;
        updateCountdownDisplay();
        
        countdownInterval = setInterval(() => {
            countdownTime--;
            
            if (countdownTime <= 0) {
                clearInterval(countdownInterval);
                countdownElement.textContent = "00:00:00";
                return;
            }
            
            updateCountdownDisplay();
        }, 1000);
    }
    
    // 更新倒计时显示
    function updateCountdownDisplay() {
        const hours = Math.floor(countdownTime / 3600).toString().padStart(2, '0');
        const minutes = Math.floor((countdownTime % 3600) / 60).toString().padStart(2, '0');
        const seconds = (countdownTime % 60).toString().padStart(2, '0');
        
        countdownElement.textContent = `${hours}:${minutes}:${seconds}`;
    }
    
    // 保存最后提交记录
    function saveLastSubmission(verification) {
        try {
            localStorage.setItem('lastVerification', JSON.stringify({
                id: verification.id,
                submissionTime: verification.submissionTime,
                countdownStart: Date.now()
            }));
        } catch (error) {
            console.error('保存最后提交记录失败:', error);
        }
    }
    
    // 检查最后提交
    function checkLastSubmission() {
        try {
            const lastData = localStorage.getItem('lastVerification');
            if (!lastData) return;
            
            const data = JSON.parse(lastData);
            const timePassed = Date.now() - data.countdownStart;
            
            if (timePassed < 24 * 60 * 60 * 1000) {
                // 显示成功消息
                successMessage.style.display = 'block';
                form.style.display = 'none';
                
                // 显示验证ID
                verificationIdDisplay.textContent = data.id;
                
                // 继续倒计时
                countdownTime = 24 * 60 * 60 - Math.floor(timePassed / 1000);
                startCountdown();
            }
        } catch (error) {
            console.error('检查最后提交失败:', error);
        }
    }
    
    // 刷新列表按钮
    refreshListBtn.addEventListener('click', loadVerifications);
    
    // 导出功能（提供给管理员）
    window.exportData = function(password) {
        if (password !== ADMIN_PASSWORD) {
            return { success: false, message: '密码错误' };
        }
        
        try {
            const data = getVerificationData();
            const exportData = {
                exportTime: new Date().toISOString(),
                total: data.length,
                data: data
            };
            
            // 创建下载链接
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
                type: 'application/json' 
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `verifications_${Date.now()}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            return { success: true, message: '导出成功' };
        } catch (error) {
            return { success: false, message: '导出失败' };
        }
    };
    
    // 管理员获取数据（提供给admin.js使用）
    window.getAdminData = function(password) {
        if (password !== ADMIN_PASSWORD) {
            return { success: false, message: '密码错误' };
        }
        
        try {
            const data = getVerificationData();
            return {
                success: true,
                data: data,
                total: data.length,
                stats: {
                    pending: data.filter(v => v.status === 'pending').length,
                    processing: data.filter(v => v.status === 'processing').length,
                    completed: data.filter(v => v.status === 'completed').length,
                    rejected: data.filter(v => v.status === 'rejected').length
                }
            };
        } catch (error) {
            return { success: false, message: '获取数据失败' };
        }
    };
    
    // 管理员更新状态（提供给admin.js使用）
    window.updateVerificationStatus = function(id, status, password) {
        if (password !== ADMIN_PASSWORD) {
            return { success: false, message: '密码错误' };
        }
        
        try {
            const data = getVerificationData();
            const index = data.findIndex(item => item.id === id);
            
            if (index === -1) {
                return { success: false, message: '未找到验证请求' };
            }
            
            // 记录状态变更
            const statusHistory = data[index].statusHistory || [];
            statusHistory.push({
                from: data[index].status,
                to: status,
                time: new Date().toISOString(),
                adminNotes: '管理员操作'
            });
            
            data[index].status = status;
            data[index].statusHistory = statusHistory;
            data[index].processed = status === 'completed' || status === 'rejected';
            
            if (status === 'completed') {
                data[index].completionTime = new Date().toISOString();
            }
            
            localStorage.setItem('playerVerifications', JSON.stringify(data));
            
            return { 
                success: true, 
                message: '状态更新成功',
                data: data[index]
            };
        } catch (error) {
            return { success: false, message: '更新失败' };
        }
    };
    
    // 批量更新状态
    window.batchUpdateStatus = function(ids, status, password) {
        if (password !== ADMIN_PASSWORD) {
            return { success: false, message: '密码错误' };
        }
        
        try {
            const data = getVerificationData();
            const updatedIds = [];
            
            ids.forEach(id => {
                const index = data.findIndex(item => item.id === id);
                if (index !== -1) {
                    data[index].status = status;
                    data[index].processed = status === 'completed' || status === 'rejected';
                    updatedIds.push(id);
                }
            });
            
            localStorage.setItem('playerVerifications', JSON.stringify(data));
            
            return {
                success: true,
                message: `成功更新 ${updatedIds.length} 条记录`,
                updatedIds: updatedIds
            };
        } catch (error) {
            return { success: false, message: '批量更新失败' };
        }
    };
    
    // 删除验证请求
    window.deleteVerification = function(id, password) {
        if (password !== ADMIN_PASSWORD) {
            return { success: false, message: '密码错误' };
        }
        
        try {
            const data = getVerificationData();
            const filtered = data.filter(item => item.id !== id);
            
            if (filtered.length === data.length) {
                return { success: false, message: '未找到要删除的记录' };
            }
            
            localStorage.setItem('playerVerifications', JSON.stringify(filtered));
            
            return {
                success: true,
                message: '删除成功',
                deletedId: id
            };
        } catch (error) {
            return { success: false, message: '删除失败' };
        }
    };
    
    // 批量删除
    window.batchDelete = function(ids, password) {
        if (password !== ADMIN_PASSWORD) {
            return { success: false, message: '密码错误' };
        }
        
        try {
            const data = getVerificationData();
            const filtered = data.filter(item => !ids.includes(item.id));
            const deletedCount = data.length - filtered.length;
            
            localStorage.setItem('playerVerifications', JSON.stringify(filtered));
            
            return {
                success: true,
                message: `成功删除 ${deletedCount} 条记录`,
                deletedCount: deletedCount
            };
        } catch (error) {
            return { success: false, message: '批量删除失败' };
        }
    };
});