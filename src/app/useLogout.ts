import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api } from '@/services'
import { useCompraDraft } from './stores/compraDraft'
import { useSessionStore } from './stores/session'

export function useLogout() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  return async () => {
    await api.auth.logout()
    useSessionStore.getState().clear()
    useCompraDraft.getState().reset()
    qc.clear()
    navigate('/login', { replace: true })
  }
}
