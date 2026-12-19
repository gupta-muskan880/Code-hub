import { createContext, useContext, useState, useCallback } from 'react'

const WorkspaceContext = createContext({
  workspace: null,
  setWorkspace: () => {},
  clearWorkspace: () => {},
})

export function WorkspaceProvider({ children }) {
  const [workspace, setWorkspaceState] = useState(null)

  const setWorkspace = useCallback((next) => {
    setWorkspaceState((prev) => ({ ...(prev || {}), ...(next || {}) }))
  }, [])

  const clearWorkspace = useCallback(() => {
    setWorkspaceState(null)
  }, [])

  return (
    <WorkspaceContext.Provider value={{ workspace, setWorkspace, clearWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export const useWorkspace = () => useContext(WorkspaceContext)
