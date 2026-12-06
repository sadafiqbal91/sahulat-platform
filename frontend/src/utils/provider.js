import api from '../api/axios'

export function getDocumentUrl(url) {
  if (/^https?:\/\//i.test(url)) return url
  const baseUrl = api.defaults.baseURL || window.location.origin
  return new URL(url, baseUrl).toString()
}

export function formatCategory(category) {
  return category ? category.charAt(0).toUpperCase() + category.slice(1) : 'Unspecified'
}
