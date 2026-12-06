const apiUrl = import.meta.env.VITE_API_URL

if (typeof apiUrl !== 'string' || !apiUrl.trim()) {
  throw new Error('VITE_API_URL must be configured in the frontend environment.')
}

export default apiUrl.trim()
