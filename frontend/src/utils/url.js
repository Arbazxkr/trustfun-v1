// URL utility functions
export const buildUrl = (baseUrl, params = {}) => {
  const url = new URL(baseUrl)
  Object.keys(params).forEach(key => {
    if (params[key] !== null && params[key] !== undefined) {
      url.searchParams.append(key, params[key])
    }
  })
  return url.toString()
}

export const parseUrl = (url) => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

export const getUrlParams = (url) => {
  try {
    const urlObj = new URL(url)
    const params = {}
    for (let [key, value] of urlObj.searchParams) {
      params[key] = value
    }
    return params
  } catch {
    return {}
  }
}
