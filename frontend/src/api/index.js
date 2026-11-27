import { http } from './client'

const form = (obj) => {
  const fd = new FormData()
  Object.entries(obj).forEach(([k, v]) => v != null && v !== '' && fd.append(k, v))
  return fd
}

export const authApi = {
  login: (body) => http.post('/users/login', body),
  register: (fields) => http.post('/users/register', form(fields)),
  logout: () => http.post('/users/logout'),
  me: () => http.get('/users/current-user'),
  changePassword: (body) => http.post('/users/change-password', body),
  updateAccount: (body) => http.patch('/users/update-account', body),
  updateAvatar: (file) => http.patch('/users/avatar', form({ avatar: file })),
  updateCover: (file) => http.patch('/users/cover-image', form({ coverImage: file })),
}

export const userApi = {
  channel: (username) => http.get(`/users/c/${username}`),
  history: () => http.get('/users/watch-history'),
}

export const videoApi = {
  list: (params) => http.get('/videos', { params }),
  get: (id) => http.get(`/videos/${id}`),
  upload: (fields, onUploadProgress) =>
    http.post('/videos', form(fields), { onUploadProgress }),
  update: (id, fields) => http.patch(`/videos/${id}`, form(fields)),
  remove: (id) => http.delete(`/videos/${id}`),
  togglePublish: (id) => http.patch(`/videos/toggle/publish/${id}`),
}

export const commentApi = {
  list: (videoId, params) => http.get(`/comments/${videoId}`, { params }),
  add: (videoId, content) => http.post(`/comments/${videoId}`, { content }),
  update: (id, content) => http.patch(`/comments/c/${id}`, { content }),
  remove: (id) => http.delete(`/comments/c/${id}`),
}

export const likeApi = {
  video: (id) => http.post(`/likes/toggle/v/${id}`),
  comment: (id) => http.post(`/likes/toggle/c/${id}`),
  tweet: (id) => http.post(`/likes/toggle/t/${id}`),
  likedVideos: () => http.get('/likes/videos'),
}

export const tweetApi = {
  byUser: (userId) => http.get(`/tweets/user/${userId}`),
  create: (content) => http.post('/tweets', { content }),
  update: (id, content) => http.patch(`/tweets/${id}`, { content }),
  remove: (id) => http.delete(`/tweets/${id}`),
}

export const subscriptionApi = {
  toggle: (channelId) => http.post(`/subscriptions/c/${channelId}`),
  subscribers: (channelId) => http.get(`/subscriptions/c/${channelId}`),
  subscribedTo: (userId) => http.get(`/subscriptions/u/${userId}`),
}

export const playlistApi = {
  byUser: (userId) => http.get(`/playlist/user/${userId}`),
  get: (id) => http.get(`/playlist/${id}`),
  create: (body) => http.post('/playlist', body),
  update: (id, body) => http.patch(`/playlist/${id}`, body),
  remove: (id) => http.delete(`/playlist/${id}`),
  addVideo: (videoId, playlistId) => http.patch(`/playlist/add/${videoId}/${playlistId}`),
  removeVideo: (videoId, playlistId) => http.patch(`/playlist/remove/${videoId}/${playlistId}`),
}

export const dashboardApi = {
  stats: () => http.get('/dashboard/stats'),
  videos: () => http.get('/dashboard/videos'),
}
