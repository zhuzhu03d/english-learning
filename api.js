'use strict';

/* ===== API 适配层 ===== */
/* 封装所有与后端的 HTTP 通信 */

var API_BASE = '';  // 同源部署，留空
var JWT_KEY = 'englishLearnJWT';

var apiAdapter = {
  _token: null,
  _online: true,
  _syncTimer: null,
  _pendingState: null,

  /* ---- Token 管理 ---- */
  getToken: function() {
    if (!this._token) {
      this._token = localStorage.getItem(JWT_KEY);
    }
    return this._token;
  },

  setToken: function(token) {
    this._token = token;
    if (token) {
      // 隐私模式/存储已满时 setItem 抛错会打断登录链路（服务器已成功）——降级为仅内存 token
      try { localStorage.setItem(JWT_KEY, token); } catch (e) {}
    } else {
      localStorage.removeItem(JWT_KEY);
    }
  },

  /* ---- 通用请求 ---- */
  request: function(method, path, body) {
    var self = this;
    var token = this.getToken();
    var headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;

    return fetch(API_BASE + path, {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    }).then(function(res) {
      if (res.status === 401) {
        /* 401 语义甄别：auth 凭证域（login/change-password/account）的 401 是
         * 凭证错误而非会话过期——透传 body.error（如"用户名或密码错误"），不清 token 不弹登录框。
         * 仅当 error 文案含"失效/过期"（authenticateToken 中间件的"会话已失效，请重新登录"）
         * 或非 auth 凭证路径（token 校验失败）才走清 token + 登录框流程。 */
        var isCredentialPath = /^\/api\/auth\/(login|change-password|account)$/.test(path);
        return res.json().catch(function() { return {}; }).then(function(body) {
          var msg = (body && body.error) ? String(body.error) : '';
          if (isCredentialPath && !/失效|过期/.test(msg)) {
            throw new Error(msg || '用户名或密码错误');
          }
          self.setToken(null);
          var guestMode = localStorage.getItem('englishLearnGuestMode') === '1';
          if (typeof showToast === 'function') {
            showToast(guestMode ? '游客模式下无法使用该功能，注册登录后解锁' : (/失效|过期/.test(msg) ? msg : '登录已过期，请重新登录'), 'warning');
          }
          var overlay = document.getElementById('authOverlay');
          if (overlay && !guestMode) overlay.style.display = 'flex';
          throw new Error(msg || '认证已过期');
        });
      }
      if (!res.ok) {
        return res.json().catch(function() { return {}; }).then(function(err) {
          throw new Error((err && err.error) || ('服务器错误 (' + res.status + ')'));
        });
      }
      self._online = true;
      return res.json();
    }).catch(function(err) {
      if (err.message === 'Failed to fetch' || err.message === 'NetworkError') {
        self._online = false;
      }
      throw err;
    });
  },

  /* ---- 认证 ---- */
  register: function(username, password) {
    var self = this;
    return this.request('POST', '/api/auth/register', {
      username: username, password: password
    }).then(function(data) {
      self.setToken(data.token);
      return { ok: true, state: data.state, user: data.user };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },

  login: function(username, password) {
    var self = this;
    return this.request('POST', '/api/auth/login', {
      username: username, password: password
    }).then(function(data) {
      self.setToken(data.token);
      return { ok: true, state: data.state, user: data.user };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },

  changePassword: function(oldPwd, newPwd) {
    return this.request('POST', '/api/auth/change-password', {
      oldPassword: oldPwd, newPassword: newPwd
    }).then(function() {
      return { ok: true, msg: '密码修改成功' };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },

  /* ---- 状态同步 ---- */
  loadState: function() {
    return this.request('GET', '/api/state');
  },

  saveState: function(stateObj) {
    this._pendingState = stateObj;
    this._scheduleSync();
  },

  _scheduleSync: function() {
    var self = this;
    if (this._syncTimer) clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(function() {
      if (self._pendingState && self._online) {
        self.request('PUT', '/api/state', self._pendingState)
          .catch(function(err) { console.error('[Sync Error]', err); });
        self._pendingState = null;
      }
    }, 1000);
  },

  flushSync: function() {
    if (this._syncTimer) clearTimeout(this._syncTimer);
    if (this._pendingState && this._online) {
      var p = this._pendingState;
      this._pendingState = null;
      return this.request('PUT', '/api/state', p);
    }
    return Promise.resolve({ success: true });
  },

  /* ---- AI 代理 ---- */
  callGLM: function(messages) {
    return this.request('POST', '/api/ai/chat', { messages: messages });
  },

  saveApiKey: function(apiKey) {
    return this.request('PUT', '/api/ai/api-key', { apiKey: apiKey });
  },

  getApiKeyStatus: function() {
    return this.request('GET', '/api/ai/api-key-status');
  },

  /* ---- 数据管理 ---- */
  exportData: function() {
    return this.request('GET', '/api/data/export');
  },

  importData: function(data) {
    return this.request('POST', '/api/data/import', data);
  },

  resetData: function() {
    return this.request('DELETE', '/api/data/reset');
  },

  migrateFromLocal: function(localState) {
    return this.request('POST', '/api/data/migrate', localState);
  },

  /* ---- 工具 ---- */
  isOnline: function() {
    return this._online;
  },

  isLoggedIn: function() {
    return this.getToken() !== null;
  },

  /* ---- Profile ---- */
  updateProfile: function(data) {
    return this.request('PUT', '/api/auth/profile', data);
  },
  deleteAccount: function(password) {
    return this.request('DELETE', '/api/auth/account', { password: password });
  },

  /* ---- Email ---- */
  bindEmail: function(email) {
    return this.request('POST', '/api/email/bind', { email: email });
  },
  getEmailStatus: function() {
    return this.request('GET', '/api/email/status');
  },
  requestPasswordReset: function(email) {
    return this.request('POST', '/api/email/forgot-password', { email: email });
  },
  /* 邮件链接落地：token 由 app.js 从 /verify-email?token= 捕获后传入 */
  verifyEmail: function(token) {
    return this.request('POST', '/api/email/verify', { token: token }).then(function(data) {
      return { ok: true, msg: (data && data.message) || '邮箱验证成功' };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },
  /* 邮件链接落地：token 由 app.js 从 /reset-password?token= 捕获后传入（成功后旧会话全撤销） */
  resetPassword: function(token, newPassword) {
    return this.request('POST', '/api/email/reset-password', { token: token, newPassword: newPassword }).then(function(data) {
      return { ok: true, msg: (data && data.message) || '密码重置成功，请使用新密码登录' };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },

  /* ---- Sessions ---- */
  getSessions: function() {
    return this.request('GET', '/api/sessions');
  },
  deleteSession: function(id) {
    return this.request('DELETE', '/api/sessions/' + id);
  },
  deleteOtherSessions: function() {
    return this.request('DELETE', '/api/sessions');
  },

  /* ---- Stats ---- */
  getStatsDaily: function(days) {
    return this.request('GET', '/api/stats/daily?days=' + (days || 30));
  },
  getStatsSummary: function() {
    return this.request('GET', '/api/stats/summary');
  },

  /* ---- Writing（服务器优先，调用方负责游客/离线兜底） ---- */
  getWritingTopics: function(level) {
    var path = '/api/writing/topics?limit=50';
    if (level) path += '&level=' + encodeURIComponent(level);
    return this.request('GET', path).then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },
  getWritingTopic: function(id) {
    return this.request('GET', '/api/writing/topics/' + id).then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },
  submitWriting: function(payload) {
    return this.request('POST', '/api/writing/submit', payload).then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },
  getWritingHistory: function(page, limit) {
    var path = '/api/writing/history?page=' + (page || 1) + '&limit=' + (limit || 10);
    return this.request('GET', path).then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },

  /* ---- Grammar（服务器优先，调用方负责游客/离线兜底） ---- */
  getGrammarTopics: function() {
    return this.request('GET', '/api/grammar/topics').then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },
  startGrammarQuiz: function(payload) {
    return this.request('POST', '/api/grammar/quiz/start', payload).then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },
  submitGrammarQuiz: function(sessionId, payload) {
    return this.request('POST', '/api/grammar/quiz/' + sessionId + '/submit', payload).then(function(data) {
      return { ok: true, data: data };
    }).catch(function(err) {
      return { ok: false, msg: err.message };
    });
  },

  /* ---- Notebook ---- */
  collectWrongAnswers: function(records) {
    return this.request('POST', '/api/notebook/auto-collect', { records: records });
  },
  getNotebook: function(filters) {
    var qs = [];
    if (filters) {
      if (filters.type) qs.push('type=' + filters.type);
      if (filters.mastered !== undefined) qs.push('mastered=' + filters.mastered);
      if (filters.page) qs.push('page=' + filters.page);
    }
    return this.request('GET', '/api/notebook' + (qs.length ? '?' + qs.join('&') : ''));
  },
  reviewNotebookItem: function(id) {
    return this.request('POST', '/api/notebook/' + id + '/review');
  },
  masterNotebookItem: function(id) {
    return this.request('POST', '/api/notebook/' + id + '/master');
  },
  deleteNotebookItem: function(id) {
    return this.request('DELETE', '/api/notebook/' + id);
  },
  getNotebookStats: function() {
    return this.request('GET', '/api/notebook/stats');
  },

  /* ---- Plans ---- */
  createPlan: function(plan) {
    return this.request('POST', '/api/plans', plan);
  },
  getPlans: function() {
    return this.request('GET', '/api/plans');
  },
  getPlanTemplates: function() {
    return this.request('GET', '/api/plans/templates');
  },
  getPlanDetail: function(id) {
    return this.request('GET', '/api/plans/' + id);
  },
  recordPlanProgress: function(id, progress) {
    return this.request('POST', '/api/plans/' + id + '/progress', progress);
  },
  abandonPlan: function(id) {
    return this.request('DELETE', '/api/plans/' + id);
  },

  /* ---- Leaderboard ---- */
  getLeaderboard: function(type) {
    return this.request('GET', '/api/leaderboard?type=' + (type || 'weekly'));
  },
  toggleAnonymousLB: function(anonymous) {
    return this.request('PUT', '/api/leaderboard/privacy', { anonymous: anonymous });
  },

  /* ---- Social ---- */
  followUser: function(userId) {
    return this.request('POST', '/api/social/follow/' + userId);
  },
  unfollowUser: function(userId) {
    return this.request('DELETE', '/api/social/follow/' + userId);
  },
  getFollowers: function() {
    return this.request('GET', '/api/social/followers');
  },
  getFollowing: function() {
    return this.request('GET', '/api/social/following');
  },
  getUserProfile: function(userId) {
    return this.request('GET', '/api/social/profile/' + userId);
  },
  searchUsers: function(q) {
    return this.request('GET', '/api/social/search?q=' + encodeURIComponent(q));
  },

  /* ---- Admin ---- */
  getAdminStats: function() {
    return this.request('GET', '/api/admin/stats');
  },
  getAdminUsers: function(search) {
    return this.request('GET', '/api/admin/users' + (search ? '?search=' + encodeURIComponent(search) : ''));
  },
  banUser: function(id) {
    return this.request('POST', '/api/admin/users/' + id + '/ban');
  },
  unbanUser: function(id) {
    return this.request('POST', '/api/admin/users/' + id + '/unban');
  },
  deleteUser: function(id) {
    return this.request('DELETE', '/api/admin/users/' + id);
  },

  /* ---- Logs ---- */
  getLogs: function(page) {
    return this.request('GET', '/api/logs?page=' + (page || 1));
  }
};
