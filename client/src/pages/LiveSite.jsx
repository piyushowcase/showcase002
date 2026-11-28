import { useState, useEffect } from "react"
import { useParams } from "react-router-dom"
import axios from "axios"
import { serverUrl } from "../App"

function injectRouteHandler(rawHtml) {
  const baseHtml =
    rawHtml && rawHtml.trim()
      ? rawHtml
      : `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;background:#fff;color:#111;">Empty site HTML</body></html>`

  const script = `
    <script>
      (function () {
        function showSection(key) {
          const target = (key || 'home').replace(/^#/, '').replace(/^\\/+/, '').toLowerCase();
          const sections = document.querySelectorAll('[data-page], section[id], div[id$="-section"], div[id$="-page"]');
          let found = false;

          sections.forEach((el) => {
            const id = (el.id || '').toLowerCase();
            const page = (el.getAttribute('data-page') || '').toLowerCase();
            const matches =
              page === target ||
              id === target ||
              id === target + '-section' ||
              id === target + '-page';
            if (matches) {
              found = true;
              el.style.display = '';
              el.classList.remove('hidden');
            }
          });

          if (found) {
            sections.forEach((el) => {
              const id = (el.id || '').toLowerCase();
              const page = (el.getAttribute('data-page') || '').toLowerCase();
              const matches =
                page === target ||
                id === target ||
                id === target + '-section' ||
                id === target + '-page';
              if (!matches && (page || ['home', 'about', 'contact', 'services', 'calculator'].some((k) => id.includes(k)))) {
                el.style.display = 'none';
              }
            });
          }
        }

        document.addEventListener('click', function (e) {
          const link = e.target.closest('a');
          if (!link) return;
          const href = link.getAttribute('href') || '';
          if (href.startsWith('#') && href.length > 1) {
            e.preventDefault();
            showSection(href.slice(1));
          } else if (href.startsWith('/') && !href.startsWith('//')) {
            e.preventDefault();
            showSection(href.slice(1));
          }
        });
      })();
    </script>
  `

  return /<\/body>/i.test(baseHtml)
    ? baseHtml.replace(/<\/body>/i, `${script}</body>`)
    : baseHtml + script
}

export const LiveSite = () => {
  const params = useParams()
  const slugOrId = params.slug || params.id
  const [html, setHtml] = useState("")
  const [srcDoc, setSrcDoc] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    setLoading(true)
    setError("")

    const handleGetWebsite = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/website/get-by-slug/${slugOrId}`, {
          withCredentials: true,
        })
        if (!active) return
        setHtml(result.data?.latestCode || "")
      } catch (err) {
        if (!active) return
        console.log(err.response?.data || err.message)
        setError("site not found")
      } finally {
        if (active) setLoading(false)
      }
    }

    if (slugOrId) {
      handleGetWebsite()
    } else {
      setError("site not found")
      setLoading(false)
    }

    return () => {
      active = false
    }
  }, [slugOrId])

  useEffect(() => {
    setSrcDoc(injectRouteHandler(html))
  }, [html])

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-black text-white">
        {error}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-black text-white">
        Loading...
      </div>
    )
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-white text-black">
      <iframe
        title="Live site"
        srcDoc={srcDoc}
        className="w-full h-full block border-0 bg-white"
        sandbox="allow-scripts allow-forms"
      />
    </div>
  )
}