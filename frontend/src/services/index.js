import api from './api';

// ── Auth ────────────────────────────────────────────────────────────────────
export const authService = {
  register: (data)    => api.post('/auth/register', data),
  login:    (data)    => api.post('/auth/login', data),
  getMe:    ()        => api.get('/auth/me'),
};

// ── Users ───────────────────────────────────────────────────────────────────
export const userService = {
  getAll:      (params) => api.get('/users', { params }),          // ?skill=React
  getById:     (id)     => api.get(`/users/${id}`),
  updateProfile:(data)  => api.put('/users/profile', data),
  recommend:   ()       => api.get('/users/recommend'),
  matchmaking: params => api.get('/users/matchmaking',{params}),
};

// ── Hackathons ───────────────────────────────────────────────────────────────
export const hackathonService = {
  getAll:    ()    => api.get('/hackathons'),
  getById:   (id)  => api.get(`/hackathons/${id}`),
  create:    (data)=> api.post('/hackathons', data),
  join:      (id)  => api.post(`/hackathons/${id}/join`),
  leave:     (id)  => api.post(`/hackathons/${id}/leave`),
};

// ── Teams ────────────────────────────────────────────────────────────────────
export const teamService = {
  getAll:         (hackathonId) => api.get('/teams', { params: hackathonId ? { hackathonId } : {} }),
  getById:        (id)          => api.get(`/teams/${id}`),
  create:         (data)        => api.post('/teams', data),
  requestToJoin:  (id, message) => api.post(`/teams/${id}/request`, { message }),
  handleRequest:  (teamId, requestId, action) =>
                    api.put(`/teams/${teamId}/requests/${requestId}`, { action }),
  getChatHistory: (id)          => api.get(`/teams/${id}/chat`),
  leave: id=>api.post('/teams/'+id+'/leave'),
  transfer: (id,userId)=>api.put('/teams/'+id+'/leader',{userId}),
  invitations: () => api.get('/teams/invitations'),
  respondInvitation: (teamId,id,action) => api.put('/teams/'+teamId+'/invitations/'+id,{action}),
  invite:         (teamId, userId) => api.post(`/teams/${teamId}/invite`, { userId }),
};
// ── Projects ─────────────────────────────────────────────────────────────────
export const projectService = {
  getAll:    params    => api.get('/projects',{params}),
  getById:   (id)      => api.get(`/projects/${id}`),
  create:    (data)    => api.post('/projects', data),
  like:      (id)      => api.put(`/projects/${id}/like`),
  remove:    (id)      => api.delete(`/projects/${id}`),
};
