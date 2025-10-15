"use client"
import { UserDetailContext } from "/context/UserDetailContext"
import { supabase } from "/services/supabaseClient"
import { useContext, useEffect, useState } from "react"

function Provider({ children }) {
  const [user, setUser] = useState()

  useEffect(() => {
    let isMounted = true

    // seed from current user on mount
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!isMounted) return
        const u = data?.user
        if (u) {
          setUser({
            name: u.user_metadata?.name,
            email: u.email,
            picture: u.user_metadata?.picture,
          })
        }
      })
      .catch((err) => {
        console.log("[v0] getUser error:", err?.message)
      })

    // subscribe to auth changes
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user
      if (u) {
        setUser({
          name: u.user_metadata?.name,
          email: u.email,
          picture: u.user_metadata?.picture,
        })
      } else {
        setUser(undefined)
      }
    })

    return () => {
      isMounted = false
      subscription?.subscription?.unsubscribe?.()
    }
  }, [])

  return (
    <UserDetailContext.Provider value={{ user, setUser }}>
      <div>{children}</div>
    </UserDetailContext.Provider>
  )
}

export default Provider

export const useUser = () => {
  const context = useContext(UserDetailContext)
  return context
}