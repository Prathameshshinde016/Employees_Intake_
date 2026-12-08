import { useQuery } from '@tanstack/react-query';
import { healthService } from '@/services/healthService';

export function useHealth() {
  return useQuery({
    queryKey: ['system-health'],
    queryFn: healthService.checkHealth,
    refetchInterval: 4000,
    staleTime: 2000,
    retry: 1,
  });
}
