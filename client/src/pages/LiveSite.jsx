import { useState, useEffect } from "react"
import { useParams } from "react-router-dom"
import axios from "axios"
import { serverUrl } from "../App"

export const LiveSite = () => {

  const [html, setHtml] = useState("")
  const [error, setError] = useState("")
const { id } = useParams()
  useEffect(() => {
   
    setLoading(true)
    setError("")

    const handleGetWebsite = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/website/get-by-slug/${id}`, {
          withCredentials: true,
        })
       
        setHtml(result.data.latestCode || "")
      } catch (err) {
        
        console.log(err.response?.data || err.message)
        setError("site not found")
      } }
handleGetWebsite()},[id])
  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-black text-white">
        {error}
      </div>
    )
  }


  return (
    <div className="h-screen flex items-center justify-center bg-black text-white">
     <iframe
        className="w-full h-full bg-white border-0"
        srcDoc={html}
        title="Fullscreen preview"
        sandbox="allow-scripts allow-same-origin allow-forms"
        
      />
    </div>
  )
}
