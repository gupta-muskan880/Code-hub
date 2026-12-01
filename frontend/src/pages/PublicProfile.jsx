import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'

export default function PublicProfile() {
  const { userId } = useParams()
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    axios.get(`http://localhost:5000/api/profile/public/${userId}`)
      .then(res => {
        const profileList = res.data?.profiles
        if (!profileList || profileList.length === 0) {
          setNotFound(true)
        } else {
          setProfiles(profileList)
        }
      })
      .catch(err => {
        if (err.response?.status === 404) {
          setNotFound(true)
        } else {
          setNotFound(true)
        }
      })
      .finally(() => setLoading(false))
  }, [userId])

  if (loading) {
    return (
      <div className="pt-16 bg-nx-bg min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-nx-cyan border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="pt-16 bg-nx-bg min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-nx-text text-xl mb-4">Profile not found or set to private</p>
          <Link to="/" className="text-nx-cyan hover:underline">Go Home</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="pt-16 bg-nx-bg min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-display font-bold text-nx-text mb-8">Public Profile</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {profiles.map(profile => (
            <div key={profile._id} className="bg-nx-card border border-nx-border rounded-xl p-4 flex flex-col gap-2">
              <span className="text-sm font-semibold text-nx-text capitalize">{profile.platform}</span>
              <span className="text-xs text-nx-muted">{profile.username}</span>
              {profile.profileUrl && (
                <a
                  href={profile.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-nx-cyan hover:underline"
                >
                  View Profile
                </a>
              )}
            </div>
          ))}
        </div>

        <p className="text-nx-muted text-sm text-center mt-8 pb-8">Powered by NexQode</p>
      </div>
    </div>
  )
}
