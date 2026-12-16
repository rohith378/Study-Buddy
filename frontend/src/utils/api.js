import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('sb_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

export default api

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (
      err.response?.status === 401 &&
      !err.config?.url?.startsWith('/auth/') &&
      err.config?.headers?.Authorization === 'Bearer ' + localStorage.getItem('sb_token')
    ) {
      localStorage.removeItem('sb_user')
      localStorage.removeItem('sb_token')
      window.location.replace('/login')
    }
    return Promise.reject(err)
  },
)
