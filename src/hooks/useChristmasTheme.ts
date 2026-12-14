import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

/** Platform-wide Christmas theme flag (set by a super admin, readable without login). */
export function useChristmasTheme(): boolean {
  const { data } = useQuery({
    queryKey: ['theme-flags'],
    queryFn: async () => (await api.get('/theme')).data as { christmas: boolean },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  return data?.christmas === true;
}
