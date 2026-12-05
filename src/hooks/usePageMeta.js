import { useEffect } from 'react'

/** SAL-18: per-page title, description and share card. */
export function usePageMeta(title, description, image) {
  useEffect(() => {
    document.title = title
    const set = (sel, attr, val) => {
      if (!val) return
      let el = document.head.querySelector(sel)
      if (!el) {
        el = document.createElement('meta')
        const [k, v] = sel.match(/\[(\w+)="([^"]+)"\]/).slice(1)
        el.setAttribute(k, v)
        document.head.appendChild(el)
      }
      el.setAttribute(attr, val)
    }
    set('meta[name="description"]', 'content', description)
    set('meta[property="og:title"]', 'content', title)
    set('meta[property="og:description"]', 'content', description)
    set('meta[property="og:image"]', 'content', image)
  }, [title, description, image])
}
