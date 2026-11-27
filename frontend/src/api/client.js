import axios from 'axios'

// All requests go through Vite's /api proxy in dev, so cookies are same-origin.
export const http = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
})

let onSessionExpired = () => {}
export const setSessionExpiredHandler = (fn) => {
  onSessionExpired = fn
}

// One in-flight refresh shared by every request that hits a 401 at the same
// time, so a page firing 4 parallel requests triggers 1 refresh, not 4.
let refreshPromise = null
const NO_REFRESH = ['/users/login', '/users/register', '/users/refresh-token']

http.interceptors.response.use(
  (res) => res.data?.data,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    const skip = NO_REFRESH.some((p) => original?.url?.startsWith(p))

    if (status === 401 && original && !original._retried && !skip) {
      original._retried = true
      try {
        refreshPromise ??= http.post('/users/refresh-token').finally(() => {
          refreshPromise = null
        })
        await refreshPromise
        return http(original)
      } catch {
        onSessionExpired()
      }
    }
    return Promise.reject(error)
  },
)

export const errorMessage = (err, fallback = 'Something went wrong') => {
  const data = err?.response?.data
  if (typeof data === 'string') {
    // Express's default HTML error page: pull the message out of <pre>.
    const m = data.match(/<pre>([^<]+)<\/pre>/)
    if (m) return m[1].replace(/^Error:\s*/, '').split('<br>')[0]
  }
  return data?.message || err?.message || fallback
}
