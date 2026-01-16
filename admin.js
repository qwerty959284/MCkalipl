// 管理员功能
document.addEventListener('DOMContentLoaded', function() {
    // DOM元素
    const loginContainer = document.getElementById('loginContainer');
    const adminContainer = document.getElementById('adminContainer');
    const adminPasswordInput = document.getElementById('adminPassword');
    const loginBtn = document.getElementById('loginBtn');
    const loginError = document.getElementById('loginError');
    const errorText = document.getElementById('errorText');
    const logoutBtn = document.getElementById('logoutBtn');
    const exportBtn = document.getElementById('exportBtn');
    const refreshBtn = document.getElementById('refreshBtn');
    const statsGrid = document.getElementById('statsGrid');
    const verificationsTable = document.getElementById('verificationsTable');
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const selectAllCheckbox = document.getElementById('selectAll');
    const batchActions = document.getElementById('batchActions');
    const batchCompleteBtn = document.getElementById('batchCompleteBtn');
    const batchRejectBtn = document.getElementById('batchRejectBtn');
    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    const totalCountElement = document.getElementById('totalCount');
    const modal = document.getElementById('statusModal');
    const modalText = document.getElementById('modalText');
    const cancelModalBtn = document.getElementById('cancelModal');
    const confirmModalBtn = document.getElementById('confirmModal');
    
    // 状态变量
    let adminPassword = '';
    let selectedIds = new Set();
    let currentAction = null;
    let currentStatus = null;
    let currentId = null;
    let allVerifications = [];
    
    // 登录功能
    loginBtn.addEventListener('click', function() {
        const password = adminPasswordInput.value.trim();
        
        if (!password) {
            showLoginError('请输入密码');
            return;
        }
        
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 验证中...';
        loginError.style.display = 'none';
        
        // 验证密码
        setTimeout(() => {
            // 这里可以改成从外部文件读取密码
            if (password === getAdminPassword()) {
                adminPassword = password;
                loginSuccess();
            } else {
                showLoginError('密码错误');
                adminPasswordInput.value = '';
                adminPasswordInput.focus();
            }
            
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> 登录';
        }, 500);
    });
    
    // 获取管理员密码（从script.js）
    function getAdminPassword() {
        // 从主脚本获取密码
        if (typeof window.getAdminPassword === 'function') {
            return window.getAdminPassword();
        }
        return "MCkali123456ccnb"; // 默认密码
    }
    
    // 登录成功
    function loginSuccess() {
        loginContainer.style.display = 'none';
        adminContainer.style.display = 'block';
        loadAdminData();
    }
    
    // 显示登录错误
    function showLoginError(message) {
        errorText.textContent = message;
        loginError.style.display = 'block';
    }
    
    // 加载管理员数据
    function loadAdminData() {
        if (!adminPassword) return;
        
        // 从主脚本获取数据
        const result = window.getAdminData ? window.getAdminData(adminPassword) : null;
        
        if (result && result.success) {
            allVerifications = result.data;
            updateStats(result.stats);
            renderVerificationsTable(allVerifications);
            updateTotalCount();
        } else {
            alert('无法加载数据');
        }
    }
    
    // 更新统计数据
    function updateStats(stats) {
        statsGrid.innerHTML = `
            <div class="stat-card total">
                <div class="stat-number">${stats.total}</div>
                <div class="stat-label">总请求数</div>
            </div>
            <div class="stat-card pending">
                <div class="stat-number">${stats.pending}</div>
                <div class="stat-label">待处理</div>
            </div>
            <div class="stat-card processing">
                <div class="stat-number">${stats.processing}</div>
                <div class="stat-label">处理中</div>
            </div>
            <div class="stat-card completed">
                <div class="stat-number">${stats.completed}</div>
                <div class="stat-label">已完成</div>
            </div>
            <div class="stat-card rejected">
                <div class="stat-number">${stats.rejected}</div>
                <div class="stat-label">已拒绝</div>
            </div>
        `;
    }
    
    // 渲染表格
    function renderVerificationsTable(data) {
        if (!data || data.length === 0) {
            verificationsTable.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px;">
                        <div class="empty-state">
                            <i class="fas fa-inbox"></i>
                            <p>暂无验证请求</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }
        
        let html = '';
        data.forEach(item => {
            const isSelected = selectedIds.has(item.id);
            const submissionTime = new Date(item.submissionTime).toLocaleString('zh-CN');
            const statusText = getStatusText(item.status);
            const statusClass = `status-${item.status}`;
            
            html += `
                <tr>
                    <td>
                        <input type="checkbox" class="row-checkbox" 
                               data-id="${item.id}"
                               ${isSelected ? 'checked' : ''}>
                    </td>
                    <td><code>${item.id}</code></td>
                    <td>${item.playerName}</td>
                    <td>${item.playerEmail}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>${submissionTime}</td>
                    <td>
                        ${item.status === 'pending' || item.status === 'processing' ? `
                            <button class="action-btn complete" onclick="updateStatus('${item.id}', 'completed')">
                                完成
                            </button>
                            <button class="action-btn reject" onclick="updateStatus('${item.id}', 'rejected')">
                                拒绝
                            </button>
                        ` : ''}
                        <button class="action-btn" onclick="deleteItem('${item.id}')">
                            删除
                        </button>
                    </td>
                </tr>
            `;
        });
        
        verificationsTable.innerHTML = html;
        
        // 绑定复选框事件
        document.querySelectorAll('.row-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const id = this.getAttribute('data-id');
                if (this.checked) {
                    selectedIds.add(id);
                } else {
                    selectedIds.delete(id);
                }
                updateBatchActions();
            });
        });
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
    
    // 更新状态
    window.updateStatus = function(id, status) {
        if (!confirm(`确定要将验证请求 ${id} 标记为"${getStatusText(status)}"吗？`)) {
            return;
        }
        
        if (!adminPassword) return;
        
        const result = window.updateVerificationStatus ? 
            window.updateVerificationStatus(id, status, adminPassword) : null;
        
        if (result && result.success) {
            alert('状态更新成功');
            loadAdminData();
        } else {
            alert(result?.message || '更新失败');
        }
    };
    
    // 删除项目
    window.deleteItem = function(id) {
        if (!confirm(`确定要删除验证请求 ${id} 吗？此操作不可撤销。`)) {
            return;
        }
        
        if (!adminPassword) return;
        
        const result = window.deleteVerification ? 
            window.deleteVerification(id, adminPassword) : null;
        
        if (result && result.success) {
            alert('删除成功');
            selectedIds.delete(id);
            loadAdminData();
        } else {
            alert(result?.message || '删除失败');
        }
    };
    
    // 全选功能
    selectAllCheckbox.addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('.row-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = this.checked;
            const id = checkbox.getAttribute('data-id');
            if (this.checked) {
                selectedIds.add(id);
            } else {
                selectedIds.delete(id);
            }
        });
        updateBatchActions();
    });
    
    // 更新批量操作按钮
    function updateBatchActions() {
        if (selectedIds.size > 0) {
            batchActions.style.display = 'flex';
        } else {
            batchActions.style.display = 'none';
        }
    }
    
    // 批量操作
    batchCompleteBtn.addEventListener('click', function() {
        if (selectedIds.size === 0) return;
        showModal('complete', Array.from(selectedIds));
    });
    
    batchRejectBtn.addEventListener('click', function() {
        if (selectedIds.size === 0) return;
        showModal('reject', Array.from(selectedIds));
    });
    
    batchDeleteBtn.addEventListener('click', function() {
        if (selectedIds.size === 0) return;
        
        if (confirm(`确定要删除选中的 ${selectedIds.size} 条记录吗？此操作不可撤销。`)) {
            if (!adminPassword) return;
            
            const result = window.batchDelete ? 
                window.batchDelete(Array.from(selectedIds), adminPassword) : null;
            
            if (result && result.success) {
                alert(result.message);
                selectedIds.clear();
                loadAdminData();
            } else {
                alert(result?.message || '批量删除失败');
            }
        }
    });
    
    // 显示模态框
    function showModal(action, ids) {
        currentAction = action;
        currentStatus = action === 'complete' ? 'completed' : 'rejected';
        
        const statusText = getStatusText(currentStatus);
        modalText.textContent = `确定要将选中的 ${ids.length} 条记录标记为"${statusText}"吗？`;
        
        modal.style.display = 'flex';
        
        // 保存选中的ID
        currentId = ids;
    }
    
    // 模态框确认
    confirmModalBtn.addEventListener('click', function() {
        if (!currentId || !currentStatus || !adminPassword) return;
        
        const result = window.batchUpdateStatus ? 
            window.batchUpdateStatus(currentId, currentStatus, adminPassword) : null;
        
        if (result && result.success) {
            alert(result.message);
            selectedIds.clear();
            loadAdminData();
        } else {
            alert(result?.message || '批量更新失败');
        }
        
        closeModal();
    });
    
    // 关闭模态框
    cancelModalBtn.addEventListener('click', closeModal);
    
    function closeModal() {
        modal.style.display = 'none';
        currentAction = null;
        currentStatus = null;
        currentId = null;
    }
    
    // 搜索功能
    searchInput.addEventListener('input', function() {
        filterVerifications();
    });
    
    statusFilter.addEventListener('change', function() {
        filterVerifications();
    });
    
    function filterVerifications() {
        const searchTerm = searchInput.value.toLowerCase();
        const status = statusFilter.value;
        
        let filtered = allVerifications;
        
        if (searchTerm) {
            filtered = filtered.filter(item => 
                item.playerName.toLowerCase().includes(searchTerm) ||
                item.playerEmail.toLowerCase().includes(searchTerm) ||
                item.id.toLowerCase().includes(searchTerm)
            );
        }
        
        if (status !== 'all') {
            filtered = filtered.filter(item => item.status === status);
        }
        
        renderVerificationsTable(filtered);
    }
    
    // 导出数据
    exportBtn.addEventListener('click', function() {
        if (!adminPassword) return;
        
        const result = window.exportData ? window.exportData(adminPassword) : null;
        
        if (result && !result.success) {
            alert(result.message || '导出失败');
        }
    });
    
    // 刷新数据
    refreshBtn.addEventListener('click', loadAdminData);
    
    // 退出登录
    logoutBtn.addEventListener('click', function() {
        if (confirm('确定要退出登录吗？')) {
            adminPassword = '';
            selectedIds.clear();
            adminContainer.style.display = 'none';
            loginContainer.style.display = 'flex';
            adminPasswordInput.value = '';
            adminPasswordInput.focus();
            loginError.style.display = 'none';
        }
    });
    
    // 更新总数显示
    function updateTotalCount() {
        totalCountElement.textContent = allVerifications.length;
    }
    
    // 允许按Enter键登录
    adminPasswordInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            loginBtn.click();
        }
    });
});